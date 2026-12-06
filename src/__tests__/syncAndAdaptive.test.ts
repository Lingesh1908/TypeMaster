import { describe, expect, it } from 'vitest';
import { ALL_LESSONS } from '../data/curriculum.ts';
import {
  adaptiveAdvisor,
  buildAdaptiveRepairDrill,
  evaluateKeyMastery,
  updateSkillStatsFromSession,
} from '../lib/adaptiveEngine.ts';
import { soundEngine } from '../lib/soundEngine.ts';
import { createDefaultSettings, loadWorkspaceState, saveWorkspaceState } from '../lib/storage.ts';
import {
  enqueueSyncItem,
  mergeLessonProgress,
  mergeProfiles,
  mergeUserSettings,
} from '../lib/syncEngine.ts';
import { createDefaultProfile } from '../lib/storage.ts';
import { sanitizeRecentSessions } from '../lib/typingEngine.ts';
import type { LessonProgressRecord, PracticeSessionRecord } from '../types/index.ts';

describe('adaptiveEngine, soundEngine, storage & sync conflict resolution', () => {
  it('requires sufficient accuracy and attempts before marking a key mastered', () => {
    expect(
      evaluateKeyMastery({
        keyChar: 'r',
        totalAttempts: 10,
        correctAttempts: 10,
        avgResponseMs: 180,
        confidenceScore: 0.9,
        mastered: false,
        updatedAt: '2026-12-06T00:00:00Z',
      })
    ).toBe(false);

    expect(
      evaluateKeyMastery({
        keyChar: 'r',
        totalAttempts: 30,
        correctAttempts: 29,
        avgResponseMs: 240,
        confidenceScore: 0.95,
        mastered: false,
        updatedAt: '2026-12-06T00:00:00Z',
      })
    ).toBe(true);
  });

  it('recommends a targeted repair drill when specific keys show repeated misses', () => {
    let stats = updateSkillStatsFromSession(
      {},
      Array.from({ length: 12 }, (_, idx) => ({
        charExpected: 'r',
        correct: idx < 6, // 50% accuracy on 'r'
        responseMs: 300,
      })),
      '2026-12-06T00:00:00Z'
    );
    const rec = adaptiveAdvisor.recommendNext({
      course: 'laptop',
      lessons: ALL_LESSONS,
      progressMap: {},
      skillStats: stats,
      recentSessions: [],
    });
    expect(rec.weakKeys).toContain('r');
    expect(rec.customDrill).toBeDefined();
    expect(rec.customDrill?.targetKeys).toContain('r');

    const drill = buildAdaptiveRepairDrill('mobile', ['k']);
    expect(drill.course).toBe('mobile');
    expect(drill.isAdaptiveRepair).toBe(true);
  });

  it('enforces mute immediately when master sound is disabled or volume is 0', () => {
    const cfg = createDefaultSettings();
    expect(soundEngine.isMuted(cfg.desktopSound)).toBe(false);
    expect(soundEngine.isMuted({ ...cfg.desktopSound, masterEnabled: false })).toBe(true);
    expect(soundEngine.isMuted({ ...cfg.desktopSound, volume: 0 })).toBe(true);
  });

  it('persists workspace state locally and deduplicates queued sync sessions', async () => {
    const initial = await loadWorkspaceState();
    initial.profile.displayName = 'Alex';
    initial.syncQueue = enqueueSyncItem([], {
      type: 'session',
      payload: { clientSessionId: 'abc-123' },
    });
    await saveWorkspaceState(initial);

    const reloaded = await loadWorkspaceState();
    expect(reloaded.profile.displayName).toBe('Alex');
    expect(reloaded.syncQueue).toHaveLength(1);

    const session: PracticeSessionRecord = {
      clientSessionId: 'unique-sess-1',
      lessonId: 'laptop-1',
      lessonTitle: '01. Posture',
      course: 'laptop',
      wpm: 35,
      rawWpm: 37,
      accuracy: 96,
      correctChars: 40,
      incorrectChars: 1,
      durationMs: 12000,
      xpEarned: 70,
      errorKeys: {},
      completedAt: '2026-12-06T10:00:00Z',
      synced: false,
    };
    const deduped = sanitizeRecentSessions([session, session]);
    expect(deduped).toHaveLength(1);
  });

  it('resolves sync conflicts deterministically without overwriting higher cloud progress', () => {
    const localProg: Record<string, LessonProgressRecord> = {
      'laptop-1': {
        lessonId: 'laptop-1',
        course: 'laptop',
        bestWpm: 28,
        bestRawWpm: 30,
        bestAccuracy: 92,
        stars: 1,
        attempts: 2,
        completed: true,
        xpAwarded: true,
        updatedAt: '2026-12-06T09:00:00Z',
      },
    };
    const remoteProg: Record<string, LessonProgressRecord> = {
      'laptop-1': {
        lessonId: 'laptop-1',
        course: 'laptop',
        bestWpm: 44,
        bestRawWpm: 46,
        bestAccuracy: 98,
        stars: 3,
        attempts: 4,
        completed: true,
        xpAwarded: true,
        updatedAt: '2026-12-06T08:00:00Z',
      },
    };

    const merged = mergeLessonProgress(localProg, remoteProg);
    expect(merged['laptop-1'].bestWpm).toBe(44);
    expect(merged['laptop-1'].stars).toBe(3);

    const sOld = { ...createDefaultSettings(), updatedAt: '2026-12-06T08:00:00Z' };
    const sNew = { ...createDefaultSettings(), theme: 'light' as const, updatedAt: '2026-12-06T10:00:00Z' };
    expect(mergeUserSettings(sOld, sNew).theme).toBe('light');

    const pLocal = { ...createDefaultProfile('u1'), totalXp: 120, updatedAt: '2026-12-06T08:00:00Z' };
    const pRemote = { ...createDefaultProfile('u1'), totalXp: 350, updatedAt: '2026-12-06T09:00:00Z' };
    expect(mergeProfiles(pLocal, pRemote).totalXp).toBe(350);
  });
});
