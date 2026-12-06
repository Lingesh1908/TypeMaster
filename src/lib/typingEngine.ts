import type {
  CourseTrack,
  KeystrokeEvent,
  LessonDefinition,
  LessonProgressRecord,
  PracticeSessionRecord,
  TypingMetrics,
} from '../types/index.ts';

/**
 * Standard Net WPM formula:
 * 1 standard word = 5 correctly entered characters.
 * WPM = (correctChars / 5) / (elapsedMs / 60000)
 */
export function calculateWpm(correctChars: number, elapsedMs: number): number {
  if (correctChars <= 0 || elapsedMs <= 0) return 0;
  const minutes = Math.max(elapsedMs, 1000) / 60000;
  return Math.round(correctChars / 5 / minutes);
}

/**
 * Raw WPM measures gross typing throughput before error subtraction:
 * Raw WPM = (totalTypedChars / 5) / (elapsedMs / 60000)
 */
export function calculateRawWpm(totalTypedChars: number, elapsedMs: number): number {
  if (totalTypedChars <= 0 || elapsedMs <= 0) return 0;
  const minutes = Math.max(elapsedMs, 1000) / 60000;
  return Math.round(totalTypedChars / 5 / minutes);
}

/**
 * Documented Accuracy Formula:
 * Accuracy = (correctKeystrokes / totalKeystrokes) * 100
 * Every keystroke attempt (including mistakes later corrected via Backspace)
 * is counted in totalKeystrokes so learners cannot inflate accuracy to 100%
 * merely by deleting errors. Returns 100 when 0 keystrokes have occurred yet.
 */
export function calculateAccuracy(correctKeystrokes: number, totalKeystrokes: number): number {
  if (totalKeystrokes <= 0) return 100;
  const clampedCorrect = Math.max(0, Math.min(correctKeystrokes, totalKeystrokes));
  return Math.round((clampedCorrect / totalKeystrokes) * 1000) / 10;
}

export interface CharacterEvaluation {
  index: number;
  expected: string;
  typed: string | null;
  status: 'correct' | 'incorrect' | 'pending' | 'current';
}

export function evaluateCharacterMatch(targetText: string, typedText: string): CharacterEvaluation[] {
  const result: CharacterEvaluation[] = [];
  for (let i = 0; i < targetText.length; i++) {
    const expected = targetText[i];
    if (i < typedText.length) {
      const typed = typedText[i];
      result.push({
        index: i,
        expected,
        typed,
        status: typed === expected ? 'correct' : 'incorrect',
      });
    } else if (i === typedText.length) {
      result.push({
        index: i,
        expected,
        typed: null,
        status: 'current',
      });
    } else {
      result.push({
        index: i,
        expected,
        typed: null,
        status: 'pending',
      });
    }
  }
  return result;
}

export function computeMetrics(
  targetText: string,
  typedText: string,
  keystrokes: KeystrokeEvent[],
  elapsedMs: number
): TypingMetrics {
  let correctChars = 0;
  let incorrectChars = 0;

  const checkLen = Math.min(targetText.length, typedText.length);
  for (let i = 0; i < checkLen; i++) {
    if (typedText[i] === targetText[i]) {
      correctChars++;
    } else {
      incorrectChars++;
    }
  }

  let correctKeystrokes = 0;
  const errorKeys: Record<string, number> = {};
  const errorBigrams: Record<string, number> = {};

  for (const k of keystrokes) {
    if (k.correct) {
      correctKeystrokes++;
    } else {
      const keyLabel = k.charExpected === ' ' ? 'Space' : k.charExpected.toLowerCase();
      errorKeys[keyLabel] = (errorKeys[keyLabel] ?? 0) + 1;
      if (k.previousChar) {
        const prev = k.previousChar === ' ' ? '_' : k.previousChar.toLowerCase();
        const curr = k.charExpected === ' ' ? '_' : k.charExpected.toLowerCase();
        const bigram = `${prev}${curr}`;
        errorBigrams[bigram] = (errorBigrams[bigram] ?? 0) + 1;
      }
    }
  }

  const totalKeystrokes = keystrokes.length;
  const wpm = calculateWpm(correctChars, elapsedMs);
  const rawWpm = calculateRawWpm(Math.max(typedText.length, totalKeystrokes), elapsedMs);
  const accuracy = calculateAccuracy(correctKeystrokes, totalKeystrokes);
  const progressPercent =
    targetText.length > 0 ? Math.min(100, Math.round((correctChars / targetText.length) * 100)) : 0;

  return {
    wpm,
    rawWpm,
    accuracy,
    correctChars,
    incorrectChars,
    totalKeystrokes,
    correctKeystrokes,
    elapsedMs,
    progressPercent,
    errorKeys,
    errorBigrams,
  };
}

/**
 * Lesson passes only when all target characters match accurately
 * (never marks incorrect remaining characters as correct) AND accuracy meets threshold.
 */
export function isLessonPassed(
  targetText: string,
  typedText: string,
  accuracy: number,
  lesson: Pick<LessonDefinition, 'requiredAccuracy'>
): boolean {
  if (typedText.length !== targetText.length) return false;
  if (typedText !== targetText) return false;
  return accuracy >= lesson.requiredAccuracy;
}

export function calculateLessonStars(
  wpm: number,
  accuracy: number,
  passed: boolean,
  lesson: Pick<LessonDefinition, 'requiredAccuracy' | 'targetWpm'>
): 0 | 1 | 2 | 3 {
  if (!passed) return 0;
  if (accuracy >= 97 && wpm >= lesson.targetWpm * 1.15) return 3;
  if (accuracy >= Math.max(lesson.requiredAccuracy + 3, 93) && wpm >= lesson.targetWpm * 0.85) return 2;
  return 1;
}

/**
 * Deterministic XP reward rules (mirrored in server-side validation):
 * - Rewards consistency, accuracy, and completion rather than raw speed alone.
 * - First-time lesson completion grants full base XP; repeat practice grants 35% review XP.
 * - Accuracy >= 96% grants +20% precision bonus.
 * - Streak bonus adds up to +25 XP.
 */
export function calculateXpAward(params: {
  baseXp: number;
  passed: boolean;
  accuracy: number;
  wpm: number;
  isFirstCompletion: boolean;
  streakDays: number;
}): number {
  if (!params.passed) {
    // Effort XP for incomplete or retry attempts (capped small)
    return params.accuracy >= 75 ? 10 : 5;
  }

  const base = params.isFirstCompletion ? params.baseXp : Math.max(15, Math.round(params.baseXp * 0.35));
  const accuracyBonus = params.accuracy >= 98 ? 25 : params.accuracy >= 95 ? 15 : params.accuracy >= 90 ? 5 : 0;
  const streakBonus = Math.min(25, Math.max(0, params.streakDays) * 3);
  return base + accuracyBonus + streakBonus;
}

export function getLevelFromXp(totalXp: number): {
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPercent: number;
} {
  let level = 1;
  let xpRemaining = Math.max(0, totalXp);
  let needed = 150;

  while (xpRemaining >= needed) {
    xpRemaining -= needed;
    level++;
    needed = Math.round(150 * Math.pow(1.22, level - 1));
  }

  return {
    level,
    currentLevelXp: xpRemaining,
    nextLevelXp: needed,
    progressPercent: Math.min(100, Math.round((xpRemaining / needed) * 100)),
  };
}

export function isLessonUnlocked(
  lesson: LessonDefinition,
  progressMap: Record<string, LessonProgressRecord>,
  startingLevel: 'beginner' | 'intermediate' | 'advanced'
): boolean {
  if (lesson.isAdaptiveRepair) return true;
  if (!lesson.unlockRequirement) return true;

  // Allow intermediate/advanced learners immediate access up to appropriate tier
  if (startingLevel === 'intermediate' && lesson.order <= 6) return true;
  if (startingLevel === 'advanced' && lesson.order <= 10) return true;

  const reqProgress = progressMap[lesson.unlockRequirement];
  return Boolean(reqProgress?.completed);
}

export function updateStreakState(
  lastPracticeDate: string | undefined,
  currentStreak: number,
  longestStreak: number,
  todayIsoDate: string
): { currentStreak: number; longestStreak: number; lastPracticeDate: string } {
  const todayDay = todayIsoDate.slice(0, 10);
  if (!lastPracticeDate) {
    return {
      currentStreak: 1,
      longestStreak: Math.max(1, longestStreak),
      lastPracticeDate: todayDay,
    };
  }

  const prevDay = lastPracticeDate.slice(0, 10);
  if (prevDay === todayDay) {
    return {
      currentStreak: Math.max(1, currentStreak),
      longestStreak: Math.max(longestStreak, Math.max(1, currentStreak)),
      lastPracticeDate: todayDay,
    };
  }

  const prevMs = Date.parse(`${prevDay}T00:00:00Z`);
  const todayMs = Date.parse(`${todayDay}T00:00:00Z`);
  const diffDays = Math.round((todayMs - prevMs) / (1000 * 60 * 60 * 24));

  if (diffDays === 1) {
    const nextStreak = currentStreak + 1;
    return {
      currentStreak: nextStreak,
      longestStreak: Math.max(longestStreak, nextStreak),
      lastPracticeDate: todayDay,
    };
  }

  return {
    currentStreak: 1,
    longestStreak: Math.max(longestStreak, 1),
    lastPracticeDate: todayDay,
  };
}

export function recommendStartingLessonFromPlacement(
  course: CourseTrack,
  wpm: number,
  accuracy: number
): string {
  if (course === 'mobile') {
    if (accuracy < 88 || wpm < 18) return 'mobile-1';
    if (wpm < 30) return 'mobile-4';
    return 'mobile-7';
  }
  if (accuracy < 90 || wpm < 22) return 'laptop-1';
  if (wpm < 40) return 'laptop-6';
  return 'laptop-10';
}

export function createClientSessionId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `sess_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export function sanitizeRecentSessions(sessions: PracticeSessionRecord[]): PracticeSessionRecord[] {
  const seen = new Set<string>();
  return sessions
    .filter((s) => {
      if (seen.has(s.clientSessionId)) return false;
      seen.add(s.clientSessionId);
      return true;
    })
    .sort((a, b) => Date.parse(b.completedAt) - Date.parse(a.completedAt));
}
