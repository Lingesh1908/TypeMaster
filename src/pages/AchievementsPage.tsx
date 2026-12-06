import React from 'react';
import { Award, CheckCircle2, Flame, Keyboard, Lock, Smartphone, Target, Trophy, Wrench, Zap } from 'lucide-react';
import { ACHIEVEMENTS, computeDailyMissions } from '../lib/statsService.ts';
import { getLevelFromXp } from '../lib/typingEngine.ts';
import type {
  PracticeSessionRecord,
  UnlockedAchievement,
  UserProfile,
} from '../types/index.ts';

interface AchievementsPageProps {
  profile: UserProfile;
  sessions: PracticeSessionRecord[];
  unlockedAchievements: UnlockedAchievement[];
}

const ICONS = {
  award: Award,
  target: Target,
  zap: Zap,
  flame: Flame,
  wrench: Wrench,
  smartphone: Smartphone,
  keyboard: Keyboard,
  trophy: Trophy,
};

export const AchievementsPage: React.FC<AchievementsPageProps> = ({
  profile,
  sessions,
  unlockedAchievements,
}) => {
  const unlockedMap = new Map(
    unlockedAchievements.map((u) => [u.achievementId, u.unlockedAt])
  );
  const levelInfo = getLevelFromXp(profile.totalXp);
  const missions = computeDailyMissions(sessions, profile);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-slate-900 dark:text-white">
            Achievements & Streaks
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-0.5">
            {unlockedAchievements.length} of {ACHIEVEMENTS.length} badges earned · Level{' '}
            {levelInfo.level} ({profile.totalXp.toLocaleString()} XP)
          </p>
        </div>
      </div>

      {/* Daily Missions & Weekly Goal */}
      <div className="grid md:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#12172A] p-5 space-y-3">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Today&apos;s Missions
          </h2>
          {missions.map((m) => (
            <div
              key={m.id}
              className="flex items-center justify-between gap-3 py-2 border-b last:border-b-0 border-slate-100 dark:border-slate-800"
            >
              <div>
                <div className="text-sm font-medium">{m.title}</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">{m.description}</div>
              </div>
              <div className="text-right font-mono text-xs tabular-nums">
                {m.completed ? (
                  <span className="inline-flex items-center gap-1 text-emerald-500 font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Done
                  </span>
                ) : (
                  <span>
                    {m.currentCount}/{m.targetCount}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#12172A] p-5 flex flex-col justify-between space-y-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Streak & Consistency
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              TypeMaster rewards daily precision practice, not just raw bursts.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4">
              <div className="text-xs text-slate-500">Current Streak</div>
              <div className="text-2xl font-bold font-mono tabular-nums text-amber-500 mt-1">
                {profile.currentStreak} days
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4">
              <div className="text-xs text-slate-500">Longest Streak</div>
              <div className="text-2xl font-bold font-mono tabular-nums text-indigo-500 mt-1">
                {profile.longestStreak} days
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Badges Gallery */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {ACHIEVEMENTS.map((ach) => {
          const unlockedAt = unlockedMap.get(ach.id);
          const Icon = ICONS[ach.iconName];

          return (
            <div
              key={ach.id}
              className={`rounded-2xl border p-5 space-y-3 transition-colors ${
                unlockedAt
                  ? 'border-indigo-500/50 bg-white dark:bg-[#12172A]'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-100/60 dark:bg-[#0E1221] opacity-70'
              }`}
            >
              <div className="flex items-center justify-between">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                    unlockedAt
                      ? 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400'
                      : 'bg-slate-200 dark:bg-slate-800 text-slate-400'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                {unlockedAt ? (
                  <span className="text-xs font-mono text-emerald-600 dark:text-emerald-400 font-semibold">
                    +{ach.xpReward} XP
                  </span>
                ) : (
                  <Lock className="w-4 h-4 text-slate-400" />
                )}
              </div>

              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  {ach.title}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                  {ach.description}
                </p>
              </div>

              <div className="text-[11px] font-mono text-slate-500">
                {unlockedAt ? `Unlocked ${unlockedAt.slice(0, 10)}` : 'Locked'}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
