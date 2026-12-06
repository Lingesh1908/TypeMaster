import type {
  AchievementDefinition,
  DailyMission,
  KeySkillStat,
  LessonProgressRecord,
  PracticeSessionRecord,
  UnlockedAchievement,
  UserProfile,
} from '../types/index.ts';

export const ACHIEVEMENTS: AchievementDefinition[] = [
  {
    id: 'first-lesson',
    title: 'First Keystrokes',
    description: 'Complete your very first typing lesson.',
    category: 'milestone',
    xpReward: 50,
    iconName: 'award',
  },
  {
    id: 'precision-95',
    title: 'Precision Tactician',
    description: 'Finish any lesson with 95% or higher accuracy.',
    category: 'accuracy',
    xpReward: 75,
    iconName: 'target',
  },
  {
    id: 'flawless-run',
    title: 'Zero Mistakes',
    description: 'Complete a full lesson with 100% accuracy.',
    category: 'accuracy',
    xpReward: 150,
    iconName: 'target',
  },
  {
    id: 'speed-40',
    title: 'Flow State 40',
    description: 'Reach 40 net WPM on a completed lesson.',
    category: 'speed',
    xpReward: 100,
    iconName: 'zap',
  },
  {
    id: 'speed-70',
    title: 'Velocity 70',
    description: 'Reach 70 net WPM with at least 94% accuracy.',
    category: 'speed',
    xpReward: 200,
    iconName: 'zap',
  },
  {
    id: 'streak-3',
    title: 'Three-Day Habit',
    description: 'Practice on 3 consecutive days.',
    category: 'streak',
    xpReward: 90,
    iconName: 'flame',
  },
  {
    id: 'dual-track',
    title: 'Bilingual Typist',
    description: 'Complete at least one Laptop lesson and one Mobile lesson.',
    category: 'milestone',
    xpReward: 120,
    iconName: 'smartphone',
  },
  {
    id: 'repair-master',
    title: 'Mistake Mechanic',
    description: 'Complete an adaptive repair drill with 92%+ accuracy.',
    category: 'adaptive',
    xpReward: 80,
    iconName: 'wrench',
  },
];

export interface AggregatedStats {
  totalSessions: number;
  totalDurationMinutes: number;
  latestWpm: number | null;
  latestAccuracy: number | null;
  averageWpm: number;
  averageAccuracy: number;
  bestWpm: number;
  bestAccuracy: number;
  totalCorrectChars: number;
  totalIncorrectChars: number;
  laptopCompletedCount: number;
  mobileCompletedCount: number;
  laptopAvgWpm: number;
  mobileAvgWpm: number;
  strongestKeys: KeySkillStat[];
  weakestKeys: KeySkillStat[];
  weeklyActivity: Array<{ dayLabel: string; isoDate: string; minutes: number; sessions: number }>;
}

export function computeAggregatedStats(
  sessions: PracticeSessionRecord[],
  progressMap: Record<string, LessonProgressRecord>,
  skillStats: Record<string, KeySkillStat>,
  nowDate = new Date()
): AggregatedStats {
  const sorted = [...sessions].sort(
    (a, b) => Date.parse(b.completedAt) - Date.parse(a.completedAt)
  );

  const totalSessions = sorted.length;
  const totalDurationMinutes = Math.round(
    sorted.reduce((sum, s) => sum + s.durationMs, 0) / 60000
  );

  const latestWpm = sorted[0]?.wpm ?? null;
  const latestAccuracy = sorted[0]?.accuracy ?? null;

  const averageWpm =
    totalSessions > 0
      ? Math.round(sorted.reduce((sum, s) => sum + s.wpm, 0) / totalSessions)
      : 0;
  const averageAccuracy =
    totalSessions > 0
      ? Math.round((sorted.reduce((sum, s) => sum + s.accuracy, 0) / totalSessions) * 10) / 10
      : 0;

  const bestWpm = sorted.reduce((max, s) => Math.max(max, s.wpm), 0);
  const bestAccuracy = sorted.reduce((max, s) => Math.max(max, s.accuracy), 0);

  const totalCorrectChars = sorted.reduce((sum, s) => sum + s.correctChars, 0);
  const totalIncorrectChars = sorted.reduce((sum, s) => sum + s.incorrectChars, 0);

  const laptopSessions = sorted.filter((s) => s.course === 'laptop');
  const mobileSessions = sorted.filter((s) => s.course === 'mobile');

  const laptopAvgWpm =
    laptopSessions.length > 0
      ? Math.round(laptopSessions.reduce((s, x) => s + x.wpm, 0) / laptopSessions.length)
      : 0;
  const mobileAvgWpm =
    mobileSessions.length > 0
      ? Math.round(mobileSessions.reduce((s, x) => s + x.wpm, 0) / mobileSessions.length)
      : 0;

  const allProgress = Object.values(progressMap);
  const laptopCompletedCount = allProgress.filter((p) => p.course === 'laptop' && p.completed).length;
  const mobileCompletedCount = allProgress.filter((p) => p.course === 'mobile' && p.completed).length;

  const keyEntries = Object.values(skillStats).filter(
    (k) => k.totalAttempts >= 5 && k.keyChar.length === 1
  );

  const ranked = [...keyEntries].sort(
    (a, b) =>
      b.correctAttempts / b.totalAttempts - a.correctAttempts / a.totalAttempts ||
      a.avgResponseMs - b.avgResponseMs
  );

  const strongestKeys = ranked.slice(0, 5);
  const weakestKeys = [...ranked].reverse().slice(0, 5);

  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const weeklyActivity: Array<{ dayLabel: string; isoDate: string; minutes: number; sessions: number }> =
    [];

  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(nowDate);
    d.setDate(nowDate.getDate() - offset);
    const isoDate = d.toISOString().slice(0, 10);
    const daySessions = sorted.filter((s) => s.completedAt.slice(0, 10) === isoDate);
    const mins = Math.round(daySessions.reduce((sum, s) => sum + s.durationMs, 0) / 60000);
    weeklyActivity.push({
      dayLabel: dayNames[d.getDay()],
      isoDate,
      minutes: mins,
      sessions: daySessions.length,
    });
  }

  return {
    totalSessions,
    totalDurationMinutes,
    latestWpm,
    latestAccuracy,
    averageWpm,
    averageAccuracy,
    bestWpm,
    bestAccuracy,
    totalCorrectChars,
    totalIncorrectChars,
    laptopCompletedCount,
    mobileCompletedCount,
    laptopAvgWpm,
    mobileAvgWpm,
    strongestKeys,
    weakestKeys,
    weeklyActivity,
  };
}

export function computeDailyMissions(
  sessions: PracticeSessionRecord[],
  profile: UserProfile,
  todayIso = new Date().toISOString().slice(0, 10)
): DailyMission[] {
  const todaySessions = sessions.filter((s) => s.completedAt.slice(0, 10) === todayIso);
  const todayMinutes = Math.round(
    todaySessions.reduce((sum, s) => sum + s.durationMs, 0) / 60000
  );
  const accurateToday = todaySessions.filter((s) => s.accuracy >= 94).length;

  return [
    {
      id: 'daily-lessons',
      title: 'Complete 2 practice runs',
      description: 'Finish any two lessons or adaptive drills today.',
      targetCount: 2,
      currentCount: Math.min(2, todaySessions.length),
      xpReward: 40,
      completed: todaySessions.length >= 2,
    },
    {
      id: 'daily-accuracy',
      title: 'Precision focus',
      description: 'Score 94%+ accuracy on a session today.',
      targetCount: 1,
      currentCount: Math.min(1, accurateToday),
      xpReward: 35,
      completed: accurateToday >= 1,
    },
    {
      id: 'daily-goal',
      title: `Practice ${profile.dailyGoalMinutes} minutes`,
      description: 'Meet your daily practice duration target.',
      targetCount: profile.dailyGoalMinutes,
      currentCount: Math.min(profile.dailyGoalMinutes, todayMinutes),
      xpReward: 50,
      completed: todayMinutes >= profile.dailyGoalMinutes,
    },
  ];
}

export function evaluateNewAchievements(params: {
  sessions: PracticeSessionRecord[];
  progressMap: Record<string, LessonProgressRecord>;
  profile: UserProfile;
  alreadyUnlocked: UnlockedAchievement[];
}): AchievementDefinition[] {
  const unlockedIds = new Set(params.alreadyUnlocked.map((a) => a.achievementId));
  const allProgress = Object.values(params.progressMap);
  const completedCount = allProgress.filter((p) => p.completed).length;
  const hasLaptop = allProgress.some((p) => p.course === 'laptop' && p.completed);
  const hasMobile = allProgress.some((p) => p.course === 'mobile' && p.completed);
  const hasRepair = params.sessions.some(
    (s) => s.lessonId.startsWith('adaptive-repair-') && s.accuracy >= 92
  );

  const newlyUnlocked: AchievementDefinition[] = [];

  for (const def of ACHIEVEMENTS) {
    if (unlockedIds.has(def.id)) continue;
    let earned = false;
    switch (def.id) {
      case 'first-lesson':
        earned = completedCount >= 1;
        break;
      case 'precision-95':
        earned = params.sessions.some((s) => s.accuracy >= 95);
        break;
      case 'flawless-run':
        earned = params.sessions.some((s) => s.accuracy === 100);
        break;
      case 'speed-40':
        earned = params.sessions.some((s) => s.wpm >= 40);
        break;
      case 'speed-70':
        earned = params.sessions.some((s) => s.wpm >= 70 && s.accuracy >= 94);
        break;
      case 'streak-3':
        earned = params.profile.currentStreak >= 3;
        break;
      case 'dual-track':
        earned = hasLaptop && hasMobile;
        break;
      case 'repair-master':
        earned = hasRepair;
        break;
    }
    if (earned) {
      newlyUnlocked.push(def);
    }
  }

  return newlyUnlocked;
}
