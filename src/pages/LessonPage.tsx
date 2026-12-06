import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, RotateCcw, Star, Wrench } from 'lucide-react';
import { ALL_LESSONS } from '../data/curriculum.ts';
import { buildAdaptiveRepairDrill } from '../lib/adaptiveEngine.ts';
import { calculateLessonStars } from '../lib/typingEngine.ts';
import { DesktopVirtualKeyboard } from '../components/DesktopVirtualKeyboard.tsx';
import { MobileThumbGuide } from '../components/MobileThumbGuide.tsx';
import { RobotCoach } from '../components/RobotCoach.tsx';
import { TypingRunner, type TypingCompletionPayload } from '../components/TypingRunner.tsx';
import type { DeviceSoundProfile, LessonDefinition } from '../types/index.ts';

interface LessonPageProps {
  lesson: LessonDefinition;
  soundProfile: DeviceSoundProfile;
  reducedMotion?: boolean;
  onToggleMute: () => void;
  onRecordResult: (
    lesson: LessonDefinition,
    payload: TypingCompletionPayload
  ) => { xpEarned: number; isPersonalBest: boolean };
  onStartLesson: (lesson: LessonDefinition) => void;
  onExit: () => void;
}

export const LessonPage: React.FC<LessonPageProps> = ({
  lesson,
  soundProfile,
  reducedMotion = false,
  onToggleMute,
  onRecordResult,
  onStartLesson,
  onExit,
}) => {
  const [phase, setPhase] = useState<'intro' | 'practice' | 'summary'>('intro');
  const [stepIdx, setStepIdx] = useState(0);
  const [completion, setCompletion] = useState<TypingCompletionPayload | null>(null);
  const [awardSummary, setAwardSummary] = useState<{
    xpEarned: number;
    isPersonalBest: boolean;
  } | null>(null);

  const handleComplete = (payload: TypingCompletionPayload) => {
    const awarded = onRecordResult(lesson, payload);
    setCompletion(payload);
    setAwardSummary(awarded);
    setPhase('summary');
  };

  const courseLessons = ALL_LESSONS.filter((l) => l.course === lesson.course).sort(
    (a, b) => a.order - b.order
  );
  const nextLesson = courseLessons.find((l) => l.order === lesson.order + 1);

  if (phase === 'intro') {
    const activeStep = lesson.steps[stepIdx] ?? lesson.steps[0];
    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Curriculum
          </button>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Required accuracy: {lesson.requiredAccuracy}% · Target: {lesson.targetWpm} WPM
          </span>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#12172A] p-6 sm:p-8 space-y-6">
          <div>
            <div className="text-xs font-medium text-indigo-600 dark:text-indigo-400 capitalize">
              {lesson.course} Course · {lesson.difficulty}
            </div>
            <h1 className="text-2xl font-display font-bold text-slate-900 dark:text-white mt-1">
              {lesson.title}
            </h1>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              {lesson.learningObjective}
            </p>
          </div>

          {activeStep && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B0E1A] p-5 space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>
                  Instruction Step {stepIdx + 1} of {lesson.steps.length}
                </span>
                {lesson.steps.length > 1 && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={stepIdx === 0}
                      onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
                      className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40"
                    >
                      Prev
                    </button>
                    <button
                      type="button"
                      disabled={stepIdx >= lesson.steps.length - 1}
                      onClick={() => setStepIdx((i) => Math.min(lesson.steps.length - 1, i + 1))}
                      className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                )}
              </div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                {activeStep.title}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {activeStep.body}
              </p>
            </div>
          )}

          {lesson.course === 'laptop' ? (
            <DesktopVirtualKeyboard
              highlightKeys={activeStep?.highlightKeys ?? lesson.targetKeys}
            />
          ) : (
            <MobileThumbGuide
              targetChar={activeStep?.highlightKeys?.[0] ?? lesson.targetKeys[0]}
              lessonTitle={lesson.title}
            />
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <RobotCoach
              mood="idle"
              message="Review the highlighted target keys above, then begin when your hands are ready."
              compact
              reducedMotion={reducedMotion}
            />
            <button
              type="button"
              onClick={() => setPhase('practice')}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-500 transition-colors whitespace-nowrap"
            >
              Start Exercise
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'practice') {
    return (
      <div className="max-w-4xl mx-auto space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-xs text-indigo-600 dark:text-indigo-400 capitalize">
              {lesson.course} Course
            </div>
            <h1 className="text-xl font-display font-bold text-slate-900 dark:text-white">
              {lesson.title}
            </h1>
          </div>
        </div>

        <TypingRunner
          lesson={lesson}
          soundProfile={soundProfile}
          onToggleMute={onToggleMute}
          onComplete={handleComplete}
          onExit={onExit}
          reducedMotion={reducedMotion}
        />
      </div>
    );
  }

  // Summary Phase
  if (!completion) return null;
  const stars = calculateLessonStars(
    completion.metrics.wpm,
    completion.metrics.accuracy,
    completion.passed,
    lesson
  );

  const errorEntries = Object.entries(completion.metrics.errorKeys).sort((a, b) => b[1] - a[1]);
  const weakKeyList = errorEntries.slice(0, 3).map(([k]) => k);

  return (
    <div className="max-w-2xl mx-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#12172A] p-6 sm:p-8 space-y-6">
      <div className="text-center space-y-2">
        <div className="inline-flex items-center justify-center gap-1.5 mb-2">
          {[1, 2, 3].map((s) => (
            <Star
              key={s}
              className={`w-7 h-7 ${
                stars >= s
                  ? 'fill-amber-400 text-amber-400'
                  : 'text-slate-300 dark:text-slate-700'
              }`}
            />
          ))}
        </div>

        <h1 className="text-2xl font-display font-bold text-slate-900 dark:text-white">
          {completion.timedOut
            ? 'Time Expired'
            : completion.passed
            ? 'Lesson Completed!'
            : 'Keep Practicing'}
        </h1>

        <p className="text-sm text-slate-600 dark:text-slate-300">
          {completion.passed
            ? awardSummary?.isPersonalBest
              ? 'New personal best WPM on this lesson!'
              : 'Clean accuracy and steady rhythm.'
            : `Target accuracy is ${lesson.requiredAccuracy}%. Slow down slightly and aim for clean keystrokes.`}
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 text-center">
          <div className="text-xs text-slate-500 dark:text-slate-400">Net WPM</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-indigo-600 dark:text-indigo-400 mt-1">
            {completion.metrics.wpm}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 text-center">
          <div className="text-xs text-slate-500 dark:text-slate-400">Raw WPM</div>
          <div className="text-2xl font-bold font-mono tabular-nums mt-1">
            {completion.metrics.rawWpm}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 text-center">
          <div className="text-xs text-slate-500 dark:text-slate-400">Accuracy</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400 mt-1">
            {completion.metrics.accuracy.toFixed(1)}%
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 text-center">
          <div className="text-xs text-slate-500 dark:text-slate-400">XP Earned</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-violet-600 dark:text-violet-400 mt-1">
            +{awardSummary?.xpEarned ?? 0}
          </div>
        </div>
      </div>

      <RobotCoach
        mood={completion.passed ? 'celebrating' : 'encouraging'}
        message={
          completion.passed
            ? weakKeyList.length > 0
              ? `Great completion! Watch out for ${weakKeyList
                  .map((k) => `"${k.toUpperCase()}"`)
                  .join(', ')} in your next run.`
              : 'Spotless execution! You are ready to advance to the next skill.'
            : 'No worries — accuracy builds speed. Try one focused retry or a targeted repair drill.'
        }
        reducedMotion={reducedMotion}
      />

      {errorEntries.length > 0 && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            Most missed keys:{' '}
            <span className="font-mono font-semibold text-slate-900 dark:text-white">
              {errorEntries
                .slice(0, 4)
                .map(([k, count]) => `${k.toUpperCase()} (${count})`)
                .join(' · ')}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              const drill = buildAdaptiveRepairDrill(lesson.course, weakKeyList);
              setPhase('intro');
              setStepIdx(0);
              onStartLesson(drill);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-300 text-xs font-semibold hover:bg-amber-500/25"
          >
            <Wrench className="w-3.5 h-3.5" />
            Repair Weak Keys
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <button
          type="button"
          onClick={() => {
            setCompletion(null);
            setPhase('practice');
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <RotateCcw className="w-4 h-4" />
          Retry Lesson
        </button>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onExit}
            className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Lesson Map
          </button>
          {completion.passed && nextLesson && (
            <button
              type="button"
              onClick={() => {
                setCompletion(null);
                setPhase('intro');
                setStepIdx(0);
                onStartLesson(nextLesson);
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-500"
            >
              <CheckCircle2 className="w-4 h-4" />
              Next Lesson
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
