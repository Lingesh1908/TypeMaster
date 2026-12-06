import React from 'react';
import type { PracticeSessionRecord } from '../types/index.ts';

interface HistoryChartProps {
  sessions: PracticeSessionRecord[];
  metric: 'wpm' | 'accuracy';
  title: string;
}

export const SessionTrendChart: React.FC<HistoryChartProps> = ({
  sessions,
  metric,
  title,
}) => {
  const ordered = [...sessions]
    .sort((a, b) => Date.parse(a.completedAt) - Date.parse(b.completedAt))
    .slice(-14);

  if (ordered.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#12172A] p-5">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{title}</h3>
        <div className="mt-6 py-8 text-center text-xs text-slate-500 dark:text-slate-400">
          Complete a typing session to chart your real {metric === 'wpm' ? 'WPM speed' : 'accuracy'} trend.
        </div>
      </div>
    );
  }

  const values = ordered.map((s) => (metric === 'wpm' ? s.wpm : s.accuracy));
  const minVal = metric === 'accuracy' ? Math.max(50, Math.min(...values) - 5) : 0;
  const maxVal =
    metric === 'accuracy' ? 100 : Math.max(40, Math.ceil(Math.max(...values) * 1.15));
  const range = Math.max(1, maxVal - minVal);

  const width = 460;
  const height = 160;
  const padX = 28;
  const padY = 18;
  const usableW = width - padX * 2;
  const usableH = height - padY * 2;

  const points = values.map((v, i) => {
    const x =
      ordered.length === 1 ? width / 2 : padX + (i / (ordered.length - 1)) * usableW;
    const y = padY + usableH - ((v - minVal) / range) * usableH;
    return { x, y, val: v, label: ordered[i].lessonTitle };
  });

  const polyline = points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const strokeColor = metric === 'wpm' ? '#6366F1' : '#10B981';

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#12172A] p-5">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{title}</h3>
        <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
          Latest: {values[values.length - 1]}
          {metric === 'accuracy' ? '%' : ' WPM'}
        </span>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-40 overflow-visible"
        role="img"
        aria-label={`${title} chart showing ${ordered.length} recorded sessions`}
      >
        {/* Horizontal grid guidelines */}
        {[0, 0.5, 1].map((t) => {
          const y = padY + usableH * (1 - t);
          const tickVal = Math.round(minVal + range * t);
          return (
            <g key={t}>
              <line
                x1={padX}
                y1={y}
                x2={width - padX}
                y2={y}
                className="stroke-slate-200 dark:stroke-slate-800"
                strokeDasharray="3 3"
              />
              <text
                x={4}
                y={y + 4}
                className="fill-slate-400 dark:fill-slate-500 text-[10px] font-mono"
              >
                {tickVal}
              </text>
            </g>
          );
        })}

        {points.length > 1 && (
          <polyline
            fill="none"
            stroke={strokeColor}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={polyline}
          />
        )}

        {points.map((p, idx) => (
          <g key={idx}>
            <circle cx={p.x} cy={p.y} r="4" fill={strokeColor} />
            <title>
              {p.label}: {p.val}
              {metric === 'accuracy' ? '%' : ' WPM'}
            </title>
          </g>
        ))}
      </svg>
    </div>
  );
};

interface WeeklyActivityChartProps {
  data: Array<{ dayLabel: string; isoDate: string; minutes: number; sessions: number }>;
}

export const WeeklyActivityChart: React.FC<WeeklyActivityChartProps> = ({ data }) => {
  const maxSessions = Math.max(3, ...data.map((d) => d.sessions));

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#12172A] p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
          7-Day Practice Activity
        </h3>
        <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
          {data.reduce((s, d) => s + d.sessions, 0)} sessions
        </span>
      </div>

      <div
        className="grid grid-cols-7 gap-2 items-end h-32 pt-4"
        role="img"
        aria-label="Weekly typing practice sessions per day"
      >
        {data.map((d) => {
          const heightPct = d.sessions === 0 ? 6 : Math.max(16, (d.sessions / maxSessions) * 100);
          return (
            <div key={d.isoDate} className="flex flex-col items-center gap-1.5 h-full justify-end">
              <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {d.sessions > 0 ? d.sessions : ''}
              </span>
              <div
                className={`w-full max-w-[32px] rounded-t-lg transition-all ${
                  d.sessions > 0
                    ? 'bg-indigo-500 dark:bg-indigo-500'
                    : 'bg-slate-200 dark:bg-slate-800'
                }`}
                style={{ height: `${heightPct}%` }}
                title={`${d.isoDate}: ${d.sessions} sessions (${d.minutes} min)`}
              />
              <span className="text-[11px] text-slate-500 dark:text-slate-400">{d.dayLabel}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
