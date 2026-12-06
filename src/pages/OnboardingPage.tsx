import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Keyboard, Smartphone, Volume2 } from 'lucide-react';
import { PLACEMENT_PASSAGES } from '../data/curriculum.ts';
import {
  calculateAccuracy,
  calculateWpm,
  recommendStartingLessonFromPlacement,
} from '../lib/typingEngine.ts';
import { soundEngine } from '../lib/soundEngine.ts';
import type {
  CourseTrack,
  DeviceSoundProfile,
  SkillLevel,
  SoundStyle,
  ThemePreference,
} from '../types/index.ts';

interface OnboardingResult {
  displayName: string;
  startingLevel: SkillLevel;
  preferredTrack: CourseTrack | 'both';
  dailyGoalMinutes: number;
  theme: ThemePreference;
  soundStyle: SoundStyle;
  soundsEnabled: boolean;
  hapticsEnabled: boolean;
  placementWpm?: number;
  placementAccuracy?: number;
  recommendedLessonId: string;
}

interface OnboardingPageProps {
  initialTheme: ThemePreference;
  soundProfile: DeviceSoundProfile;
  onComplete: (result: OnboardingResult) => void;
  onSkipToDashboard: () => void;
}

export const OnboardingPage: React.FC<OnboardingPageProps> = ({
  initialTheme,
  soundProfile,
  onComplete,
  onSkipToDashboard,
}) => {
  const [step, setStep] = useState(1);
  const [displayName, setDisplayName] = useState('Typist');
  const [startingLevel, setStartingLevel] = useState<SkillLevel>('beginner');
  const [preferredTrack, setPreferredTrack] = useState<CourseTrack | 'both'>('both');
  const [dailyGoalMinutes, setDailyGoalMinutes] = useState(15);
  const [theme, setTheme] = useState<ThemePreference>(initialTheme);
  const [soundStyle, setSoundStyle] = useState<SoundStyle>(soundProfile.soundStyle);
  const [soundsEnabled, setSoundsEnabled] = useState(soundProfile.masterEnabled);
  const [hapticsEnabled, setHapticsEnabled] = useState(true);

  // Placement test state
  const [placementCourse, setPlacementCourse] = useState<CourseTrack>('laptop');
  const [placementInput, setPlacementInput] = useState('');
  const [placementStart, setPlacementStart] = useState<number | null>(null);
  const [placementStats, setPlacementStats] = useState({ total: 0, correct: 0 });
  const [placementDone, setPlacementDone] = useState(false);

  const passage = PLACEMENT_PASSAGES[placementCourse];

  const handlePlacementInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.slice(0, passage.length);
    if (placementStart === null && val.length > 0) {
      setPlacementStart(Date.now());
    }
    if (val.length > placementInput.length) {
      const idx = val.length - 1;
      const ok = val[idx] === passage[idx];
      if (soundsEnabled) {
        soundEngine.unlock();
        soundEngine.playKeystroke(
          { ...soundProfile, masterEnabled: soundsEnabled, soundStyle },
          { correct: ok, isSpace: val[idx] === ' ', track: placementCourse }
        );
      }
      setPlacementStats((p) => ({
        total: p.total + 1,
        correct: p.correct + (ok ? 1 : 0),
      }));
    }
    setPlacementInput(val);
    if (val.length >= Math.min(45, passage.length) && val === passage.slice(0, val.length)) {
      // Allow finishing full passage or submitting anytime after 45 chars
    }
    if (val.length === passage.length) {
      setPlacementDone(true);
    }
  };

  const elapsedMs = placementStart ? Math.max(1500, Date.now() - placementStart) : 0;
  const computedWpm =
    placementInput.length >= 10 ? calculateWpm(placementInput.length, elapsedMs) : 0;
  const computedAcc = calculateAccuracy(placementStats.correct, placementStats.total);

  const activeCourseForRec: CourseTrack =
    preferredTrack === 'mobile' ? 'mobile' : placementCourse;
  const recommendedLessonId =
    placementInput.length >= 15
      ? recommendStartingLessonFromPlacement(activeCourseForRec, computedWpm, computedAcc)
      : startingLevel === 'advanced'
      ? activeCourseForRec === 'mobile'
        ? 'mobile-7'
        : 'laptop-10'
      : startingLevel === 'intermediate'
      ? activeCourseForRec === 'mobile'
        ? 'mobile-4'
        : 'laptop-6'
      : `${activeCourseForRec}-1`;

  const finishOnboarding = () => {
    onComplete({
      displayName: displayName.trim() || 'Typist',
      startingLevel,
      preferredTrack,
      dailyGoalMinutes,
      theme,
      soundStyle,
      soundsEnabled,
      hapticsEnabled,
      placementWpm: placementInput.length >= 15 ? computedWpm : undefined,
      placementAccuracy: placementInput.length >= 15 ? computedAcc : undefined,
      recommendedLessonId,
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0B0E1A] text-slate-900 dark:text-slate-100 flex flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-2xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#12172A] p-6 sm:p-8 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
              Setup · Step {step} of 5
            </div>
            <h1 className="text-2xl font-display font-bold text-slate-900 dark:text-white mt-0.5">
              Personalize TypeMaster
            </h1>
          </div>
          <button
            type="button"
            onClick={onSkipToDashboard}
            className="text-xs font-medium text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
          >
            Skip to Dashboard
          </button>
        </div>

        {/* Step progress bar */}
        <div className="grid grid-cols-5 gap-2">
          {[1, 2, 3, 4, 5].map((n) => (
            <div
              key={n}
              className={`h-1.5 rounded-full transition-colors ${
                n <= step ? 'bg-indigo-600' : 'bg-slate-200 dark:bg-slate-800'
              }`}
            />
          ))}
        </div>

        {step === 1 && (
          <div className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                Your Display Name
              </label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                maxLength={32}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0E1A] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <div className="text-sm font-medium text-slate-700 dark:text-slate-200 mb-2">
                Current Typing Experience
              </div>
              <div className="grid sm:grid-cols-3 gap-3">
                {(
                  [
                    { id: 'beginner', title: 'Beginner', desc: 'Learning finger zones or looking at keys' },
                    { id: 'intermediate', title: 'Intermediate', desc: 'Comfortable basics, building rhythm' },
                    { id: 'advanced', title: 'Advanced', desc: 'Pushing 50+ WPM, coding & accuracy' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setStartingLevel(item.id)}
                    className={`text-left rounded-xl border p-3.5 transition-colors ${
                      startingLevel === item.id
                        ? 'border-indigo-500 bg-indigo-500/10'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="text-sm font-semibold">{item.title}</div>
                    <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">{item.desc}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div className="text-sm font-medium text-slate-700 dark:text-slate-200">
              Which devices do you want to master?
            </div>
            <div className="grid sm:grid-cols-3 gap-3">
              {[
                { id: 'laptop', title: 'Laptop & Desktop', icon: Keyboard, desc: '15-lesson physical touch typing course' },
                { id: 'mobile', title: 'Phone & Android', icon: Smartphone, desc: '11-lesson two-thumb & swipe course' },
                { id: 'both', title: 'Both Devices', icon: Check, desc: 'Cross-device mastery with unified XP' },
              ].map((opt) => {
                const Icon = opt.icon;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      const chosen = opt.id as CourseTrack | 'both';
                      setPreferredTrack(chosen);
                      if (chosen === 'mobile' || chosen === 'laptop') {
                        setPlacementCourse(chosen);
                      }
                    }}
                    className={`text-left rounded-xl border p-4 space-y-2 transition-colors ${
                      preferredTrack === opt.id
                        ? 'border-indigo-500 bg-indigo-500/10'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <Icon className="w-5 h-5 text-indigo-500" />
                    <div className="text-sm font-semibold">{opt.title}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">{opt.desc}</div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <div>
              <div className="text-sm font-medium text-slate-700 dark:text-slate-200 mb-2">
                Daily Practice Goal
              </div>
              <div className="grid grid-cols-4 gap-2.5">
                {[5, 10, 15, 25].map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => setDailyGoalMinutes(mins)}
                    className={`rounded-xl border py-3 text-sm font-mono font-semibold transition-colors ${
                      dailyGoalMinutes === mins
                        ? 'border-indigo-500 bg-indigo-500/15 text-indigo-600 dark:text-indigo-300'
                        : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    {mins} min
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-sm font-medium text-slate-700 dark:text-slate-200 mb-2">
                Visual Theme
              </div>
              <div className="grid grid-cols-2 gap-3">
                {(['dark', 'light'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setTheme(mode)}
                    className={`rounded-xl border p-3.5 text-left transition-colors ${
                      theme === mode
                        ? 'border-indigo-500 bg-indigo-500/10'
                        : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div className="text-sm font-semibold capitalize">{mode} Theme</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {mode === 'dark' ? 'Deep navy & indigo focus palette' : 'Crisp daylight surface palette'}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm font-semibold">Typing Sound Feedback</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Test switch acoustics now — you can customize mobile and desktop separately later.
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSoundsEnabled((v) => !v)}
                className={`px-3.5 py-2 rounded-xl text-xs font-medium border ${
                  soundsEnabled
                    ? 'border-indigo-500 bg-indigo-600 text-white'
                    : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                {soundsEnabled ? 'Sounds On' : 'Muted'}
              </button>
            </div>

            <div className="grid sm:grid-cols-3 gap-3">
              {(
                [
                  { id: 'mechanical', title: 'Mechanical', desc: 'Crisp tactile switch click & clack' },
                  { id: 'soft', title: 'Soft Tap', desc: 'Gentle cushioned mobile/laptop tap' },
                  { id: 'classic', title: 'Classic Snap', desc: 'Clean retro typewriter snap' },
                ] as const
              ).map((style) => (
                <button
                  key={style.id}
                  type="button"
                  onClick={() => {
                    setSoundStyle(style.id);
                    if (soundsEnabled) {
                      soundEngine.unlock();
                      soundEngine.playPreviewStyle(style.id, 0.6);
                    }
                  }}
                  className={`rounded-xl border p-3.5 text-left transition-colors ${
                    soundStyle === style.id
                      ? 'border-indigo-500 bg-indigo-500/10'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold">{style.title}</span>
                    <Volume2 className="w-3.5 h-3.5 text-indigo-500" />
                  </div>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{style.desc}</p>
                </button>
              ))}
            </div>

            <label className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 cursor-pointer">
              <div>
                <div className="text-sm font-medium">Mobile Haptic Feedback</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Subtle vibration cues on Android and supported phones
                </div>
              </div>
              <input
                type="checkbox"
                checked={hapticsEnabled}
                onChange={(e) => setHapticsEnabled(e.target.checked)}
                className="h-4 w-4 accent-indigo-600"
              />
            </label>
          </div>
        )}

        {step === 5 && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-sm font-semibold">Optional Placement Check</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Type a short sample to estimate your baseline WPM and recommended starting lesson.
                </div>
              </div>
              <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#0B0E1A]">
                {(['laptop', 'mobile'] as const).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => {
                      setPlacementCourse(c);
                      setPlacementInput('');
                      setPlacementStart(null);
                      setPlacementDone(false);
                    }}
                    className={`px-3 py-1 rounded-lg text-xs font-medium capitalize ${
                      placementCourse === c
                        ? 'bg-white dark:bg-indigo-600 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B0E1A] p-4 space-y-3">
              <p className="font-mono text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {passage.split('').map((ch, idx) => {
                  const t = placementInput[idx];
                  if (t === undefined) return <span key={idx}>{ch}</span>;
                  return (
                    <span
                      key={idx}
                      className={
                        t === ch
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400 underline'
                      }
                    >
                      {ch}
                    </span>
                  );
                })}
              </p>
              <input
                type="text"
                value={placementInput}
                onChange={handlePlacementInput}
                placeholder="Start typing the placement text above..."
                aria-label="Placement test typing input"
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#12172A] px-3.5 py-2.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-indigo-500/10 border border-indigo-500/20 px-4 py-3 text-xs">
              <div className="font-mono tabular-nums">
                Baseline: <strong>{computedWpm} WPM</strong> · <strong>{computedAcc}% Acc</strong>
              </div>
              <div>
                Recommended start: <strong className="uppercase">{recommendedLessonId}</strong>
                {placementDone ? ' (Test complete)' : ''}
              </div>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between pt-4 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-medium disabled:opacity-40"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>

          {step < 5 ? (
            <button
              type="button"
              onClick={() => setStep((s) => Math.min(5, s + 1))}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-500"
            >
              Next
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={finishOnboarding}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-500"
            >
              Save & Launch Curriculum
              <Check className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
