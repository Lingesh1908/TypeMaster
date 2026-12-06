import { describe, expect, it } from 'vitest';
import { LAPTOP_LESSONS } from '../data/curriculum.ts';
import {
  calculateAccuracy,
  calculateLessonStars,
  calculateRawWpm,
  calculateWpm,
  calculateXpAward,
  computeMetrics,
  isLessonPassed,
  isLessonUnlocked,
  updateStreakState,
} from '../lib/typingEngine.ts';
import type { KeystrokeEvent, LessonProgressRecord } from '../types/index.ts';

describe('typingEngine', () => {
  it('calculates net WPM as correctChars / 5 / minutes', () => {
    // 250 correct chars in 60 seconds = 50 words / 1 min = 50 WPM
    expect(calculateWpm(250, 60000)).toBe(50);
    // 100 correct chars in 30 seconds = 20 words / 0.5 min = 40 WPM
    expect(calculateWpm(100, 30000)).toBe(40);
    expect(calculateWpm(0, 10000)).toBe(0);
  });

  it('calculates raw WPM independently of net WPM', () => {
    expect(calculateRawWpm(300, 60000)).toBe(60);
  });

  it('tracks accuracy across all keystrokes including corrected mistakes', () => {
    expect(calculateAccuracy(0, 0)).toBe(100);
    expect(calculateAccuracy(95, 100)).toBe(95);
    expect(calculateAccuracy(18, 20)).toBe(90);
  });

  it('tracks error keys and bigrams accurately in computeMetrics', () => {
    const keystrokes: KeystrokeEvent[] = [
      { charExpected: 'f', charTyped: 'f', correct: true, timestampMs: 100, responseMs: 100 },
      {
        charExpected: 'r',
        charTyped: 't',
        correct: false,
        timestampMs: 250,
        responseMs: 150,
        previousChar: 'f',
      },
      {
        charExpected: 'r',
        charTyped: 'r',
        correct: true,
        timestampMs: 400,
        responseMs: 150,
        previousChar: 'f',
      },
    ];
    const metrics = computeMetrics('fr', 'fr', keystrokes, 10000);
    expect(metrics.errorKeys.r).toBe(1);
    expect(metrics.errorBigrams.fr).toBe(1);
    expect(metrics.accuracy).toBe(66.7);
  });

  it('never marks incorrect text as passed even when lengths match', () => {
    const lesson = LAPTOP_LESSONS[0];
    expect(isLessonPassed('f j', 'f x', 95, lesson)).toBe(false);
    expect(isLessonPassed('f j', 'f j', 85, lesson)).toBe(false);
    expect(isLessonPassed('f j', 'f j', 95, lesson)).toBe(true);
  });

  it('unlocks sequential lessons only after prerequisite completion for beginners', () => {
    const progress: Record<string, LessonProgressRecord> = {};
    expect(isLessonUnlocked(LAPTOP_LESSONS[0], progress, 'beginner')).toBe(true);
    expect(isLessonUnlocked(LAPTOP_LESSONS[1], progress, 'beginner')).toBe(false);

    progress['laptop-1'] = {
      lessonId: 'laptop-1',
      course: 'laptop',
      bestWpm: 22,
      bestRawWpm: 24,
      bestAccuracy: 95,
      stars: 2,
      attempts: 1,
      completed: true,
      xpAwarded: true,
      updatedAt: new Date().toISOString(),
    };
    expect(isLessonUnlocked(LAPTOP_LESSONS[1], progress, 'beginner')).toBe(true);
  });

  it('awards full XP on first completion and reduced review XP on repeats', () => {
    const first = calculateXpAward({
      baseXp: 100,
      passed: true,
      accuracy: 96,
      wpm: 40,
      isFirstCompletion: true,
      streakDays: 2,
    });
    const repeat = calculateXpAward({
      baseXp: 100,
      passed: true,
      accuracy: 96,
      wpm: 40,
      isFirstCompletion: false,
      streakDays: 2,
    });
    expect(first).toBeGreaterThan(repeat);
    expect(first).toBe(100 + 15 + 6);
    expect(repeat).toBe(35 + 15 + 6);
  });

  it('computes stars and daily streaks deterministically', () => {
    expect(calculateLessonStars(30, 98, true, LAPTOP_LESSONS[0])).toBe(3);
    const s1 = updateStreakState('2026-12-05', 2, 4, '2026-12-06T12:00:00Z');
    expect(s1.currentStreak).toBe(3);
    expect(s1.longestStreak).toBe(4);
    const sReset = updateStreakState('2026-12-01', 5, 5, '2026-12-06T12:00:00Z');
    expect(sReset.currentStreak).toBe(1);
    expect(sReset.longestStreak).toBe(5);
  });
});
