export type CourseTrack = 'laptop' | 'mobile';
export type SkillLevel = 'beginner' | 'intermediate' | 'advanced';
export type ThemePreference = 'dark' | 'light';
export type SoundStyle = 'mechanical' | 'soft' | 'classic';
export type FingerId =
  | 'left-pinky'
  | 'left-ring'
  | 'left-middle'
  | 'left-index'
  | 'right-index'
  | 'right-middle'
  | 'right-ring'
  | 'right-pinky'
  | 'thumb';

export type CoachMood = 'idle' | 'happy' | 'encouraging' | 'correcting' | 'celebrating' | 'thinking';

export type AppRoute =
  | 'landing'
  | 'onboarding'
  | 'auth'
  | 'dashboard'
  | 'courses'
  | 'lesson'
  | 'statistics'
  | 'achievements'
  | 'games'
  | 'settings'
  | 'account';

export interface LessonStep {
  title: string;
  body: string;
  highlightKeys?: string[];
  demoAction?: 'home-row' | 'reach' | 'shift' | 'thumb-alternate' | 'swipe-flow' | 'posture';
}

export interface LessonDefinition {
  id: string;
  order: number;
  course: CourseTrack;
  title: string;
  description: string;
  difficulty: SkillLevel;
  learningObjective: string;
  targetKeys: string[];
  steps: LessonStep[];
  practiceText: string;
  timeLimitSeconds?: number;
  requiredAccuracy: number;
  targetWpm: number;
  xpReward: number;
  unlockRequirement?: string;
  isAdaptiveRepair?: boolean;
}

export interface KeystrokeEvent {
  charExpected: string;
  charTyped: string;
  correct: boolean;
  timestampMs: number;
  responseMs: number;
  previousChar?: string;
}

export interface TypingMetrics {
  wpm: number;
  rawWpm: number;
  accuracy: number;
  correctChars: number;
  incorrectChars: number;
  totalKeystrokes: number;
  correctKeystrokes: number;
  elapsedMs: number;
  progressPercent: number;
  errorKeys: Record<string, number>;
  errorBigrams: Record<string, number>;
}

export interface LessonProgressRecord {
  lessonId: string;
  course: CourseTrack;
  bestWpm: number;
  bestRawWpm: number;
  bestAccuracy: number;
  stars: 0 | 1 | 2 | 3;
  attempts: number;
  completed: boolean;
  xpAwarded: boolean;
  completedAt?: string;
  updatedAt: string;
}

export interface PracticeSessionRecord {
  clientSessionId: string;
  lessonId: string;
  lessonTitle: string;
  course: CourseTrack;
  wpm: number;
  rawWpm: number;
  accuracy: number;
  correctChars: number;
  incorrectChars: number;
  durationMs: number;
  xpEarned: number;
  errorKeys: Record<string, number>;
  completedAt: string;
  synced: boolean;
}

export interface KeySkillStat {
  keyChar: string;
  totalAttempts: number;
  correctAttempts: number;
  avgResponseMs: number;
  confidenceScore: number;
  mastered: boolean;
  updatedAt: string;
}

export interface DeviceSoundProfile {
  masterEnabled: boolean;
  typingEnabled: boolean;
  soundStyle: SoundStyle;
  volume: number; // 0 to 1
  correctCueEnabled: boolean;
  errorCueEnabled: boolean;
  achievementCueEnabled: boolean;
  hapticsEnabled: boolean;
}

export interface UserSettings {
  theme: ThemePreference;
  reducedMotion: boolean;
  decorativeEffects: boolean;
  desktopSound: DeviceSoundProfile;
  mobileSound: DeviceSoundProfile;
  updatedAt: string;
}

export interface UserProfile {
  id: string;
  displayName: string;
  email?: string;
  isGuest: boolean;
  onboardingCompleted: boolean;
  startingLevel: SkillLevel;
  preferredTrack: CourseTrack | 'both';
  dailyGoalMinutes: number;
  totalXp: number;
  level: number;
  currentStreak: number;
  longestStreak: number;
  lastPracticeDate?: string;
  placementWpm?: number;
  placementAccuracy?: number;
  createdAt: string;
  updatedAt: string;
}

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  category: 'milestone' | 'accuracy' | 'speed' | 'streak' | 'adaptive';
  xpReward: number;
  iconName: 'award' | 'target' | 'zap' | 'flame' | 'wrench' | 'smartphone' | 'keyboard' | 'trophy';
}

export interface UnlockedAchievement {
  achievementId: string;
  unlockedAt: string;
}

export interface DailyMission {
  id: string;
  title: string;
  description: string;
  targetCount: number;
  currentCount: number;
  xpReward: number;
  completed: boolean;
}

export interface AdaptiveRecommendation {
  recommendedLessonId: string;
  reason: string;
  weakKeys: string[];
  weakBigrams: string[];
  customDrill?: LessonDefinition;
  coachMessage: string;
  coachMood: CoachMood;
}

export interface SyncQueueItem {
  id: string;
  type: 'session' | 'settings' | 'profile' | 'achievement';
  payload: unknown;
  createdAt: string;
  attempts: number;
  lastError?: string;
}

export interface MiniGameRecord {
  gameId: 'cascade' | 'rhythm';
  highScore: number;
  bestWpm: number;
  bestCombo: number;
  playedCount: number;
  updatedAt: string;
}
