import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { HelpCircle, Pause, Play, RotateCcw, Volume2, VolumeX, X } from 'lucide-react';
import {
  computeMetrics,
  evaluateCharacterMatch,
  isLessonPassed,
} from '../lib/typingEngine.ts';
import { getLiveCoachReaction } from '../lib/adaptiveEngine.ts';
import { soundEngine } from '../lib/soundEngine.ts';
import type {
  DeviceSoundProfile,
  KeystrokeEvent,
  LessonDefinition,
  TypingMetrics,
} from '../types/index.ts';
import { DesktopVirtualKeyboard } from './DesktopVirtualKeyboard.tsx';
import { MobileThumbGuide } from './MobileThumbGuide.tsx';
import { RobotCoach } from './RobotCoach.tsx';

export interface TypingCompletionPayload {
  metrics: TypingMetrics;
  keystrokes: KeystrokeEvent[];
  passed: boolean;
  timedOut: boolean;
  typedText: string;
}

interface TypingRunnerProps {
  lesson: LessonDefinition;
  soundProfile: DeviceSoundProfile;
  onToggleMute: () => void;
  onComplete: (payload: TypingCompletionPayload) => void;
  onExit: () => void;
  reducedMotion?: boolean;
}

export const TypingRunner: React.FC<TypingRunnerProps> = ({
  lesson,
  soundProfile,
  onToggleMute,
  onComplete,
  onExit,
  reducedMotion = false,
}) => {
  const [typedText, setTypedText] = useState('');
  const [keystrokes, setKeystrokes] = useState<KeystrokeEvent[]>([]);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [pausedAccumMs, setPausedAccumMs] = useState(0);
  const [pauseStartedAt, setPauseStartedAt] = useState<number | null>(null);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [finished, setFinished] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [pasteWarning, setPasteWarning] = useState(false);
  const [lastPressedKey, setLastPressedKey] = useState<string | null>(null);
  const [lastKeyCorrect, setLastKeyCorrect] = useState<boolean | null>(null);
  const [streakCorrect, setStreakCorrect] = useState(0);
  const [consecutiveErrors, setConsecutiveErrors] = useState(0);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const lastKeystrokeAtRef = useRef<number>(0);
  const completedRef = useRef(false);
  const keyFlashTimerRef = useRef<number | null>(null);

  const focusInput = useCallback(() => {
    if (!finished && !isPaused) {
      inputRef.current?.focus();
    }
  }, [finished, isPaused]);

  // Reset when lesson changes
  useEffect(() => {
    setTypedText('');
    setKeystrokes([]);
    setStartedAt(null);
    setPausedAccumMs(0);
    setPauseStartedAt(null);
    setElapsedMs(0);
    setIsPaused(false);
    setFinished(false);
    setShowHint(false);
    setPasteWarning(false);
    setStreakCorrect(0);
    setConsecutiveErrors(0);
    completedRef.current = false;
    const t = window.setTimeout(() => inputRef.current?.focus(), 60);
    return () => {
      window.clearTimeout(t);
      if (keyFlashTimerRef.current) window.clearTimeout(keyFlashTimerRef.current);
    };
  }, [lesson.id, lesson.practiceText]);

  const finishExercise = useCallback(
    (
      finalTyped: string,
      finalKeystrokes: KeystrokeEvent[],
      finalElapsedMs: number,
      timedOut: boolean
    ) => {
      if (completedRef.current) return;
      completedRef.current = true;
      setFinished(true);

      const finalMetrics = computeMetrics(
        lesson.practiceText,
        finalTyped,
        finalKeystrokes,
        finalElapsedMs
      );
      const passed =
        !timedOut &&
        isLessonPassed(lesson.practiceText, finalTyped, finalMetrics.accuracy, lesson);

      if (passed) {
        soundEngine.playLessonComplete(soundProfile);
      }

      onComplete({
        metrics: finalMetrics,
        keystrokes: finalKeystrokes,
        passed,
        timedOut,
        typedText: finalTyped,
      });
    },
    [lesson, onComplete, soundProfile]
  );

  // Active timer loop
  useEffect(() => {
    if (startedAt === null || isPaused || finished) return;

    const interval = window.setInterval(() => {
      const now = Date.now();
      const currentElapsed = Math.max(0, now - startedAt - pausedAccumMs);
      setElapsedMs(currentElapsed);

      if (lesson.timeLimitSeconds && currentElapsed >= lesson.timeLimitSeconds * 1000) {
        window.clearInterval(interval);
        finishExercise(typedText, keystrokes, lesson.timeLimitSeconds * 1000, true);
      }
    }, 100);

    return () => window.clearInterval(interval);
  }, [
    startedAt,
    isPaused,
    finished,
    pausedAccumMs,
    lesson.timeLimitSeconds,
    typedText,
    keystrokes,
    finishExercise,
  ]);

  const handleRestart = () => {
    setTypedText('');
    setKeystrokes([]);
    setStartedAt(null);
    setPausedAccumMs(0);
    setPauseStartedAt(null);
    setElapsedMs(0);
    setIsPaused(false);
    setFinished(false);
    setStreakCorrect(0);
    setConsecutiveErrors(0);
    completedRef.current = false;
    window.setTimeout(() => inputRef.current?.focus(), 40);
  };

  const handleTogglePause = () => {
    if (finished || startedAt === null) return;
    if (!isPaused) {
      setIsPaused(true);
      setPauseStartedAt(Date.now());
    } else {
      const now = Date.now();
      if (pauseStartedAt !== null) {
        setPausedAccumMs((prev) => prev + (now - pauseStartedAt));
      }
      setPauseStartedAt(null);
      setIsPaused(false);
      window.setTimeout(() => inputRef.current?.focus(), 40);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (finished || isPaused) return;
    const nextValue = e.target.value;

    // Prevent exceeding target length if completely finished or pasting extra
    const boundedValue = nextValue.slice(0, lesson.practiceText.length);
    const now = Date.now();
    soundEngine.unlock();

    let effectiveStart = startedAt;
    if (effectiveStart === null && boundedValue.length > 0) {
      effectiveStart = now;
      setStartedAt(now);
      lastKeystrokeAtRef.current = now;
    }

    // Handle backspace / deletion cleanly without counting deletion as a typing error
    if (boundedValue.length < typedText.length) {
      setTypedText(boundedValue);
      soundEngine.playKeystroke(soundProfile, {
        correct: true,
        track: lesson.course,
      });
      return;
    }

    // Handle one or more newly entered characters (supports mobile swipe/predictive insertion too)
    const addedSlice = boundedValue.slice(typedText.length);
    if (addedSlice.length === 0) return;

    const newEvents: KeystrokeEvent[] = [];
    let lastCorrectFlag = true;
    let nextStreak = streakCorrect;
    let nextErrors = consecutiveErrors;
    let lastCharTyped = '';

    for (let offset = 0; offset < addedSlice.length; offset++) {
      const idx = typedText.length + offset;
      const expected = lesson.practiceText[idx];
      if (expected === undefined) break;
      const charTyped = addedSlice[offset];
      const isCorrect = charTyped === expected;
      const responseMs =
        lastKeystrokeAtRef.current > 0 ? Math.max(40, now - lastKeystrokeAtRef.current) : 250;
      lastKeystrokeAtRef.current = now;

      newEvents.push({
        charExpected: expected,
        charTyped,
        correct: isCorrect,
        timestampMs: now,
        responseMs,
        previousChar: idx > 0 ? lesson.practiceText[idx - 1] : undefined,
      });

      lastCorrectFlag = isCorrect;
      lastCharTyped = charTyped;
      if (isCorrect) {
        nextStreak++;
        nextErrors = 0;
      } else {
        nextStreak = 0;
        nextErrors++;
      }
    }

    const updatedKeystrokes = [...keystrokes, ...newEvents];
    setTypedText(boundedValue);
    setKeystrokes(updatedKeystrokes);
    setStreakCorrect(nextStreak);
    setConsecutiveErrors(nextErrors);

    setLastPressedKey(lastCharTyped);
    setLastKeyCorrect(lastCorrectFlag);
    if (keyFlashTimerRef.current) window.clearTimeout(keyFlashTimerRef.current);
    keyFlashTimerRef.current = window.setTimeout(() => {
      setLastPressedKey(null);
      setLastKeyCorrect(null);
    }, 180);

    soundEngine.playKeystroke(soundProfile, {
      correct: lastCorrectFlag,
      isSpace: lastCharTyped === ' ',
      track: lesson.course,
    });

    // Check completion: all characters reached AND match target text
    // If the final character is wrong, let learner backspace and fix it rather than marking wrong text complete
    if (
      boundedValue.length === lesson.practiceText.length &&
      boundedValue === lesson.practiceText
    ) {
      const finalElapsed =
        effectiveStart !== null ? Math.max(250, now - effectiveStart - pausedAccumMs) : 500;
      finishExercise(boundedValue, updatedKeystrokes, finalElapsed, false);
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    setPasteWarning(true);
    window.setTimeout(() => setPasteWarning(false), 2400);
  };

  const metrics = useMemo(
    () => computeMetrics(lesson.practiceText, typedText, keystrokes, elapsedMs),
    [lesson.practiceText, typedText, keystrokes, elapsedMs]
  );

  const evaluations = useMemo(
    () => evaluateCharacterMatch(lesson.practiceText, typedText),
    [lesson.practiceText, typedText]
  );

  const nextExpectedChar =
    typedText.length < lesson.practiceText.length
      ? lesson.practiceText[typedText.length]
      : undefined;

  const remainingSeconds = lesson.timeLimitSeconds
    ? Math.max(0, Math.ceil(lesson.timeLimitSeconds - elapsedMs / 1000))
    : null;

  const elapsedSeconds = Math.floor(elapsedMs / 1000);
  const formattedTime =
    remainingSeconds !== null
      ? `${remainingSeconds}s left`
      : `${Math.floor(elapsedSeconds / 60)}:${String(elapsedSeconds % 60).padStart(2, '0')}`;

  const coachState = getLiveCoachReaction({
    course: lesson.course,
    streakCorrect,
    consecutiveErrors,
    expectedChar: nextExpectedChar ?? ' ',
    accuracy: metrics.accuracy,
    progressPercent: metrics.progressPercent,
  });

  const isMuted = soundEngine.isMuted(soundProfile);

  return (
    <div className="space-y-4">
      {/* Top exercise telemetry & action bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#12172A] px-4 py-3">
        <div className="flex flex-wrap items-center gap-4 sm:gap-6">
          <div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">Net WPM</div>
            <div className="text-xl font-bold font-mono tabular-nums text-indigo-600 dark:text-indigo-400">
              {metrics.wpm}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">Raw WPM</div>
            <div className="text-xl font-bold font-mono tabular-nums text-slate-700 dark:text-slate-200">
              {metrics.rawWpm}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">Accuracy</div>
            <div
              className={`text-xl font-bold font-mono tabular-nums ${
                metrics.accuracy >= lesson.requiredAccuracy
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-amber-600 dark:text-amber-400'
              }`}
            >
              {metrics.accuracy.toFixed(1)}%
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">Keystrokes</div>
            <div className="text-sm font-mono tabular-nums text-slate-700 dark:text-slate-300 mt-1">
              <span className="text-emerald-600 dark:text-emerald-400">
                {metrics.correctKeystrokes}
              </span>
              {' / '}
              <span className="text-rose-600 dark:text-rose-400">
                {metrics.totalKeystrokes - metrics.correctKeystrokes} err
              </span>
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              {remainingSeconds !== null ? 'Timer' : 'Elapsed'}
            </div>
            <div className="text-sm font-mono tabular-nums font-semibold text-slate-900 dark:text-white mt-1">
              {formattedTime}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={isMuted ? 'Unmute typing sounds' : 'Mute typing sounds'}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            title={isMuted ? 'Unmute sounds' : 'Mute sounds'}
          >
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => setShowHint((v) => !v)}
            aria-label="Toggle technique hint"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            title="Show hint"
          >
            <HelpCircle className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleTogglePause}
            disabled={startedAt === null || finished}
            aria-label={isPaused ? 'Resume exercise' : 'Pause exercise'}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors"
            title={isPaused ? 'Resume' : 'Pause'}
          >
            {isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={handleRestart}
            aria-label="Restart exercise"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            title="Restart"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onExit}
            aria-label="Exit lesson"
            className="min-h-[40px] px-3 flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <X className="w-3.5 h-3.5" />
            Exit
          </button>
        </div>
      </div>

      {/* Progress bar */}
      <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
        <div
          className="h-full bg-indigo-500 transition-all duration-150"
          style={{ width: `${metrics.progressPercent}%` }}
          role="progressbar"
          aria-valuenow={metrics.progressPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Lesson typing progress"
        />
      </div>

      {/* Optional hint drawer */}
      {showHint && (
        <div className="rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-4 py-3 text-sm text-slate-800 dark:text-indigo-100">
          <strong>Objective:</strong> {lesson.learningObjective} (Required accuracy:{' '}
          {lesson.requiredAccuracy}%, target speed: {lesson.targetWpm} WPM)
        </div>
      )}

      {pasteWarning && (
        <div
          role="alert"
          className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2 text-xs font-medium text-amber-700 dark:text-amber-300"
        >
          Paste is disabled during typing exercises so your real keystrokes are measured.
        </div>
      )}

      {/* Main Typing Prompt Canvas */}
      <div
        onClick={focusInput}
        className="relative cursor-text rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#12172A] p-5 sm:p-8 shadow-sm"
      >
        <input
          ref={inputRef}
          type="text"
          value={typedText}
          onChange={handleInputChange}
          onPaste={handlePaste}
          aria-label="Typing exercise input"
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          data-testid="typing-input"
          className="sr-only"
        />

        {isPaused ? (
          <div className="py-10 text-center space-y-3">
            <p className="text-base font-semibold text-slate-900 dark:text-white">
              Exercise Paused
            </p>
            <button
              type="button"
              onClick={handleTogglePause}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-500 transition-colors"
            >
              Resume Typing
            </button>
          </div>
        ) : (
          <>
            <div className="font-mono text-lg sm:text-2xl leading-relaxed tracking-wide select-none break-words">
              {evaluations.map((item) => {
                if (item.status === 'correct') {
                  return (
                    <span
                      key={item.index}
                      className="text-emerald-600 dark:text-emerald-400"
                    >
                      {item.expected}
                    </span>
                  );
                }
                if (item.status === 'incorrect') {
                  return (
                    <span
                      key={item.index}
                      className="bg-rose-500/20 text-rose-600 dark:text-rose-300 underline decoration-rose-500 decoration-2 rounded-sm"
                    >
                      {item.expected === ' ' ? '·' : item.expected}
                    </span>
                  );
                }
                if (item.status === 'current') {
                  return (
                    <span
                      key={item.index}
                      className="relative bg-indigo-500/20 text-slate-900 dark:text-white rounded-sm"
                    >
                      <span
                        className="absolute left-0 top-0.5 bottom-0.5 w-0.5 bg-indigo-500 animate-caret"
                        aria-hidden="true"
                      />
                      {item.expected}
                    </span>
                  );
                }
                return (
                  <span key={item.index} className="text-slate-400 dark:text-slate-500">
                    {item.expected}
                  </span>
                );
              })}
            </div>

            {typedText.length === 0 && (
              <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
                {lesson.course === 'mobile'
                  ? 'Tap here to open your mobile keyboard and begin typing.'
                  : 'Click here or start typing immediately to begin the timer.'}
              </p>
            )}

            {typedText.length === lesson.practiceText.length &&
              typedText !== lesson.practiceText && (
                <p
                  role="status"
                  className="mt-3 text-xs font-medium text-rose-600 dark:text-rose-400"
                >
                  Fix the highlighted mistake using Backspace to complete this lesson cleanly.
                </p>
              )}
          </>
        )}
      </div>

      {/* Live Coach Reaction */}
      <RobotCoach
        mood={coachState.mood}
        message={coachState.message}
        reducedMotion={reducedMotion}
      />

      {/* Device-appropriate visual guide */}
      {lesson.course === 'laptop' ? (
        <DesktopVirtualKeyboard
          targetChar={nextExpectedChar}
          highlightKeys={lesson.targetKeys}
          lastPressedKey={lastPressedKey}
          lastKeyCorrect={lastKeyCorrect}
        />
      ) : (
        <MobileThumbGuide targetChar={nextExpectedChar} lessonTitle={lesson.title} />
      )}
    </div>
  );
};
