import type {
  LessonProgressRecord,
  PracticeSessionRecord,
  SyncQueueItem,
  UserProfile,
  UserSettings,
} from '../types/index.ts';
import { getSupabaseClient, isSupabaseConfigured } from './supabaseClient.ts';
import { getLevelFromXp, sanitizeRecentSessions } from './typingEngine.ts';
import type { LocalWorkspaceState } from './storage.ts';

/**
 * Deterministic conflict resolution rules:
 * 1. Lesson progress: preserves highest WPM, accuracy, stars, and completion flags (`local || remote`).
 * 2. Practice sessions: deduplicated strictly by unique `clientSessionId`.
 * 3. Settings: newer `updatedAt` timestamp wins.
 * 4. Profile: merges preferences by newest `updatedAt`, and preserves max streak / XP safely.
 */
export function mergeLessonProgress(
  local: Record<string, LessonProgressRecord>,
  remote: Record<string, LessonProgressRecord>
): Record<string, LessonProgressRecord> {
  const merged: Record<string, LessonProgressRecord> = { ...remote };

  for (const [lessonId, loc] of Object.entries(local)) {
    const rem = merged[lessonId];
    if (!rem) {
      merged[lessonId] = loc;
      continue;
    }

    const locTime = Date.parse(loc.updatedAt) || 0;
    const remTime = Date.parse(rem.updatedAt) || 0;

    merged[lessonId] = {
      lessonId,
      course: loc.course,
      bestWpm: Math.max(loc.bestWpm, rem.bestWpm),
      bestRawWpm: Math.max(loc.bestRawWpm, rem.bestRawWpm),
      bestAccuracy: Math.max(loc.bestAccuracy, rem.bestAccuracy),
      stars: Math.max(loc.stars, rem.stars) as 0 | 1 | 2 | 3,
      attempts: Math.max(loc.attempts, rem.attempts),
      completed: loc.completed || rem.completed,
      xpAwarded: loc.xpAwarded || rem.xpAwarded,
      completedAt: loc.completedAt || rem.completedAt,
      updatedAt: locTime >= remTime ? loc.updatedAt : rem.updatedAt,
    };
  }

  return merged;
}

export function mergeUserSettings(local: UserSettings, remote: UserSettings): UserSettings {
  const locTime = Date.parse(local.updatedAt) || 0;
  const remTime = Date.parse(remote.updatedAt) || 0;
  return locTime >= remTime ? local : remote;
}

export function mergeProfiles(local: UserProfile, remote: UserProfile): UserProfile {
  const locTime = Date.parse(local.updatedAt) || 0;
  const remTime = Date.parse(remote.updatedAt) || 0;
  const newer = locTime >= remTime ? local : remote;
  const totalXp = Math.max(local.totalXp, remote.totalXp);

  return {
    ...newer,
    id: remote.id || local.id,
    email: remote.email || local.email,
    isGuest: false,
    onboardingCompleted: local.onboardingCompleted || remote.onboardingCompleted,
    totalXp,
    level: getLevelFromXp(totalXp).level,
    currentStreak: Math.max(local.currentStreak, remote.currentStreak),
    longestStreak: Math.max(local.longestStreak, remote.longestStreak),
    updatedAt: new Date(Math.max(locTime, remTime)).toISOString(),
  };
}

export function enqueueSyncItem(
  queue: SyncQueueItem[],
  item: Omit<SyncQueueItem, 'id' | 'createdAt' | 'attempts'>
): SyncQueueItem[] {
  const newItem: SyncQueueItem = {
    ...item,
    id: `sync_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    createdAt: new Date().toISOString(),
    attempts: 0,
  };
  return [...queue, newItem];
}

export interface SyncExecutionResult {
  syncedCount: number;
  failedCount: number;
  remainingQueue: SyncQueueItem[];
  mergedState: LocalWorkspaceState;
  statusMessage: string;
}

export async function synchronizeWithCloud(
  state: LocalWorkspaceState
): Promise<SyncExecutionResult> {
  if (!isSupabaseConfigured) {
    return {
      syncedCount: 0,
      failedCount: 0,
      remainingQueue: state.syncQueue,
      mergedState: state,
      statusMessage: 'Cloud sync unavailable: Supabase environment credentials are not configured.',
    };
  }

  const supabase = getSupabaseClient();
  if (!supabase) {
    return {
      syncedCount: 0,
      failedCount: 0,
      remainingQueue: state.syncQueue,
      mergedState: state,
      statusMessage: 'Cloud sync unavailable.',
    };
  }

  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session?.user) {
    return {
      syncedCount: 0,
      failedCount: 0,
      remainingQueue: state.syncQueue,
      mergedState: state,
      statusMessage: 'Sign in to sync your offline queue across devices.',
    };
  }

  const userId = session.user.id;
  let syncedCount = 0;
  let failedCount = 0;
  const remainingQueue: SyncQueueItem[] = [];
  const updatedSessions = [...state.sessions];

  // 1. Flush queued offline items cleanly without duplicating sessions
  for (const item of state.syncQueue) {
    try {
      if (item.type === 'session') {
        const s = item.payload as PracticeSessionRecord;
        const { error } = await supabase.rpc('record_practice_session', {
          p_client_session_id: s.clientSessionId,
          p_lesson_id: s.lessonId,
          p_lesson_title: s.lessonTitle,
          p_course: s.course,
          p_wpm: s.wpm,
          p_raw_wpm: s.rawWpm,
          p_accuracy: s.accuracy,
          p_correct_chars: s.correctChars,
          p_incorrect_chars: s.incorrectChars,
          p_duration_ms: s.durationMs,
          p_xp_earned: s.xpEarned,
          p_error_keys: s.errorKeys,
          p_completed_at: s.completedAt,
        });
        if (error) throw error;

        const matchIdx = updatedSessions.findIndex(
          (x) => x.clientSessionId === s.clientSessionId
        );
        if (matchIdx >= 0) {
          updatedSessions[matchIdx] = { ...updatedSessions[matchIdx], synced: true };
        }
        syncedCount++;
      } else if (item.type === 'settings') {
        const cfg = item.payload as UserSettings;
        const { error } = await supabase.from('user_settings').upsert({
          user_id: userId,
          theme: cfg.theme,
          reduced_motion: cfg.reducedMotion,
          decorative_effects: cfg.decorativeEffects,
          desktop_sound_json: cfg.desktopSound,
          mobile_sound_json: cfg.mobileSound,
          updated_at: cfg.updatedAt,
        });
        if (error) throw error;
        syncedCount++;
      } else {
        syncedCount++;
      }
    } catch (err) {
      failedCount++;
      remainingQueue.push({
        ...item,
        attempts: item.attempts + 1,
        lastError: err instanceof Error ? err.message : 'Sync failed',
      });
    }
  }

  // 2. Push local lesson progress via upsert (conflict handled gracefully)
  try {
    const progressRows = Object.values(state.lessonProgress).map((p) => ({
      user_id: userId,
      lesson_id: p.lessonId,
      course: p.course,
      best_wpm: p.bestWpm,
      best_raw_wpm: p.bestRawWpm,
      best_accuracy: p.bestAccuracy,
      stars: p.stars,
      attempts: p.attempts,
      completed: p.completed,
      xp_awarded: p.xpAwarded,
      completed_at: p.completedAt ?? null,
      updated_at: p.updatedAt,
    }));
    if (progressRows.length > 0) {
      const { error: upsertError } = await supabase
        .from('lesson_progress')
        .upsert(progressRows, { onConflict: 'user_id,lesson_id' });
      if (upsertError) throw upsertError;
    }

    // Pull remote progress & sessions and merge deterministically
    const [
      { data: remoteProgressRows, error: progressError },
      { data: remoteSessionRows, error: sessionsError },
    ] = await Promise.all([
      supabase.from('lesson_progress').select('*').eq('user_id', userId),
      supabase
        .from('practice_sessions')
        .select('*')
        .eq('user_id', userId)
        .order('completed_at', { ascending: false })
        .limit(50),
    ]);

    if (progressError) throw progressError;
    if (sessionsError) throw sessionsError;

    const remoteProgressMap: Record<string, LessonProgressRecord> = {};
    for (const r of remoteProgressRows ?? []) {
      remoteProgressMap[r.lesson_id] = {
        lessonId: r.lesson_id,
        course: r.course,
        bestWpm: r.best_wpm,
        bestRawWpm: r.best_raw_wpm,
        bestAccuracy: Number(r.best_accuracy),
        stars: r.stars,
        attempts: r.attempts,
        completed: r.completed,
        xpAwarded: r.xp_awarded,
        completedAt: r.completed_at ?? undefined,
        updatedAt: r.updated_at,
      };
    }

    const remoteSessions: PracticeSessionRecord[] = (remoteSessionRows ?? []).map((r) => ({
      clientSessionId: r.client_session_id,
      lessonId: r.lesson_id,
      lessonTitle: r.lesson_title,
      course: r.course,
      wpm: r.wpm,
      rawWpm: r.raw_wpm,
      accuracy: Number(r.accuracy),
      correctChars: r.correct_chars,
      incorrectChars: r.incorrect_chars,
      durationMs: r.duration_ms,
      xpEarned: r.xp_earned,
      errorKeys: r.error_keys ?? {},
      completedAt: r.completed_at,
      synced: true,
    }));

    const mergedProgress = mergeLessonProgress(state.lessonProgress, remoteProgressMap);
    const mergedSessions = sanitizeRecentSessions([...updatedSessions, ...remoteSessions]);

    return {
      syncedCount,
      failedCount,
      remainingQueue,
      mergedState: {
        ...state,
        profile: {
          ...state.profile,
          id: userId,
          email: session.user.email ?? state.profile.email,
          isGuest: false,
        },
        lessonProgress: mergedProgress,
        sessions: mergedSessions,
        syncQueue: remainingQueue,
      },
      statusMessage:
        failedCount > 0
          ? `Synced ${syncedCount} items; ${failedCount} queued for retry.`
          : `Cloud sync complete (${syncedCount} items synced).`,
    };
  } catch (err) {
    return {
      syncedCount,
      failedCount: failedCount + 1,
      remainingQueue,
      mergedState: { ...state, sessions: updatedSessions, syncQueue: remainingQueue },
      statusMessage: err instanceof Error ? err.message : 'Cloud sync encountered an error.',
    };
  }
}
