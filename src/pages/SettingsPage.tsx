import React, { useState } from 'react';
import { Keyboard, Moon, Smartphone, Sun, Trash2, Volume2, VolumeX } from 'lucide-react';
import { soundEngine } from '../lib/soundEngine.ts';
import { PWAInstallButton } from '../components/PWAControls.tsx';
import type {
  CourseTrack,
  DeviceSoundProfile,
  SoundStyle,
  UserProfile,
  UserSettings,
} from '../types/index.ts';

interface SettingsPageProps {
  profile: UserProfile;
  settings: UserSettings;
  onUpdateSettings: (next: UserSettings) => void;
  onUpdateDailyGoal: (minutes: number) => void;
  onResetWorkspace: () => Promise<void>;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  profile,
  settings,
  onUpdateSettings,
  onUpdateDailyGoal,
  onResetWorkspace,
}) => {
  const [soundTab, setSoundTab] = useState<CourseTrack>('laptop');
  const [confirmReset, setConfirmReset] = useState(false);

  const activeProfileKey = soundTab === 'laptop' ? 'desktopSound' : 'mobileSound';
  const activeSound: DeviceSoundProfile = settings[activeProfileKey];

  const patchSound = (patch: Partial<DeviceSoundProfile>) => {
    const updatedProfile = { ...activeSound, ...patch };
    onUpdateSettings({
      ...settings,
      [activeProfileKey]: updatedProfile,
      updatedAt: new Date().toISOString(),
    });
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-slate-900 dark:text-white">
            Settings & Audio Controls
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-0.5">
            Configure separate sound profiles for laptop and mobile, theme, and accessibility.
          </p>
        </div>
        <PWAInstallButton />
      </div>

      {/* Sound Settings Card */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#12172A] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Typing Sound Studio
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Preferences are saved independently for Laptop and Mobile courses.
            </p>
          </div>

          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#0B0E1A]">
            <button
              type="button"
              onClick={() => setSoundTab('laptop')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold ${
                soundTab === 'laptop'
                  ? 'bg-white dark:bg-indigo-600 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Keyboard className="w-3.5 h-3.5" />
              Desktop
            </button>
            <button
              type="button"
              onClick={() => setSoundTab('mobile')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold ${
                soundTab === 'mobile'
                  ? 'bg-white dark:bg-cyan-600 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              Mobile
            </button>
          </div>
        </div>

        {/* Master Toggle + Volume */}
        <div className="grid sm:grid-cols-2 gap-4 pt-2">
          <button
            type="button"
            onClick={() => patchSound({ masterEnabled: !activeSound.masterEnabled })}
            className={`flex items-center justify-between rounded-xl border p-4 text-left transition-colors ${
              activeSound.masterEnabled
                ? 'border-indigo-500 bg-indigo-500/10'
                : 'border-slate-200 dark:border-slate-800'
            }`}
          >
            <div>
              <div className="text-sm font-semibold">Master Sound</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {activeSound.masterEnabled ? 'Enabled for this device' : 'Muted immediately'}
              </div>
            </div>
            {activeSound.masterEnabled ? (
              <Volume2 className="w-5 h-5 text-indigo-500" />
            ) : (
              <VolumeX className="w-5 h-5 text-slate-400" />
            )}
          </button>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-2">
            <div className="flex justify-between text-xs font-medium">
              <span>Volume</span>
              <span className="font-mono tabular-nums">
                {Math.round(activeSound.volume * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(activeSound.volume * 100)}
              onChange={(e) => patchSound({ volume: Number(e.target.value) / 100 })}
              aria-label="Typing sound volume"
              className="w-full accent-indigo-600"
            />
          </div>
        </div>

        {/* Sound Style Selector */}
        <div className="space-y-2">
          <div className="text-xs font-medium text-slate-600 dark:text-slate-300">
            Keyboard Acoustic Style
          </div>
          <div className="grid sm:grid-cols-3 gap-3">
            {(
              [
                { id: 'mechanical', label: 'Mechanical', desc: 'Crisp tactile switch click' },
                { id: 'soft', label: 'Soft Tap', desc: 'Muted cushioned membrane' },
                { id: 'classic', label: 'Classic', desc: 'Bright retro snap' },
              ] as const
            ).map((style) => (
              <button
                key={style.id}
                type="button"
                onClick={() => {
                  patchSound({ soundStyle: style.id as SoundStyle });
                  if (activeSound.masterEnabled) {
                    soundEngine.unlock();
                    soundEngine.playPreviewStyle(style.id, activeSound.volume);
                  }
                }}
                className={`rounded-xl border p-3.5 text-left transition-colors ${
                  activeSound.soundStyle === style.id
                    ? 'border-indigo-500 bg-indigo-500/10'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="text-sm font-semibold">{style.label}</div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {style.desc}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Category Toggles */}
        <div className="grid sm:grid-cols-2 gap-3 pt-2">
          {[
            {
              key: 'typingEnabled' as const,
              label: 'Keystroke Typing Sounds',
              desc: 'Play switch sound on every character',
            },
            {
              key: 'correctCueEnabled' as const,
              label: 'Word / Space Confirmation Cue',
              desc: 'Subtle chime when completing words',
            },
            {
              key: 'errorCueEnabled' as const,
              label: 'Gentle Mistake Cue',
              desc: 'Soft wooden thud on wrong key',
            },
            {
              key: 'achievementCueEnabled' as const,
              label: 'Lesson & Achievement Fanfare',
              desc: 'Play completion & badge chimes',
            },
            {
              key: 'hapticsEnabled' as const,
              label: 'Mobile Haptic Feedback',
              desc: 'Tactile vibration on Android / phones',
            },
          ].map((item) => (
            <label
              key={item.key}
              className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 cursor-pointer"
            >
              <div>
                <div className="text-sm font-medium">{item.label}</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">{item.desc}</div>
              </div>
              <input
                type="checkbox"
                checked={activeSound[item.key]}
                onChange={(e) => patchSound({ [item.key]: e.target.checked })}
                className="h-4 w-4 accent-indigo-600 shrink-0"
              />
            </label>
          ))}
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => {
              soundEngine.unlock();
              soundEngine.playPreviewStyle(activeSound.soundStyle, activeSound.volume);
            }}
            className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Test Selected Sound
          </button>
        </div>
      </section>

      {/* Theme, Motion, & Goal */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#12172A] p-6 space-y-4">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
          Appearance & Accessibility
        </h2>

        <div className="grid sm:grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() =>
              onUpdateSettings({
                ...settings,
                theme: settings.theme === 'dark' ? 'light' : 'dark',
                updatedAt: new Date().toISOString(),
              })
            }
            className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 p-4 text-left hover:border-indigo-500"
          >
            <div>
              <div className="text-sm font-semibold">
                {settings.theme === 'dark' ? 'Dark Mode' : 'Light Mode'}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Click to switch theme
              </div>
            </div>
            {settings.theme === 'dark' ? (
              <Moon className="w-5 h-5 text-indigo-400" />
            ) : (
              <Sun className="w-5 h-5 text-amber-500" />
            )}
          </button>

          <label className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 p-4 cursor-pointer">
            <div>
              <div className="text-sm font-semibold">Reduced Motion</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Disable decorative robot & hover animations
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.reducedMotion}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  reducedMotion: e.target.checked,
                  decorativeEffects: !e.target.checked,
                  updatedAt: new Date().toISOString(),
                })
              }
              className="h-4 w-4 accent-indigo-600"
            />
          </label>
        </div>

        <div className="pt-2">
          <div className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-2">
            Daily Practice Goal
          </div>
          <div className="flex flex-wrap gap-2">
            {[5, 10, 15, 25, 40].map((mins) => (
              <button
                key={mins}
                type="button"
                onClick={() => onUpdateDailyGoal(mins)}
                className={`px-4 py-2 rounded-xl border text-xs font-mono font-semibold ${
                  profile.dailyGoalMinutes === mins
                    ? 'border-indigo-500 bg-indigo-500/15 text-indigo-600 dark:text-indigo-300'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                {mins} min/day
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Danger Zone: Inline Confirm Modal */}
      <section className="rounded-2xl border border-rose-500/30 bg-white dark:bg-[#12172A] p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-rose-600 dark:text-rose-400">
            Reset Local Progress
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Clears local IndexedDB sessions, stars, and sound settings on this device.
          </p>
        </div>
        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-rose-500/40 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-500/10"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Reset Local Data
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={async () => {
                await onResetWorkspace();
                setConfirmReset(false);
              }}
              className="px-3.5 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-500"
            >
              Confirm Clear
            </button>
          </div>
        )}
      </section>
    </div>
  );
};
