import { openDB, type IDBPDatabase } from 'idb';
import type {
  KeySkillStat,
  LessonProgressRecord,
  MiniGameRecord,
  PracticeSessionRecord,
  SyncQueueItem,
  UnlockedAchievement,
  UserProfile,
  UserSettings,
} from '../types/index.ts';

export interface LocalWorkspaceState {
  profile: UserProfile;
  settings: UserSettings;
  lessonProgress: Record<string, LessonProgressRecord>;
  sessions: PracticeSessionRecord[];
  skillStats: Record<string, KeySkillStat>;
  achievements: UnlockedAchievement[];
  miniGames: Record<'cascade' | 'rhythm', MiniGameRecord>;
  syncQueue: SyncQueueItem[];
}

const DB_NAME = 'typemaster-db';
const DB_VERSION = 1;
const STORE_NAME = 'workspace';
const STATE_KEY = 'primary';
const LS_FALLBACK_KEY = 'typemaster_workspace_v1';

export function createDefaultSettings(): UserSettings {
  const now = new Date().toISOString();
  return {
    theme: 'dark',
    reducedMotion: false,
    decorativeEffects: true,
    desktopSound: {
      masterEnabled: true,
      typingEnabled: true,
      soundStyle: 'mechanical',
      volume: 0.55,
      correctCueEnabled: true,
      errorCueEnabled: true,
      achievementCueEnabled: true,
      hapticsEnabled: false,
    },
    mobileSound: {
      masterEnabled: true,
      typingEnabled: true,
      soundStyle: 'soft',
      volume: 0.45,
      correctCueEnabled: false,
      errorCueEnabled: true,
      achievementCueEnabled: true,
      hapticsEnabled: true,
    },
    updatedAt: now,
  };
}

export function createDefaultProfile(id = 'guest-local'): UserProfile {
  const now = new Date().toISOString();
  return {
    id,
    displayName: 'Guest Typist',
    isGuest: true,
    onboardingCompleted: false,
    startingLevel: 'beginner',
    preferredTrack: 'both',
    dailyGoalMinutes: 15,
    totalXp: 0,
    level: 1,
    currentStreak: 0,
    longestStreak: 0,
    createdAt: now,
    updatedAt: now,
  };
}

export function createInitialWorkspaceState(): LocalWorkspaceState {
  const now = new Date().toISOString();
  return {
    profile: createDefaultProfile(),
    settings: createDefaultSettings(),
    lessonProgress: {},
    sessions: [],
    skillStats: {},
    achievements: [],
    miniGames: {
      cascade: {
        gameId: 'cascade',
        highScore: 0,
        bestWpm: 0,
        bestCombo: 0,
        playedCount: 0,
        updatedAt: now,
      },
      rhythm: {
        gameId: 'rhythm',
        highScore: 0,
        bestWpm: 0,
        bestCombo: 0,
        playedCount: 0,
        updatedAt: now,
      },
    },
    syncQueue: [],
  };
}

let dbPromise: Promise<IDBPDatabase> | null = null;

function getDb(): Promise<IDBPDatabase> | null {
  if (typeof indexedDB === 'undefined') return null;
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      },
    });
  }
  return dbPromise;
}

export async function loadWorkspaceState(): Promise<LocalWorkspaceState> {
  try {
    const db = getDb();
    if (db) {
      const instance = await db;
      const saved = (await instance.get(STORE_NAME, STATE_KEY)) as LocalWorkspaceState | undefined;
      if (saved && saved.profile && saved.settings) {
        return {
          ...createInitialWorkspaceState(),
          ...saved,
        };
      }
    }
  } catch {
    // Fallback to localStorage below
  }

  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(LS_FALLBACK_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as LocalWorkspaceState;
        return {
          ...createInitialWorkspaceState(),
          ...parsed,
        };
      }
    }
  } catch {
    // Corrupted fallback ignored
  }

  return createInitialWorkspaceState();
}

export async function saveWorkspaceState(state: LocalWorkspaceState): Promise<void> {
  try {
    const db = getDb();
    if (db) {
      const instance = await db;
      await instance.put(STORE_NAME, state, STATE_KEY);
    }
  } catch {
    // Fallback below
  }

  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(LS_FALLBACK_KEY, JSON.stringify(state));
    }
  } catch {
    // Storage quota full
  }
}

export async function clearLocalWorkspace(): Promise<LocalWorkspaceState> {
  const fresh = createInitialWorkspaceState();
  await saveWorkspaceState(fresh);
  return fresh;
}
