import React from 'react';
import { motion } from 'motion/react';
import type { CoachMood } from '../types/index.ts';

interface RobotCoachProps {
  mood: CoachMood;
  message?: string;
  compact?: boolean;
  reducedMotion?: boolean;
}

const MOOD_COLORS: Record<CoachMood, { eye: string; antenna: string; label: string }> = {
  idle: { eye: '#6366F1', antenna: '#22D3EE', label: 'Ready' },
  happy: { eye: '#10B981', antenna: '#34D399', label: 'Great rhythm' },
  encouraging: { eye: '#8B5CF6', antenna: '#A78BFA', label: 'Focus cue' },
  correcting: { eye: '#F59E0B', antenna: '#FBBF24', label: 'Technique tip' },
  celebrating: { eye: '#22D3EE', antenna: '#10B981', label: 'Milestone!' },
  thinking: { eye: '#38BDF8', antenna: '#818CF8', label: 'Pacing tip' },
};

export const RobotCoach: React.FC<RobotCoachProps> = ({
  mood,
  message,
  compact = false,
  reducedMotion = false,
}) => {
  const palette = MOOD_COLORS[mood];
  const floatAnimation = reducedMotion
    ? {}
    : mood === 'celebrating'
    ? { y: [0, -6, 0], rotate: [0, -2, 2, 0] }
    : { y: [0, -3, 0] };

  return (
    <div
      className={`flex items-center gap-4 ${compact ? 'py-2' : 'p-4 rounded-2xl bg-slate-100/80 dark:bg-[#12172A] border border-slate-200 dark:border-slate-800/80'}`}
      aria-live="polite"
    >
      <motion.div
        animate={floatAnimation}
        transition={{
          duration: mood === 'celebrating' ? 0.9 : 3.2,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className="shrink-0"
      >
        <svg
          width={compact ? 52 : 68}
          height={compact ? 52 : 68}
          viewBox="0 0 80 80"
          fill="none"
          aria-hidden="true"
        >
          {/* Antenna */}
          <line x1="40" y1="10" x2="40" y2="20" stroke="#64748B" strokeWidth="3" strokeLinecap="round" />
          <circle cx="40" cy="8" r="4.5" fill={palette.antenna} />
          {/* Head shell */}
          <rect
            x="16"
            y="20"
            width="48"
            height="38"
            rx="12"
            className="fill-slate-800 dark:fill-[#1A2038] stroke-indigo-500/70"
            strokeWidth="2.5"
          />
          {/* Visor screen */}
          <rect x="22" y="27" width="36" height="22" rx="7" fill="#0B0E1A" />
          {/* Eyes based on mood */}
          {mood === 'happy' || mood === 'celebrating' ? (
            <>
              <path
                d="M28 38 Q32 33 36 38"
                stroke={palette.eye}
                strokeWidth="3"
                strokeLinecap="round"
                fill="none"
              />
              <path
                d="M44 38 Q48 33 52 38"
                stroke={palette.eye}
                strokeWidth="3"
                strokeLinecap="round"
                fill="none"
              />
            </>
          ) : mood === 'correcting' ? (
            <>
              <circle cx="32" cy="37" r="3.5" fill={palette.eye} />
              <rect x="44" y="35.5" width="8" height="3" rx="1.5" fill={palette.eye} />
            </>
          ) : (
            <>
              <rect x="29" y="34" width="6" height="7" rx="3" fill={palette.eye} />
              <rect x="45" y="34" width="6" height="7" rx="3" fill={palette.eye} />
            </>
          )}
          {/* Mouth / expression bar */}
          {mood === 'celebrating' || mood === 'happy' ? (
            <path
              d="M34 43 Q40 47 46 43"
              stroke={palette.eye}
              strokeWidth="2.2"
              strokeLinecap="round"
              fill="none"
            />
          ) : (
            <line x1="35" y1="44" x2="45" y2="44" stroke="#64748B" strokeWidth="2.2" strokeLinecap="round" />
          )}
          {/* Base shoulders */}
          <rect
            x="24"
            y="60"
            width="32"
            height="12"
            rx="6"
            className="fill-slate-700 dark:fill-slate-800 stroke-slate-600"
            strokeWidth="1.5"
          />
          <rect x="33" y="64" width="14" height="4" rx="2" fill={palette.eye} opacity="0.85" />
        </svg>
      </motion.div>

      {message && (
        <div className="min-w-0 flex-1">
          <div className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
            Coach Byte · {palette.label}
          </div>
          <p className="mt-0.5 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
            {message}
          </p>
        </div>
      )}
    </div>
  );
};
