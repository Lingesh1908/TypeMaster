import React from 'react';
import { BarChart3, Clock, Keyboard, Smartphone, Target } from 'lucide-react';
import { LAPTOP_LESSONS, MOBILE_LESSONS } from '../data/curriculum.ts';
import { computeAggregatedStats } from '../lib/statsService.ts';
import { SessionTrendChart, WeeklyActivityChart } from '../components/AnalyticsCharts.tsx';
import type {
  AppRoute,
  KeySkillStat,
  LessonProgressRecord,
  PracticeSessionRecord,
} from '../types/index.ts';

interface StatisticsPageProps {
  sessions: PracticeSessionRecord[];
  lessonProgress: Record<string, LessonProgressRecord>;
  skillStats: Record<string, KeySkillStat>;
  onNavigate: (route: AppRoute) => void;
}

export const StatisticsPage: React.FC<StatisticsPageProps> = ({
  sessions,
  lessonProgress,
  skillStats,
  onNavigate,
}) => {
  const stats = computeAggregatedStats(sessions, lessonProgress, skillStats);

  if (sessions.length === 0) {
    return (
      <div className="max-w-2xl mx-auto py-12 text-center rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#12172A] p-8 space-y-4">
        <BarChart3 className="w-10 h-10 text-indigo-500 mx-auto" />
        <h1 className="text-2xl font-display font-bold text-slate-900 dark:text-white">
          No Statistics Recorded Yet
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto">
          TypeMaster never manufactures fake history. Complete your first lesson or drill to track
          net WPM, accuracy trends, and per-key speed.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('courses')}
          className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-500"
        >
          Start First Lesson
        </button>
      </div>
    );
  }

  const totalKeystrokes = stats.totalCorrectChars + stats.totalIncorrectChars;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-display font-bold text-slate-900 dark:text-white">
          Performance & Skill Analytics
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 mt-0.5">
          Real measurements across {stats.totalSessions} completed typing sessions.
        </p>
      </div>

      {/* Key Summary Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#12172A] p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Personal Best WPM</div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-indigo-600 dark:text-indigo-400">
            {stats.bestWpm} WPM
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Average: {stats.averageWpm} WPM
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#12172A] p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Average Accuracy</div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
            {stats.averageAccuracy.toFixed(1)}%
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Best: {stats.bestAccuracy.toFixed(1)}%
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#12172A] p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Correct vs Missed</span>
            <Target className="w-3.5 h-3.5" />
          </div>
          <div className="mt-1.5 text-xl font-bold font-mono tabular-nums">
            <span className="text-emerald-600 dark:text-emerald-400">
              {stats.totalCorrectChars.toLocaleString()}
            </span>
            <span className="text-slate-400 mx-1">/</span>
            <span className="text-rose-600 dark:text-rose-400">
              {stats.totalIncorrectChars.toLocaleString()}
            </span>
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {totalKeystrokes.toLocaleString()} total characters
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#12172A] p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Practice Time</span>
            <Clock className="w-3.5 h-3.5" />
          </div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums">
            {stats.totalDurationMinutes} min
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {stats.totalSessions} total runs
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid lg:grid-cols-2 gap-6">
        <SessionTrendChart sessions={sessions} metric="wpm" title="WPM History" />
        <SessionTrendChart sessions={sessions} metric="accuracy" title="Accuracy History" />
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5">
          <WeeklyActivityChart data={stats.weeklyActivity} />
        </div>

        {/* Course Breakdown & Key Strengths */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#12172A] p-5 space-y-5">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Course Progress & Key Precision
          </h2>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-1">
              <div className="flex items-center gap-2 text-xs font-medium text-indigo-600 dark:text-indigo-400">
                <Keyboard className="w-4 h-4" />
                Laptop Touch Typing
              </div>
              <div className="text-lg font-bold font-mono tabular-nums">
                {stats.laptopCompletedCount} / {LAPTOP_LESSONS.length} lessons
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Avg speed: {stats.laptopAvgWpm > 0 ? `${stats.laptopAvgWpm} WPM` : 'No runs yet'}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-1">
              <div className="flex items-center gap-2 text-xs font-medium text-cyan-600 dark:text-cyan-400">
                <Smartphone className="w-4 h-4" />
                Mobile Thumb Mastery
              </div>
              <div className="text-lg font-bold font-mono tabular-nums">
                {stats.mobileCompletedCount} / {MOBILE_LESSONS.length} lessons
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Avg speed: {stats.mobileAvgWpm > 0 ? `${stats.mobileAvgWpm} WPM` : 'No runs yet'}
              </div>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div>
              <div className="text-xs font-medium text-emerald-600 dark:text-emerald-400 mb-2">
                Strongest Keys
              </div>
              {stats.strongestKeys.length === 0 ? (
                <p className="text-xs text-slate-500">Practice more keys to rank strengths.</p>
              ) : (
                <div className="space-y-1.5">
                  {stats.strongestKeys.map((k) => (
                    <div
                      key={k.keyChar}
                      className="flex items-center justify-between text-xs font-mono tabular-nums"
                    >
                      <span className="uppercase font-semibold">{k.keyChar}</span>
                      <span className="text-slate-500 dark:text-slate-400">
                        {Math.round((k.correctAttempts / k.totalAttempts) * 100)}% ·{' '}
                        {k.avgResponseMs}ms
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <div className="text-xs font-medium text-amber-600 dark:text-amber-400 mb-2">
                Keys Needing Practice
              </div>
              {stats.weakestKeys.length === 0 ? (
                <p className="text-xs text-slate-500">No weak keys detected yet.</p>
              ) : (
                <div className="space-y-1.5">
                  {stats.weakestKeys.map((k) => (
                    <div
                      key={k.keyChar}
                      className="flex items-center justify-between text-xs font-mono tabular-nums"
                    >
                      <span className="uppercase font-semibold">{k.keyChar}</span>
                      <span className="text-slate-500 dark:text-slate-400">
                        {Math.round((k.correctAttempts / k.totalAttempts) * 100)}% ·{' '}
                        {k.avgResponseMs}ms
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Full Session History */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#12172A] p-5">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white mb-4">
          Completed Session History
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                <th className="py-2 pr-4 font-medium">Lesson</th>
                <th className="py-2 px-3 font-medium">Track</th>
                <th className="py-2 px-3 font-medium text-right">Net WPM</th>
                <th className="py-2 px-3 font-medium text-right">Raw WPM</th>
                <th className="py-2 px-3 font-medium text-right">Accuracy</th>
                <th className="py-2 pl-3 font-medium text-right">Date</th>
              </tr>
            </thead>
            <tbody>
              {sessions.slice(0, 20).map((s) => (
                <tr
                  key={s.clientSessionId}
                  className="border-b last:border-b-0 border-slate-100 dark:border-slate-800/60"
                >
                  <td className="py-2.5 pr-4 font-medium">{s.lessonTitle}</td>
                  <td className="py-2.5 px-3 text-xs capitalize text-slate-500">{s.course}</td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums">{s.wpm}</td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-500">
                    {s.rawWpm}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                    {s.accuracy.toFixed(1)}%
                  </td>
                  <td className="py-2.5 pl-3 text-right text-xs font-mono tabular-nums text-slate-500">
                    {s.completedAt.slice(0, 10)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
