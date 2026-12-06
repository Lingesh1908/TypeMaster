import React from 'react';
import { KEYBOARD_ROWS, getFingerForKey } from '../data/curriculum.ts';
import type { FingerId } from '../types/index.ts';

interface DesktopVirtualKeyboardProps {
  targetChar?: string;
  highlightKeys?: string[];
  lastPressedKey?: string | null;
  lastKeyCorrect?: boolean | null;
  showFingerZones?: boolean;
}

const FINGER_COLORS: Record<FingerId, string> = {
  'left-pinky': 'border-b-rose-400/80',
  'left-ring': 'border-b-amber-400/80',
  'left-middle': 'border-b-emerald-400/80',
  'left-index': 'border-b-cyan-400/80',
  'right-index': 'border-b-sky-400/80',
  'right-middle': 'border-b-indigo-400/80',
  'right-ring': 'border-b-violet-400/80',
  'right-pinky': 'border-b-fuchsia-400/80',
  thumb: 'border-b-slate-400/80',
};

const FINGER_LABELS: Record<FingerId, string> = {
  'left-pinky': 'Left Pinky',
  'left-ring': 'Left Ring',
  'left-middle': 'Left Middle',
  'left-index': 'Left Index',
  'right-index': 'Right Index',
  'right-middle': 'Right Middle',
  'right-ring': 'Right Ring',
  'right-pinky': 'Right Pinky',
  thumb: 'Thumb',
};

const LEFT_HAND_CHARS = new Set('`12345qwertasdfgzxcvb~!@#$%'.split(''));

function needsShift(char: string | undefined): 'ShiftLeft' | 'ShiftRight' | null {
  if (!char || char.length !== 1) return null;
  const shiftedSymbols = new Set('~!@#$%^&*()_+{}|:"<>?');
  const isUpper = char >= 'A' && char <= 'Z';
  if (!isUpper && !shiftedSymbols.has(char)) return null;
  return LEFT_HAND_CHARS.has(char.toLowerCase()) ? 'ShiftRight' : 'ShiftLeft';
}

export const DesktopVirtualKeyboard: React.FC<DesktopVirtualKeyboardProps> = ({
  targetChar,
  highlightKeys = [],
  lastPressedKey,
  lastKeyCorrect,
  showFingerZones = true,
}) => {
  const normalizedTarget = targetChar === ' ' ? 'Space' : targetChar?.toLowerCase();
  const shiftNeeded = needsShift(targetChar);
  const highlightSet = new Set(highlightKeys.map((k) => (k === ' ' ? 'space' : k.toLowerCase())));
  const activeFinger = targetChar ? getFingerForKey(targetChar) : null;

  return (
    <div
      className="w-full select-none rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-100/90 dark:bg-[#101528] p-3 sm:p-4"
      aria-label="Interactive keyboard finger guide"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3 text-xs text-slate-600 dark:text-slate-400">
        <span>
          {targetChar ? (
            <>
              Next key:{' '}
              <strong className="font-mono text-slate-900 dark:text-white">
                {targetChar === ' ' ? 'Spacebar' : targetChar}
              </strong>
              {shiftNeeded && (
                <>
                  {' · '}Hold{' '}
                  <strong className="text-indigo-600 dark:text-indigo-300">
                    {shiftNeeded === 'ShiftLeft' ? 'Left Shift' : 'Right Shift'}
                  </strong>
                </>
              )}
            </>
          ) : (
            'Standard ANSI Layout · F & J tactile anchors'
          )}
        </span>
        {activeFinger && (
          <span className="font-medium text-indigo-600 dark:text-indigo-300">
            Recommended finger: {FINGER_LABELS[activeFinger]}
          </span>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        {KEYBOARD_ROWS.map((row, rIdx) => (
          <div key={rIdx} className="flex gap-1.5 w-full">
            {row.map((keyDef) => {
              const codeLower = keyDef.code.toLowerCase();
              const isTarget =
                normalizedTarget === codeLower ||
                (targetChar && keyDef.shiftLabel === targetChar) ||
                shiftNeeded === keyDef.code;

              const isHighlighted = highlightSet.has(codeLower);
              const isPressed =
                lastPressedKey &&
                (lastPressedKey.toLowerCase() === codeLower ||
                  (lastPressedKey === ' ' && codeLower === 'space'));

              let keyClasses =
                'bg-white dark:bg-[#1A213A] text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700/80';

              if (isTarget) {
                keyClasses =
                  'bg-indigo-600 text-white border-indigo-400 shadow-[0_0_16px_rgba(99,102,241,0.45)] -translate-y-0.5';
              } else if (isHighlighted) {
                keyClasses =
                  'bg-indigo-500/15 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-200 border-indigo-400/60';
              }

              if (isPressed && lastKeyCorrect === false) {
                keyClasses =
                  'bg-rose-600 text-white border-rose-400 translate-y-0.5';
              } else if (isPressed && lastKeyCorrect === true) {
                keyClasses =
                  'bg-emerald-600 text-white border-emerald-400 translate-y-0.5';
              }

              return (
                <div
                  key={keyDef.code}
                  style={{ flexGrow: keyDef.width ?? 1, flexBasis: 0 }}
                  className={`relative flex flex-col items-center justify-center h-9 sm:h-11 rounded-lg border text-xs sm:text-sm font-mono transition-all duration-100 ${keyClasses} ${
                    showFingerZones && !isTarget ? `border-b-2 ${FINGER_COLORS[keyDef.finger]}` : ''
                  }`}
                >
                  {keyDef.shiftLabel && (
                    <span className="text-[9px] leading-none opacity-60 mb-0.5">
                      {keyDef.shiftLabel}
                    </span>
                  )}
                  <span className="leading-none font-medium">{keyDef.label}</span>
                  {keyDef.homing && (
                    <span
                      className="absolute bottom-1 w-2.5 h-0.5 rounded-full bg-current opacity-70"
                      aria-hidden="true"
                    />
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>

      {showFingerZones && (
        <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
          <span>Pinky: Outer columns</span>
          <span aria-hidden="true">·</span>
          <span>Ring: W/S/X & O/L/.</span>
          <span aria-hidden="true">·</span>
          <span>Middle: E/D/C & I/K/,</span>
          <span aria-hidden="true">·</span>
          <span>Index: R-T/F-G/V-B & Y-U/H-J/N-M</span>
        </div>
      )}
    </div>
  );
};
