import React from 'react';
import { getThumbForMobileChar } from '../data/curriculum.ts';

interface MobileThumbGuideProps {
  targetChar?: string;
  lessonTitle?: string;
}

export const MobileThumbGuide: React.FC<MobileThumbGuideProps> = ({ targetChar }) => {
  const activeThumb = targetChar ? getThumbForMobileChar(targetChar) : 'either-thumb';
  const displayChar = targetChar === ' ' ? 'Space' : targetChar || 'Ready';

  return (
    <div
      className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-100/90 dark:bg-[#101528] p-3.5"
      aria-label="Mobile two-thumb ergonomic guide"
    >
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
          Two-Thumb Split Zone
        </span>
        <span className="text-xs font-mono text-indigo-600 dark:text-indigo-300">
          Next: {displayChar}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div
          className={`rounded-xl border px-3 py-2.5 transition-colors ${
            activeThumb === 'left-thumb'
              ? 'border-indigo-500 bg-indigo-500/15 text-slate-900 dark:text-white'
              : 'border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-[#161C33] text-slate-500 dark:text-slate-400'
          }`}
        >
          <div className="text-xs font-semibold">Left Thumb</div>
          <div className="mt-1 font-mono text-[11px] tracking-wide">
            Q W E R T · A S D F G · Z X C V B
          </div>
        </div>

        <div
          className={`rounded-xl border px-3 py-2.5 transition-colors ${
            activeThumb === 'right-thumb'
              ? 'border-cyan-500 bg-cyan-500/15 text-slate-900 dark:text-white'
              : 'border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-[#161C33] text-slate-500 dark:text-slate-400'
          }`}
        >
          <div className="text-xs font-semibold">Right Thumb</div>
          <div className="mt-1 font-mono text-[11px] tracking-wide">
            Y U I O P · H J K L · N M , . Back
          </div>
        </div>
      </div>

      <div
        className={`mt-2 rounded-xl border px-3 py-2 text-center text-xs transition-colors ${
          activeThumb === 'either-thumb'
            ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-medium'
            : 'border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-[#161C33] text-slate-500 dark:text-slate-400'
        }`}
      >
        Spacebar — Tap cleanly with your dominant thumb
      </div>
    </div>
  );
};
