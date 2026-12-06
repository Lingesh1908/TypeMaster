import type {
  AdaptiveRecommendation,
  CoachMood,
  CourseTrack,
  KeySkillStat,
  LessonDefinition,
  LessonProgressRecord,
  PracticeSessionRecord,
} from '../types/index.ts';
import { getFingerForKey } from '../data/curriculum.ts';

/**
 * Modular advisor interface so an optional AI coaching API can plug in later
 * while keeping rules-based coaching 100% functional offline and key-free.
 */
export interface CoachingAdvisor {
  recommendNext(context: {
    course: CourseTrack;
    lessons: LessonDefinition[];
    progressMap: Record<string, LessonProgressRecord>;
    skillStats: Record<string, KeySkillStat>;
    recentSessions: PracticeSessionRecord[];
  }): AdaptiveRecommendation;
}

const REPAIR_WORD_BANK: Record<string, string[]> = {
  a: ['ask', 'all', 'away', 'area', 'alpha', 'atlas'],
  b: ['base', 'best', 'build', 'bring', 'bright', 'balance'],
  c: ['code', 'core', 'calm', 'clear', 'craft', 'cycle'],
  d: ['data', 'desk', 'deep', 'drive', 'daily', 'draft'],
  e: ['each', 'ease', 'edge', 'enter', 'exact', 'every'],
  f: ['fast', 'find', 'firm', 'flow', 'focus', 'frame'],
  g: ['gain', 'gear', 'give', 'glide', 'goal', 'guide'],
  h: ['hand', 'hard', 'head', 'help', 'home', 'hold'],
  i: ['idea', 'index', 'input', 'inner', 'item', 'issue'],
  j: ['join', 'jump', 'just', 'journal', 'judge', 'joint'],
  k: ['keep', 'key', 'kind', 'known', 'keyboard', 'kit'],
  l: ['land', 'last', 'lead', 'learn', 'level', 'line'],
  m: ['main', 'make', 'mark', 'mind', 'mode', 'move'],
  n: ['name', 'near', 'need', 'next', 'note', 'north'],
  o: ['open', 'order', 'other', 'outer', 'output', 'over'],
  p: ['pace', 'page', 'part', 'path', 'plan', 'point'],
  q: ['quick', 'quiet', 'quite', 'quote', 'query', 'quest'],
  r: ['rate', 'reach', 'read', 'ready', 'right', 'river'],
  s: ['safe', 'same', 'save', 'scale', 'score', 'skill'],
  t: ['take', 'task', 'team', 'test', 'text', 'time'],
  u: ['unit', 'until', 'upper', 'urban', 'usage', 'user'],
  v: ['valid', 'value', 'vast', 'verb', 'view', 'voice'],
  w: ['wait', 'walk', 'warm', 'wave', 'week', 'word'],
  x: ['axis', 'box', 'exact', 'exit', 'next', 'text'],
  y: ['year', 'yield', 'young', 'your', 'youth', 'sync'],
  z: ['zero', 'zone', 'zoom', 'zest', 'size', 'maze'],
};

/**
 * Computes key mastery strictly from accuracy, response time, and sufficient sample size.
 * High raw speed with low accuracy never marks a key mastered.
 */
export function evaluateKeyMastery(stat: KeySkillStat): boolean {
  if (stat.totalAttempts < 25) return false;
  const accuracy = (stat.correctAttempts / stat.totalAttempts) * 100;
  return accuracy >= 94 && stat.avgResponseMs <= 750 && stat.confidenceScore >= 0.78;
}

export function updateSkillStatsFromSession(
  currentStats: Record<string, KeySkillStat>,
  keystrokes: Array<{ charExpected: string; correct: boolean; responseMs: number }>,
  nowIso: string
): Record<string, KeySkillStat> {
  const next = { ...currentStats };

  for (const ks of keystrokes) {
    const normalized = ks.charExpected === ' ' ? 'space' : ks.charExpected.toLowerCase();
    if (!/^[a-z0-9.,;:'"/?!-]|space$/.test(normalized)) continue;

    const prev: KeySkillStat = next[normalized] ?? {
      keyChar: normalized,
      totalAttempts: 0,
      correctAttempts: 0,
      avgResponseMs: ks.responseMs || 320,
      confidenceScore: 0.5,
      mastered: false,
      updatedAt: nowIso,
    };

    const totalAttempts = prev.totalAttempts + 1;
    const correctAttempts = prev.correctAttempts + (ks.correct ? 1 : 0);
    const boundedMs = Math.min(2500, Math.max(40, ks.responseMs || prev.avgResponseMs));
    const avgResponseMs = Math.round(prev.avgResponseMs * 0.85 + boundedMs * 0.15);

    const accuracyRatio = correctAttempts / totalAttempts;
    const sampleConfidence = Math.min(1, totalAttempts / 30);
    const confidenceScore = Math.round(accuracyRatio * sampleConfidence * 100) / 100;

    const updated: KeySkillStat = {
      keyChar: normalized,
      totalAttempts,
      correctAttempts,
      avgResponseMs,
      confidenceScore,
      mastered: false,
      updatedAt: nowIso,
    };
    updated.mastered = evaluateKeyMastery(updated);
    next[normalized] = updated;
  }

  return next;
}

export function findWeakKeys(
  skillStats: Record<string, KeySkillStat>,
  limit = 4
): KeySkillStat[] {
  return Object.values(skillStats)
    .filter((s) => s.totalAttempts >= 5 && s.keyChar.length === 1)
    .map((s) => ({
      stat: s,
      accuracy: s.correctAttempts / s.totalAttempts,
    }))
    .filter((item) => item.accuracy < 0.94 || !item.stat.mastered)
    .sort((a, b) => a.accuracy - b.accuracy || b.stat.totalAttempts - a.stat.totalAttempts)
    .slice(0, limit)
    .map((item) => item.stat);
}

export function buildAdaptiveRepairDrill(
  course: CourseTrack,
  weakKeys: string[]
): LessonDefinition {
  const cleanKeys = weakKeys
    .map((k) => k.toLowerCase())
    .filter((k) => /^[a-z]$/.test(k));
  const focusKeys = cleanKeys.length > 0 ? cleanKeys.slice(0, 3) : ['r', 'e', 't'];

  const words: string[] = [];
  for (const key of focusKeys) {
    const bank = REPAIR_WORD_BANK[key] ?? [key.repeat(3), `${key}ea`, `${key}at`];
    words.push(...bank.slice(0, 4));
  }

  // Interleave words smoothly so the learner practices transitions
  const sequence: string[] = [];
  for (let round = 0; round < 2; round++) {
    for (let i = 0; i < words.length; i++) {
      sequence.push(words[(i + round * 2) % words.length]);
    }
  }
  const practiceText = sequence.slice(0, 16).join(' ');

  const primaryKey = focusKeys[0].toUpperCase();
  const fingerHint =
    course === 'laptop'
      ? `Use your ${getFingerForKey(focusKeys[0]).replace('-', ' ')} for "${primaryKey}" and return gently to the home row.`
      : `Keep your thumbs relaxed over the lower half and tap "${primaryKey}" cleanly without rushing.`;

  return {
    id: `adaptive-repair-${course}-${focusKeys.join('')}`,
    order: 99,
    course,
    title: `Targeted Repair: ${focusKeys.map((k) => k.toUpperCase()).join(' / ')} Precision`,
    description: `Focused accuracy recovery drill generated from your recent keystroke patterns on ${focusKeys
      .map((k) => `"${k.toUpperCase()}"`)
      .join(', ')}.`,
    difficulty: 'beginner',
    learningObjective: `Raise accuracy above 94% on ${focusKeys.map((k) => k.toUpperCase()).join(', ')} before increasing speed.`,
    targetKeys: focusKeys,
    steps: [
      {
        title: 'Slow down to lock in muscle memory',
        body: fingerHint,
        highlightKeys: focusKeys,
        demoAction: course === 'laptop' ? 'reach' : 'thumb-alternate',
      },
      {
        title: 'Verify clean transitions',
        body: 'Aim for steady, even spacing between words. Accuracy comes first; speed follows naturally.',
        highlightKeys: focusKeys,
      },
    ],
    practiceText,
    requiredAccuracy: 92,
    targetWpm: course === 'laptop' ? 24 : 20,
    xpReward: 65,
    isAdaptiveRepair: true,
  };
}

export class RulesBasedAdaptiveAdvisor implements CoachingAdvisor {
  recommendNext(context: {
    course: CourseTrack;
    lessons: LessonDefinition[];
    progressMap: Record<string, LessonProgressRecord>;
    skillStats: Record<string, KeySkillStat>;
    recentSessions: PracticeSessionRecord[];
  }): AdaptiveRecommendation {
    const courseLessons = context.lessons
      .filter((l) => l.course === context.course)
      .sort((a, b) => a.order - b.order);

    const weakStats = findWeakKeys(context.skillStats, 3);
    const weakKeys = weakStats.map((s) => s.keyChar);

    // Check recent struggle (repeated low-accuracy attempts or >2 retries on an incomplete lesson)
    const courseSessions = context.recentSessions.filter((s) => s.course === context.course);
    const lastSession = courseSessions[0];
    const recentStruggle =
      lastSession && (lastSession.accuracy < 88 || Object.keys(lastSession.errorKeys).length >= 4);

    // Find next uncompleted lesson in order
    const nextIncomplete =
      courseLessons.find((l) => !context.progressMap[l.id]?.completed) ?? courseLessons[courseLessons.length - 1];

    // Never jump difficulty up if recent accuracy is weak
    if (weakKeys.length > 0 && (recentStruggle || (weakStats[0] && weakStats[0].correctAttempts / weakStats[0].totalAttempts < 0.86))) {
      const drill = buildAdaptiveRepairDrill(context.course, weakKeys);
      return {
        recommendedLessonId: nextIncomplete.id,
        reason: `Your recent sessions show extra misses on ${weakKeys.map((k) => k.toUpperCase()).join(', ')}. A 45-second repair drill will stabilize accuracy first.`,
        weakKeys,
        weakBigrams: [],
        customDrill: drill,
        coachMessage: `I noticed "${weakKeys[0].toUpperCase()}" tripped you up a few times. Let's run a quick precision drill before advancing.`,
        coachMood: 'encouraging',
      };
    }

    if (lastSession && courseSessions.length >= 2) {
      const prevSession = courseSessions[1];
      if (lastSession.accuracy - prevSession.accuracy >= 4) {
        return {
          recommendedLessonId: nextIncomplete.id,
          reason: `Accuracy climbed +${(lastSession.accuracy - prevSession.accuracy).toFixed(1)}% on your last session.`,
          weakKeys,
          weakBigrams: [],
          coachMessage: `Great accuracy jump on your last run! You're ready for ${nextIncomplete.title}.`,
          coachMood: 'celebrating',
        };
      }
    }

    return {
      recommendedLessonId: nextIncomplete.id,
      reason: `Continue your progressive ${context.course === 'laptop' ? 'Touch Typing' : 'Mobile Thumb'} curriculum.`,
      weakKeys,
      weakBigrams: [],
      coachMessage:
        courseSessions.length === 0
          ? `Ready when you are. Start with ${nextIncomplete.title} and focus on clean accuracy.`
          : `Steady progress! Up next: ${nextIncomplete.title}.`,
      coachMood: 'happy',
    };
  }
}

export const adaptiveAdvisor = new RulesBasedAdaptiveAdvisor();

export function getLiveCoachReaction(params: {
  course: CourseTrack;
  streakCorrect: number;
  consecutiveErrors: number;
  expectedChar: string;
  accuracy: number;
  progressPercent: number;
}): { mood: CoachMood; message: string } {
  if (params.consecutiveErrors >= 3) {
    const keyLabel = params.expectedChar === ' ' ? 'Spacebar' : params.expectedChar.toUpperCase();
    const guidance =
      params.course === 'laptop'
        ? `Target "${keyLabel}" with your ${getFingerForKey(params.expectedChar).replace('-', ' ')}.`
        : `Slow your thumb slightly and tap "${keyLabel}" cleanly.`;
    return {
      mood: 'correcting',
      message: `Pause for a beat. ${guidance}`,
    };
  }

  if (params.streakCorrect > 0 && params.streakCorrect % 25 === 0) {
    return {
      mood: 'happy',
      message: `${params.streakCorrect} clean keystrokes in a row! Smooth rhythm.`,
    };
  }

  if (params.progressPercent >= 80 && params.accuracy >= 95) {
    return {
      mood: 'encouraging',
      message: 'Final stretch — keep that steady pace to the finish!',
    };
  }

  if (params.accuracy < 86 && params.progressPercent > 20) {
    return {
      mood: 'thinking',
      message: 'Ease back 10% on speed. Clean keystrokes raise net WPM faster than backspacing.',
    };
  }

  return {
    mood: 'idle',
    message:
      params.course === 'laptop'
        ? 'Keep wrists level and let your fingers return to F & J.'
        : 'Alternate left and right thumbs for balanced rhythm.',
  };
}
