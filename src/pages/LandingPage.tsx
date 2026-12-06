import React, { useState } from 'react';
import { ArrowRight, BarChart3, Keyboard, ShieldCheck, Smartphone, Volume2, Zap } from 'lucide-react';
import { RobotCoach } from '../components/RobotCoach.tsx';
import { soundEngine } from '../lib/soundEngine.ts';
import { calculateAccuracy, calculateWpm } from '../lib/typingEngine.ts';
import type { AppRoute, DeviceSoundProfile } from '../types/index.ts';

interface LandingPageProps {
  hasOnboarded: boolean;
  soundProfile: DeviceSoundProfile;
  onNavigate: (route: AppRoute) => void;
  onSelectTrack: (track: 'laptop' | 'mobile') => void;
  reducedMotion?: boolean;
}

const DEMO_SAMPLE = 'type with calm rhythm and watch your speed grow';

export const LandingPage: React.FC<LandingPageProps> = ({
  hasOnboarded,
  soundProfile,
  onNavigate,
  onSelectTrack,
  reducedMotion = false,
}) => {
  const [demoTyped, setDemoTyped] = useState('');
  const [demoStart, setDemoStart] = useState<number | null>(null);
  const [demoKeystrokes, setDemoKeystrokes] = useState({ total: 0, correct: 0 });

  const handleDemoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.slice(0, DEMO_SAMPLE.length);
    soundEngine.unlock();
    if (demoStart === null && val.length > 0) {
      setDemoStart(Date.now());
    }
    if (val.length > demoTyped.length) {
      const idx = val.length - 1;
      const isCorrect = val[idx] === DEMO_SAMPLE[idx];
      soundEngine.playKeystroke(soundProfile, {
        correct: isCorrect,
        isSpace: val[idx] === ' ',
      });
      setDemoKeystrokes((prev) => ({
        total: prev.total + 1,
        correct: prev.correct + (isCorrect ? 1 : 0),
      }));
    }
    setDemoTyped(val);
  };

  const elapsed = demoStart ? Math.max(1000, Date.now() - demoStart) : 0;
  const demoWpm = demoTyped.length > 2 ? calculateWpm(demoTyped.length, elapsed) : 0;
  const demoAcc = calculateAccuracy(demoKeystrokes.correct, demoKeystrokes.total);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0B0E1A] text-slate-900 dark:text-slate-100">
      {/* 3-Zone Top Bar Contract */}
      <header className="max-w-7xl mx-auto flex items-center justify-between gap-8 px-6 py-4 border-b border-slate-200 dark:border-slate-800/80">
        <button
          type="button"
          onClick={() => onNavigate('landing')}
          className="text-lg font-display font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
        >
          TypeMaster
        </button>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
          <a href="#paths" className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0">
            Learning Paths
          </a>
          <a href="#adaptive" className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0">
            Adaptive Engine
          </a>
          <button
            type="button"
            onClick={() => onNavigate('courses')}
            className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            Curriculum
          </button>
          <button
            type="button"
            onClick={() => onNavigate('auth')}
            className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            Sign In
          </button>
        </nav>

        <div className="shrink-0">
          <button
            type="button"
            onClick={() => onNavigate(hasOnboarded ? 'dashboard' : 'onboarding')}
            className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs sm:text-sm font-medium hover:bg-indigo-500 transition-colors whitespace-nowrap shrink-0"
          >
            {hasOnboarded ? 'Open Dashboard' : 'Start Training'}
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-10 sm:py-14 space-y-16">
        {/* Hero Split */}
        <section className="grid lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
            <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
              Laptop Touch Typing · Android Two-Thumb Mastery
            </p>
            <h1
              className="text-3xl sm:text-5xl font-display font-bold tracking-tight text-slate-900 dark:text-white leading-tight"
              style={{ textWrap: 'balance' }}
            >
              Build effortless typing accuracy on every keyboard you touch.
            </h1>
            <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
              TypeMaster teaches progressive finger placement for physical keyboards and
              ergonomic alternating-thumb speed for smartphones—powered by tactile Web Audio
              feedback, an animated coach, and adaptive mistake repair.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigate(hasOnboarded ? 'dashboard' : 'onboarding')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-500 transition-colors whitespace-nowrap"
              >
                {hasOnboarded ? 'Continue Learning' : 'Take 30-Second Placement'}
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('dashboard')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors whitespace-nowrap"
              >
                Explore as Guest
              </button>
            </div>
          </div>

          {/* Interactive Live Mini-Sandbox */}
          <div className="lg:col-span-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#12172A] p-6 flex flex-col justify-between space-y-5">
            <div className="flex items-center justify-between gap-4">
              <span className="text-sm font-semibold text-slate-900 dark:text-white">
                Try Tactile Typing Live
              </span>
              <div className="flex items-center gap-4 text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                <span>{demoWpm} WPM</span>
                <span>{demoAcc}% Acc</span>
              </div>
            </div>

            <div className="rounded-xl bg-slate-100 dark:bg-[#0B0E1A] border border-slate-200 dark:border-slate-800 p-4">
              <div className="font-mono text-base sm:text-lg leading-relaxed mb-3 select-none">
                {DEMO_SAMPLE.split('').map((ch, idx) => {
                  const typed = demoTyped[idx];
                  if (typed === undefined) {
                    return (
                      <span
                        key={idx}
                        className={
                          idx === demoTyped.length
                            ? 'bg-indigo-500/25 text-slate-900 dark:text-white rounded-sm'
                            : 'text-slate-400 dark:text-slate-500'
                        }
                      >
                        {ch}
                      </span>
                    );
                  }
                  return (
                    <span
                      key={idx}
                      className={
                        typed === ch
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400 underline'
                      }
                    >
                      {ch}
                    </span>
                  );
                })}
              </div>

              <input
                type="text"
                value={demoTyped}
                onChange={handleDemoChange}
                placeholder="Click here and type the line above..."
                aria-label="Live landing page typing sandbox"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#12172A] px-3 py-2 text-sm font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <RobotCoach
              mood={
                demoTyped === DEMO_SAMPLE
                  ? 'celebrating'
                  : demoTyped.length > 0
                  ? 'happy'
                  : 'idle'
              }
              message={
                demoTyped === DEMO_SAMPLE
                  ? `Clean finish at ${demoWpm} WPM (${demoAcc}% accuracy)! Ready for your full training plan.`
                  : 'Hear real-time synthesized mechanical switch acoustics as you type.'
              }
              reducedMotion={reducedMotion}
            />
          </div>
        </section>

        {/* Two Dedicated Learning Paths */}
        <section id="paths" className="grid md:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#12172A] p-6 flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 text-sm font-semibold">
                <Keyboard className="w-4 h-4" />
                <span>Course A · 15 Progressive Lessons</span>
              </div>
              <h2 className="text-xl font-display font-bold text-slate-900 dark:text-white">
                Laptop & Desktop Touch Typing
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                From seated posture and F/J homing anchors through upper/lower rows, opposite-hand
                Shift, numbers, professional prose, and TypeScript coding syntax.
              </p>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Interactive ANSI keyboard + finger zones
              </span>
              <button
                type="button"
                onClick={() => {
                  onSelectTrack('laptop');
                  onNavigate('courses');
                }}
                className="text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap"
              >
                View Laptop Path →
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#12172A] p-6 flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-cyan-600 dark:text-cyan-400 text-sm font-semibold">
                <Smartphone className="w-4 h-4" />
                <span>Course B · 11 Touch-First Lessons</span>
              </div>
              <h2 className="text-xl font-display font-bold text-slate-900 dark:text-white">
                Android & Mobile Thumb Mastery
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Built around real smartphone ergonomics: alternating-thumb cadence, tight center-key
                accuracy, number layers, autocorrect awareness, and glide-friendly flow.
              </p>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Thumb-zone layout + Capacitor Android APK ready
              </span>
              <button
                type="button"
                onClick={() => {
                  onSelectTrack('mobile');
                  onNavigate('courses');
                }}
                className="text-sm font-medium text-cyan-600 dark:text-cyan-400 hover:underline whitespace-nowrap"
              >
                View Mobile Path →
              </button>
            </div>
          </div>
        </section>

        {/* Core System Capabilities */}
        <section id="adaptive" className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            {
              icon: Volume2,
              title: 'Tactile Sound Engine',
              body: 'Low-latency mechanical, soft tap, and classic switch acoustics with separate mobile & desktop profiles.',
            },
            {
              icon: Zap,
              title: 'Adaptive Mistake Repair',
              body: 'Detects weak keys and generates targeted 45-second drills before raising lesson difficulty.',
            },
            {
              icon: BarChart3,
              title: 'Honest Analytics',
              body: 'Tracks net WPM, raw WPM, keystroke accuracy, and per-key latency without manufactured data.',
            },
            {
              icon: ShieldCheck,
              title: 'Offline-First Cloud Sync',
              body: 'Saves every session locally in IndexedDB and syncs idempotently to Supabase when online.',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#12172A] p-5 space-y-2"
              >
                <Icon className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                  {item.title}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {item.body}
                </p>
              </div>
            );
          })}
        </section>
      </main>
    </div>
  );
};
