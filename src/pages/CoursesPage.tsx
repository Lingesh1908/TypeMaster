import React from 'react';
import { CheckCircle2, Keyboard, Lock, Play, Smartphone, Star, Wrench } from 'lucide-react';
import { ALL_LESSONS, LAPTOP_LESSONS, MOBILE_LESSONS } from '../data/curriculum.ts';
import { adaptiveAdvisor } from '../lib/adaptiveEngine.ts';
import { isLessonUnlocked } from '../lib/typingEngine.ts';
import type {
  CourseTrack,
  KeySkillStat,
  LessonDefinition,
  LessonProgressRecord,
  PracticeSessionRecord,
  SkillLevel,
} from '../types/index.ts';

interface CoursesPageProps {
  activeCourse: CourseTrack;
  startingLevel: SkillLevel;
  lessonProgress: Record<string, LessonProgressRecord>;
  skillStats: Record<string, KeySkillStat>;
  recentSessions: PracticeSessionRecord[];
  onSelectCourse: (course: CourseTrack) => void;
  onStartLesson: (lesson: LessonDefinition) => void;
}

export const CoursesPage: React.FC<CoursesPageProps> = ({
  activeCourse,
  startingLevel,
  lessonProgress,
  skillStats,
  recentSessions,
  onSelectCourse,
  onStartLesson,
}) => {
  const lessons = activeCourse === 'laptop' ? LAPTOP_LESSONS : MOBILE_LESSONS;
  const completedCount = lessons.filter((l) => lessonProgress[l.id]?.completed).length;

  const recommendation = adaptiveAdvisor.recommendNext({
    course: activeCourse,
    lessons: ALL_LESSONS,
    progressMap: lessonProgress,
    skillStats,
    recentSessions,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-slate-900 dark:text-white">
            Curriculum & Lesson Map
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-0.5">
            {completedCount} of {lessons.length} lessons completed in{' '}
            {activeCourse === 'laptop' ? 'Laptop & Desktop Touch Typing' : 'Android & Mobile Thumb Mastery'}
          </p>
        </div>

        {/* Course Selector Segmented Control */}
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-200/80 dark:bg-[#12172A] border border-slate-300/60 dark:border-slate-800 self-start">
          <button
            type="button"
            onClick={() => onSelectCourse('laptop')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              activeCourse === 'laptop'
                ? 'bg-white dark:bg-indigo-600 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <Keyboard className="w-4 h-4" />
            Laptop ({LAPTOP_LESSONS.length})
          </button>
          <button
            type="button"
            onClick={() => onSelectCourse('mobile')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              activeCourse === 'mobile'
                ? 'bg-white dark:bg-cyan-600 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <Smartphone className="w-4 h-4" />
            Mobile ({MOBILE_LESSONS.length})
          </button>
        </div>
      </div>

      {/* Adaptive Mistake Repair Card if applicable */}
      {recommendation.customDrill && (
        <div className="rounded-2xl border border-amber-500/35 bg-amber-500/10 p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-700 dark:text-amber-300">
              <Wrench className="w-4 h-4" />
              Adaptive Coach Recommendation
            </div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              {recommendation.customDrill.title}
            </h2>
            <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300">
              {recommendation.customDrill.description}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onStartLesson(recommendation.customDrill!)}
            className="px-4 py-2.5 rounded-xl bg-amber-600 text-white text-xs sm:text-sm font-semibold hover:bg-amber-500 transition-colors whitespace-nowrap shrink-0"
          >
            Start Repair Drill
          </button>
        </div>
      )}

      {/* Progressive Lesson Grid */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {lessons.map((lesson) => {
          const prog = lessonProgress[lesson.id];
          const unlocked = isLessonUnlocked(lesson, lessonProgress, startingLevel);
          const isCompleted = Boolean(prog?.completed);

          return (
            <div
              key={lesson.id}
              className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 transition-colors ${
                unlocked
                  ? 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#12172A]'
                  : 'border-slate-200/60 dark:border-slate-800/50 bg-slate-100/60 dark:bg-[#0E1221] opacity-75'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="capitalize">
                    {lesson.difficulty} · Target {lesson.targetWpm} WPM · +{lesson.xpReward} XP
                  </span>
                  {isCompleted ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  ) : !unlocked ? (
                    <Lock className="w-4 h-4 text-slate-400 shrink-0" />
                  ) : null}
                </div>

                <h3 className="text-base font-display font-bold text-slate-900 dark:text-white">
                  {lesson.title}
                </h3>

                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {lesson.description}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-0.5" aria-label={`${prog?.stars ?? 0} of 3 stars`}>
                    {[1, 2, 3].map((starIdx) => (
                      <Star
                        key={starIdx}
                        className={`w-3.5 h-3.5 ${
                          (prog?.stars ?? 0) >= starIdx
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-slate-300 dark:text-slate-700'
                        }`}
                      />
                    ))}
                  </div>
                  {prog && prog.bestWpm > 0 && (
                    <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      {prog.bestWpm} WPM · {prog.bestAccuracy}%
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  disabled={!unlocked}
                  onClick={() => onStartLesson(lesson)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                    unlocked
                      ? 'bg-indigo-600 text-white hover:bg-indigo-500'
                      : 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  <Play className="w-3.5 h-3.5" />
                  {isCompleted ? 'Practice' : unlocked ? 'Start' : 'Locked'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
