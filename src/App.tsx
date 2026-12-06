import React, { useCallback, useEffect, useState } from 'react';
import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';
import { Trophy } from 'lucide-react';
import { getLessonById, LAPTOP_LESSONS } from './data/curriculum.ts';
import { updateSkillStatsFromSession } from './lib/adaptiveEngine.ts';
import { soundEngine } from './lib/soundEngine.ts';
import { evaluateNewAchievements } from './lib/statsService.ts';
import {
  clearLocalWorkspace,
  createInitialWorkspaceState,
  loadWorkspaceState,
  saveWorkspaceState,
  type LocalWorkspaceState,
} from './lib/storage.ts';
import { getSupabaseClient, isSupabaseConfigured } from './lib/supabaseClient.ts';
import { enqueueSyncItem, synchronizeWithCloud } from './lib/syncEngine.ts';
import {
  calculateLessonStars,
  calculateXpAward,
  createClientSessionId,
  getLevelFromXp,
  sanitizeRecentSessions,
  updateStreakState,
} from './lib/typingEngine.ts';
import { AppShell } from './components/AppShell.tsx';
import type { TypingCompletionPayload } from './components/TypingRunner.tsx';
import { AccountSyncPage } from './pages/AccountSyncPage.tsx';
import { AchievementsPage } from './pages/AchievementsPage.tsx';
import { AuthPage } from './pages/AuthPage.tsx';
import { CoursesPage } from './pages/CoursesPage.tsx';
import { DashboardPage } from './pages/DashboardPage.tsx';
import { LandingPage } from './pages/LandingPage.tsx';
import { LessonPage } from './pages/LessonPage.tsx';
import { MiniGamesPage } from './pages/MiniGamesPage.tsx';
import { OnboardingPage } from './pages/OnboardingPage.tsx';
import { SettingsPage } from './pages/SettingsPage.tsx';
import { StatisticsPage } from './pages/StatisticsPage.tsx';
import type {
  AppRoute,
  CourseTrack,
  LessonDefinition,
  PracticeSessionRecord,
  UserSettings,
} from './types/index.ts';

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0B0E1A] text-slate-100 flex items-center justify-center p-6">
          <div className="max-w-md rounded-2xl border border-slate-800 bg-[#12172A] p-6 space-y-4 text-center">
            <h1 className="text-xl font-display font-bold">Something went wrong</h1>
            <p className="text-sm text-slate-400">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium"
            >
              Reload TypeMaster
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const VALID_ROUTES = new Set<AppRoute>([
  'landing',
  'onboarding',
  'auth',
  'dashboard',
  'courses',
  'lesson',
  'statistics',
  'achievements',
  'games',
  'settings',
  'account',
]);

function detectInitialCourse(): CourseTrack {
  if (typeof window !== 'undefined' && window.innerWidth < 768) {
    return 'mobile';
  }
  return 'laptop';
}

export function TypeMasterApp({ initialState }: { initialState?: LocalWorkspaceState }) {
  const [workspace, setWorkspace] = useState<LocalWorkspaceState>(
    () => initialState ?? createInitialWorkspaceState()
  );
  const [hydrated, setHydrated] = useState(Boolean(initialState));
  const [route, setRoute] = useState<AppRoute>(() =>
    initialState?.profile.onboardingCompleted ? 'dashboard' : 'landing'
  );
  const [activeCourse, setActiveCourse] = useState<CourseTrack>(detectInitialCourse);
  const [activeLesson, setActiveLesson] = useState<LessonDefinition>(LAPTOP_LESSONS[0]);
  const [syncStatusMessage, setSyncStatusMessage] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [toastAchievement, setToastAchievement] = useState<string | null>(null);

  // Hydrate persisted IndexedDB state on startup
  useEffect(() => {
    if (initialState) return;
    let active = true;
    loadWorkspaceState().then((loaded) => {
      if (!active) return;
      setWorkspace(loaded);
      if (loaded.profile.preferredTrack === 'mobile') {
        setActiveCourse('mobile');
      } else if (loaded.profile.preferredTrack === 'laptop') {
        setActiveCourse('laptop');
      }
      if (loaded.profile.onboardingCompleted) {
        setRoute('dashboard');
      }
      setHydrated(true);
    });
    return () => {
      active = false;
    };
  }, [initialState]);

  // Persist workspace changes locally
  useEffect(() => {
    if (!hydrated) return;
    void saveWorkspaceState(workspace);
  }, [workspace, hydrated]);

  // Sync Tailwind .dark class, reduced-motion class, and Capacitor StatusBar
  useEffect(() => {
    const root = document.documentElement;
    if (workspace.settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    if (workspace.settings.reducedMotion) {
      root.classList.add('reduce-motion');
    } else {
      root.classList.remove('reduce-motion');
    }

    if (Capacitor.isNativePlatform()) {
      void StatusBar.setStyle({
        style: workspace.settings.theme === 'dark' ? Style.Dark : Style.Light,
      }).catch(() => {});
    }
  }, [workspace.settings.theme, workspace.settings.reducedMotion]);

  // Handle Android hardware Back button in Capacitor
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const listener = CapApp.addListener('backButton', () => {
      if (route === 'lesson') {
        setRoute('courses');
      } else if (route !== 'dashboard' && route !== 'landing') {
        setRoute('dashboard');
      } else {
        void CapApp.exitApp();
      }
    });
    return () => {
      void listener.then((handle) => handle.remove());
    };
  }, [route]);

  // Cleanup Web Audio resources on unmount
  useEffect(() => {
    return () => {
      soundEngine.dispose();
    };
  }, []);

  const activeSoundProfile =
    activeCourse === 'mobile'
      ? workspace.settings.mobileSound
      : workspace.settings.desktopSound;

  const handleToggleMute = useCallback(() => {
    const key = activeCourse === 'mobile' ? 'mobileSound' : 'desktopSound';
    setWorkspace((prev) => {
      const current = prev.settings[key];
      const nextSettings: UserSettings = {
        ...prev.settings,
        [key]: { ...current, masterEnabled: !current.masterEnabled },
        updatedAt: new Date().toISOString(),
      };
      return { ...prev, settings: nextSettings };
    });
  }, [activeCourse]);

  const handleSyncNow = useCallback(async () => {
    setIsSyncing(true);
    try {
      const result = await synchronizeWithCloud(workspace);
      setWorkspace(result.mergedState);
      setSyncStatusMessage(result.statusMessage);
    } finally {
      setIsSyncing(false);
    }
  }, [workspace]);

  // Automatically attempt queued sync when connection returns
  useEffect(() => {
    const handleOnline = () => {
      if (isSupabaseConfigured && !workspace.profile.isGuest && workspace.syncQueue.length > 0) {
        void handleSyncNow();
      }
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [workspace.profile.isGuest, workspace.syncQueue.length, handleSyncNow]);

  const handleStartLesson = useCallback((lesson: LessonDefinition) => {
    setActiveCourse(lesson.course);
    setActiveLesson(lesson);
    setRoute('lesson');
  }, []);

  const handleRecordResult = useCallback(
    (lesson: LessonDefinition, payload: TypingCompletionPayload) => {
      const nowIso = new Date().toISOString();
      const prevProgress = workspace.lessonProgress[lesson.id];
      const isFirstCompletion = payload.passed && !prevProgress?.completed;
      const isPersonalBest =
        payload.passed && (!prevProgress || payload.metrics.wpm > prevProgress.bestWpm);

      const streakState = payload.passed
        ? updateStreakState(
            workspace.profile.lastPracticeDate,
            workspace.profile.currentStreak,
            workspace.profile.longestStreak,
            nowIso
          )
        : {
            currentStreak: workspace.profile.currentStreak,
            longestStreak: workspace.profile.longestStreak,
            lastPracticeDate: workspace.profile.lastPracticeDate,
          };

      const xpEarned = calculateXpAward({
        baseXp: lesson.xpReward,
        passed: payload.passed,
        accuracy: payload.metrics.accuracy,
        wpm: payload.metrics.wpm,
        isFirstCompletion,
        streakDays: streakState.currentStreak,
      });

      const stars = calculateLessonStars(
        payload.metrics.wpm,
        payload.metrics.accuracy,
        payload.passed,
        lesson
      );

      const sessionRecord: PracticeSessionRecord = {
        clientSessionId: createClientSessionId(),
        lessonId: lesson.id,
        lessonTitle: lesson.title,
        course: lesson.course,
        wpm: payload.metrics.wpm,
        rawWpm: payload.metrics.rawWpm,
        accuracy: payload.metrics.accuracy,
        correctChars: payload.metrics.correctChars,
        incorrectChars: payload.metrics.incorrectChars,
        durationMs: payload.metrics.elapsedMs,
        xpEarned,
        errorKeys: payload.metrics.errorKeys,
        completedAt: nowIso,
        synced: false,
      };

      setWorkspace((prev) => {
        const prevLessonProg = prev.lessonProgress[lesson.id];
        const nextProgress = {
          ...prev.lessonProgress,
          [lesson.id]: {
            lessonId: lesson.id,
            course: lesson.course,
            bestWpm: Math.max(prevLessonProg?.bestWpm ?? 0, payload.passed ? payload.metrics.wpm : 0),
            bestRawWpm: Math.max(
              prevLessonProg?.bestRawWpm ?? 0,
              payload.passed ? payload.metrics.rawWpm : 0
            ),
            bestAccuracy: Math.max(
              prevLessonProg?.bestAccuracy ?? 0,
              payload.passed ? payload.metrics.accuracy : 0
            ),
            stars: Math.max(prevLessonProg?.stars ?? 0, stars) as 0 | 1 | 2 | 3,
            attempts: (prevLessonProg?.attempts ?? 0) + 1,
            completed: Boolean(prevLessonProg?.completed || payload.passed),
            xpAwarded: Boolean(prevLessonProg?.xpAwarded || isFirstCompletion),
            completedAt: prevLessonProg?.completedAt ?? (payload.passed ? nowIso : undefined),
            updatedAt: nowIso,
          },
        };

        const nextSkillStats = updateSkillStatsFromSession(
          prev.skillStats,
          payload.keystrokes,
          nowIso
        );

        const nextSessions = sanitizeRecentSessions([sessionRecord, ...prev.sessions]);

        const baseProfile = {
          ...prev.profile,
          currentStreak: streakState.currentStreak,
          longestStreak: streakState.longestStreak,
          lastPracticeDate: streakState.lastPracticeDate,
          updatedAt: nowIso,
        };

        const unlockedNow = evaluateNewAchievements({
          sessions: nextSessions,
          progressMap: nextProgress,
          profile: baseProfile,
          alreadyUnlocked: prev.achievements,
        });

        const achievementBonusXp = unlockedNow.reduce((sum, a) => sum + a.xpReward, 0);
        const totalXp = prev.profile.totalXp + xpEarned + achievementBonusXp;

        if (unlockedNow.length > 0) {
          soundEngine.playAchievementUnlock(
            lesson.course === 'mobile' ? prev.settings.mobileSound : prev.settings.desktopSound
          );
          setToastAchievement(`Achievement unlocked: ${unlockedNow[0].title}!`);
          window.setTimeout(() => setToastAchievement(null), 4000);
        }

        const nextAchievements = [
          ...prev.achievements,
          ...unlockedNow.map((a) => ({ achievementId: a.id, unlockedAt: nowIso })),
        ];

        const nextQueue = enqueueSyncItem(prev.syncQueue, {
          type: 'session',
          payload: sessionRecord,
        });

        return {
          ...prev,
          profile: {
            ...baseProfile,
            totalXp,
            level: getLevelFromXp(totalXp).level,
          },
          lessonProgress: nextProgress,
          sessions: nextSessions,
          skillStats: nextSkillStats,
          achievements: nextAchievements,
          syncQueue: nextQueue,
        };
      });

      return { xpEarned, isPersonalBest };
    },
    [workspace.lessonProgress, workspace.profile]
  );

  const handleSaveGameResult = useCallback(
    (gameId: 'cascade' | 'rhythm', score: number, wpm: number, combo: number) => {
      const nowIso = new Date().toISOString();
      const xpGain = Math.min(45, Math.max(10, Math.round(score / 40)));
      setWorkspace((prev) => {
        const existing = prev.miniGames[gameId];
        const totalXp = prev.profile.totalXp + xpGain;
        return {
          ...prev,
          profile: {
            ...prev.profile,
            totalXp,
            level: getLevelFromXp(totalXp).level,
            updatedAt: nowIso,
          },
          miniGames: {
            ...prev.miniGames,
            [gameId]: {
              gameId,
              highScore: Math.max(existing.highScore, score),
              bestWpm: Math.max(existing.bestWpm, wpm),
              bestCombo: Math.max(existing.bestCombo, combo),
              playedCount: existing.playedCount + 1,
              updatedAt: nowIso,
            },
          },
        };
      });
    },
    []
  );

  const handleNavigate = useCallback((nextRoute: AppRoute) => {
    setRoute(VALID_ROUTES.has(nextRoute) ? nextRoute : 'dashboard');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  if (route === 'landing') {
    return (
      <LandingPage
        hasOnboarded={workspace.profile.onboardingCompleted}
        soundProfile={activeSoundProfile}
        onNavigate={handleNavigate}
        onSelectTrack={(track) => setActiveCourse(track)}
        reducedMotion={workspace.settings.reducedMotion}
      />
    );
  }

  if (route === 'onboarding') {
    return (
      <OnboardingPage
        initialTheme={workspace.settings.theme}
        soundProfile={activeSoundProfile}
        onSkipToDashboard={() => handleNavigate('dashboard')}
        onComplete={(res) => {
          const nowIso = new Date().toISOString();
          setWorkspace((prev) => ({
            ...prev,
            profile: {
              ...prev.profile,
              displayName: res.displayName,
              startingLevel: res.startingLevel,
              preferredTrack: res.preferredTrack,
              dailyGoalMinutes: res.dailyGoalMinutes,
              placementWpm: res.placementWpm,
              placementAccuracy: res.placementAccuracy,
              onboardingCompleted: true,
              updatedAt: nowIso,
            },
            settings: {
              ...prev.settings,
              theme: res.theme,
              desktopSound: {
                ...prev.settings.desktopSound,
                masterEnabled: res.soundsEnabled,
                soundStyle: res.soundStyle,
              },
              mobileSound: {
                ...prev.settings.mobileSound,
                masterEnabled: res.soundsEnabled,
                soundStyle: res.soundStyle,
                hapticsEnabled: res.hapticsEnabled,
              },
              updatedAt: nowIso,
            },
          }));
          if (res.preferredTrack === 'mobile' || res.preferredTrack === 'laptop') {
            setActiveCourse(res.preferredTrack);
          }
          const recLesson = getLessonById(res.recommendedLessonId);
          if (recLesson) {
            setActiveLesson(recLesson);
          }
          setRoute('dashboard');
        }}
      />
    );
  }

  const isMuted = soundEngine.isMuted(activeSoundProfile);

  return (
    <ErrorBoundary>
      <AppShell
        currentRoute={route}
        profile={workspace.profile}
        isMuted={isMuted}
        pendingSyncCount={workspace.syncQueue.length}
        onNavigate={handleNavigate}
        onToggleMute={handleToggleMute}
      >
        {toastAchievement && (
          <div
            role="status"
            className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-3 text-sm font-medium text-emerald-700 dark:text-emerald-300"
          >
            <Trophy className="w-4 h-4 shrink-0" />
            <span>{toastAchievement}</span>
          </div>
        )}

        {route === 'dashboard' && (
          <DashboardPage
            profile={workspace.profile}
            lessonProgress={workspace.lessonProgress}
            sessions={workspace.sessions}
            skillStats={workspace.skillStats}
            achievements={workspace.achievements}
            activeCourse={activeCourse}
            reducedMotion={workspace.settings.reducedMotion}
            onStartLesson={handleStartLesson}
            onSelectTrack={(t) => setActiveCourse(t)}
            onNavigate={handleNavigate}
          />
        )}

        {route === 'courses' && (
          <CoursesPage
            activeCourse={activeCourse}
            startingLevel={workspace.profile.startingLevel}
            lessonProgress={workspace.lessonProgress}
            skillStats={workspace.skillStats}
            recentSessions={workspace.sessions}
            onSelectCourse={(c) => setActiveCourse(c)}
            onStartLesson={handleStartLesson}
          />
        )}

        {route === 'lesson' && (
          <LessonPage
            lesson={activeLesson}
            soundProfile={
              activeLesson.course === 'mobile'
                ? workspace.settings.mobileSound
                : workspace.settings.desktopSound
            }
            reducedMotion={workspace.settings.reducedMotion}
            onToggleMute={handleToggleMute}
            onRecordResult={handleRecordResult}
            onStartLesson={handleStartLesson}
            onExit={() => handleNavigate('courses')}
          />
        )}

        {route === 'statistics' && (
          <StatisticsPage
            sessions={workspace.sessions}
            lessonProgress={workspace.lessonProgress}
            skillStats={workspace.skillStats}
            onNavigate={handleNavigate}
          />
        )}

        {route === 'achievements' && (
          <AchievementsPage
            profile={workspace.profile}
            sessions={workspace.sessions}
            unlockedAchievements={workspace.achievements}
          />
        )}

        {route === 'games' && (
          <MiniGamesPage
            miniGames={workspace.miniGames}
            soundProfile={activeSoundProfile}
            activeCourse={activeCourse}
            onSaveGameResult={handleSaveGameResult}
          />
        )}

        {route === 'settings' && (
          <SettingsPage
            profile={workspace.profile}
            settings={workspace.settings}
            onUpdateSettings={(next) => {
              setWorkspace((prev) => ({
                ...prev,
                settings: next,
                syncQueue: enqueueSyncItem(prev.syncQueue, { type: 'settings', payload: next }),
              }));
            }}
            onUpdateDailyGoal={(minutes) => {
              setWorkspace((prev) => ({
                ...prev,
                profile: {
                  ...prev.profile,
                  dailyGoalMinutes: minutes,
                  updatedAt: new Date().toISOString(),
                },
              }));
            }}
            onResetWorkspace={async () => {
              const fresh = await clearLocalWorkspace();
              setWorkspace(fresh);
            }}
          />
        )}

        {route === 'auth' && (
          <AuthPage
            profile={workspace.profile}
            onAuthSuccess={async (email, userId) => {
              const updated: LocalWorkspaceState = {
                ...workspace,
                profile: {
                  ...workspace.profile,
                  id: userId,
                  email,
                  isGuest: false,
                  updatedAt: new Date().toISOString(),
                },
              };
              setWorkspace(updated);
              const syncRes = await synchronizeWithCloud(updated);
              setWorkspace(syncRes.mergedState);
              setSyncStatusMessage(syncRes.statusMessage);
            }}
            onSignOut={async () => {
              const supabase = getSupabaseClient();
              if (supabase) await supabase.auth.signOut();
              setWorkspace((prev) => ({
                ...prev,
                profile: {
                  ...prev.profile,
                  id: 'guest-local',
                  email: undefined,
                  isGuest: true,
                },
              }));
            }}
            onNavigate={handleNavigate}
          />
        )}

        {route === 'account' && (
          <AccountSyncPage
            workspace={workspace}
            syncStatusMessage={syncStatusMessage}
            isSyncing={isSyncing}
            onSyncNow={handleSyncNow}
            onNavigate={handleNavigate}
          />
        )}
      </AppShell>
    </ErrorBoundary>
  );
}

export default TypeMasterApp;
