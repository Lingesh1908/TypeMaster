import React from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Flame,
  Keyboard,
  Smartphone,
  Target,
  Wrench,
} from 'lucide-react';
import { ALL_LESSONS, getLessonById, LAPTOP_LESSONS, MOBILE_LESSONS } from '../data/curriculum.ts';
import { adaptiveAdvisor } from '../lib/adaptiveEngine.ts';
import { computeAggregatedStats, computeDailyMissions } from '../lib/statsService.ts';
import { getLevelFromXp } from '../lib/typingEngine.ts';
import { SessionTrendChart } from '../components/AnalyticsCharts.tsx';
import { RobotCoach } from '../components/RobotCoach.tsx';
import type {
  AppRoute,
  CourseTrack,
  KeySkillStat,
  LessonDefinition,
  LessonProgressRecord,
  PracticeSessionRecord,
  UnlockedAchievement,
  UserProfile,
} from '../types/index.ts';

interface DashboardPageProps {
  profile: UserProfile;
  lessonProgress: Record<string, LessonProgressRecord>;
  sessions: PracticeSessionRecord[];
  skillStats: Record<string, KeySkillStat>;
  achievements: UnlockedAchievement[];
  activeCourse: CourseTrack;
  reducedMotion?: boolean;
  onStartLesson: (lesson: LessonDefinition) => void;
  onSelectTrack: (track: CourseTrack) => void;
  onNavigate: (route: AppRoute) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  profile,
  lessonProgress,
  sessions,
  skillStats,
  achievements,
  activeCourse,
  reducedMotion = false,
  onStartLesson,
  onSelectTrack,
  onNavigate,
}) => {
  const levelInfo = getLevelFromXp(profile.totalXp);
  const stats = computeAggregatedStats(sessions, lessonProgress, skillStats);
  const missions = computeDailyMissions(sessions, profile);
  const recommendation = adaptiveAdvisor.recommendNext({
    course: activeCourse,
    lessons: ALL_LESSONS,
    progressMap: lessonProgress,
    skillStats,
    recentSessions: sessions,
  });

  const recommendedLesson =
    getLessonById(recommendation.recommendedLessonId) ?? LAPTOP_LESSONS[0];

  const laptopCompleted = Object.values(lessonProgress).filter(
    (p) => p.course === 'laptop' && p.completed
  ).length;
  const mobileCompleted = Object.values(lessonProgress).filter(
    (p) => p.course === 'mobile' && p.completed
  ).length;

  return (
    <div className="space-y-6">
      {/* Hero Banner / Primary Continue Learning Anchor */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#12172A] p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
              Level {levelInfo.level} · {profile.totalXp.toLocaleString()} XP ·{' '}
              {profile.isGuest ? 'Guest Local Profile' : 'Synced Cloud Profile'}
            </div>
            <h1 className="text-2xl sm:text-3xl font-display font-bold text-slate-900 dark:text-white">
              Welcome back, {profile.displayName}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {recommendation.reason}
            </p>
            <div className="pt-1 max-w-md">
              <div className="flex justify-between text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 mb-1">
                <span>Level {levelInfo.level} progress</span>
                <span>
                  {levelInfo.currentLevelXp} / {levelInfo.nextLevelXp} XP
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-indigo-500 transition-all"
                  style={{ width: `${levelInfo.progressPercent}%` }}
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onStartLesson(recommendedLesson)}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-500 transition-colors whitespace-nowrap"
            >
              Continue: {recommendedLesson.title.replace(/^\d+\.\s*/, '')}
              <ArrowRight className="w-4 h-4" />
            </button>
            {recommendation.customDrill && (
              <button
                type="button"
                onClick={() => onStartLesson(recommendation.customDrill!)}
                className="inline-flex items-center gap-2 px-4 py-3 rounded-xl border border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300 text-sm font-medium hover:bg-amber-500/20 transition-colors whitespace-nowrap"
              >
                <Wrench className="w-4 h-4" />
                Run Repair Drill
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Top 4 Real Metrics */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#12172A] p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Latest WPM</span>
            <Target className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {stats.latestWpm !== null ? `${stats.latestWpm} WPM` : '—'}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {stats.bestWpm > 0 ? `Personal best: ${stats.bestWpm} WPM` : 'Complete 1st session'}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#12172A] p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Latest Accuracy</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {stats.latestAccuracy !== null ? `${stats.latestAccuracy.toFixed(1)}%` : '—'}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {stats.averageAccuracy > 0 ? `Avg: ${stats.averageAccuracy}%` : 'No sessions recorded'}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#12172A] p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Practice Streak</span>
            <Flame className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {profile.currentStreak} {profile.currentStreak === 1 ? 'day' : 'days'}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Longest: {profile.longestStreak} days
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#12172A] p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Achievements</span>
            <Award className="w-4 h-4 text-violet-500" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {achievements.length} / 8
          </div>
          <button
            type="button"
            onClick={() => onNavigate('achievements')}
            className="mt-1 text-xs text-indigo-600 dark:text-indigo-400 hover:underline"
          >
            View badges →
          </button>
        </div>
      </section>

      {/* Robot Coach + Quick Access Tracks */}
      <section className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-4">
          <RobotCoach
            mood={recommendation.coachMood}
            message={recommendation.coachMessage}
            reducedMotion={reducedMotion}
          />
          <SessionTrendChart
            sessions={sessions}
            metric="wpm"
            title="Skill Improvement (Net WPM)"
          />
        </div>

        <div className="lg:col-span-5 space-y-4">
          {/* Daily Missions */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#12172A] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Daily Missions
              </h2>
              <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                {missions.filter((m) => m.completed).length}/{missions.length} done
              </span>
            </div>
            <div className="space-y-2.5">
              {missions.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between gap-3 py-2 border-b last:border-b-0 border-slate-100 dark:border-slate-800/80"
                >
                  <div className="min-w-0">
                    <div
                      className={`text-sm font-medium ${
                        m.completed
                          ? 'line-through text-slate-400'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {m.title}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">{m.description}</div>
                  </div>
                  <div className="text-right shrink-0 font-mono text-xs tabular-nums">
                    <div className={m.completed ? 'text-emerald-500 font-semibold' : 'text-slate-500'}>
                      {m.currentCount}/{m.targetCount}
                    </div>
                    <div className="text-indigo-500">+{m.xpReward} XP</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Quick Course Launchers */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                onSelectTrack('laptop');
                onNavigate('courses');
              }}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#12172A] p-4 text-left hover:border-indigo-500 transition-colors"
            >
              <Keyboard className="w-5 h-5 text-indigo-500" />
              <div className="mt-2 text-sm font-semibold text-slate-900 dark:text-white">
                Laptop Path
              </div>
              <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 mt-0.5">
                {laptopCompleted} / {LAPTOP_LESSONS.length} done
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                onSelectTrack('mobile');
                onNavigate('courses');
              }}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#12172A] p-4 text-left hover:border-cyan-500 transition-colors"
            >
              <Smartphone className="w-5 h-5 text-cyan-500" />
              <div className="mt-2 text-sm font-semibold text-slate-900 dark:text-white">
                Mobile Path
              </div>
              <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 mt-0.5">
                {mobileCompleted} / {MOBILE_LESSONS.length} done
              </div>
            </button>
          </div>
        </div>
      </section>

      {/* Recent Sessions */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#12172A] p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Recent Sessions</h2>
          <button
            type="button"
            onClick={() => onNavigate('statistics')}
            className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
          >
            Full Analytics →
          </button>
        </div>

        {sessions.length === 0 ? (
          <div className="py-8 text-center space-y-2">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              No completed practice sessions yet. Your real WPM and accuracy history will appear
              here after your first run.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                  <th className="py-2 pr-4 font-medium">Lesson</th>
                  <th className="py-2 px-3 font-medium">Course</th>
                  <th className="py-2 px-3 font-medium text-right">WPM</th>
                  <th className="py-2 px-3 font-medium text-right">Accuracy</th>
                  <th className="py-2 pl-3 font-medium text-right">XP</th>
                </tr>
              </thead>
              <tbody>
                {sessions.slice(0, 5).map((s) => (
                  <tr
                    key={s.clientSessionId}
                    className="border-b last:border-b-0 border-slate-100 dark:border-slate-800/60"
                  >
                    <td className="py-2.5 pr-4 font-medium text-slate-900 dark:text-slate-100">
                      {s.lessonTitle}
                    </td>
                    <td className="py-2.5 px-3 text-xs capitalize text-slate-500 dark:text-slate-400">
                      {s.course}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      {s.wpm}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                      {s.accuracy.toFixed(1)}%
                    </td>
                    <td className="py-2.5 pl-3 text-right font-mono tabular-nums text-indigo-600 dark:text-indigo-400">
                      +{s.xpEarned}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
