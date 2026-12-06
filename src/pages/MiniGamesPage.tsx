import React, { useEffect, useRef, useState } from 'react';
import { Play, RotateCcw, Trophy, Zap } from 'lucide-react';
import { soundEngine } from '../lib/soundEngine.ts';
import type { CourseTrack, DeviceSoundProfile, MiniGameRecord } from '../types/index.ts';

interface MiniGamesPageProps {
  miniGames: Record<'cascade' | 'rhythm', MiniGameRecord>;
  soundProfile: DeviceSoundProfile;
  activeCourse: CourseTrack;
  onSaveGameResult: (
    gameId: 'cascade' | 'rhythm',
    score: number,
    wpm: number,
    combo: number
  ) => void;
}

const WORD_POOL = [
  'home', 'flow', 'type', 'calm', 'fast', 'ring', 'hand', 'thumb', 'shift', 'space',
  'focus', 'swift', 'clean', 'pulse', 'spark', 'craft', 'learn', 'reach', 'skill', 'index',
  'steady', 'rhythm', 'signal', 'anchor', 'mobile', 'laptop', 'cursor', 'matrix',
];

interface FallingWord {
  id: number;
  word: string;
  xPercent: number;
  yPercent: number;
  speed: number;
}

export const MiniGamesPage: React.FC<MiniGamesPageProps> = ({
  miniGames,
  soundProfile,
  activeCourse,
  onSaveGameResult,
}) => {
  const [selectedGame, setSelectedGame] = useState<'cascade' | 'rhythm'>('cascade');

  // Keystroke Cascade state
  const [cascadeRunning, setCascadeRunning] = useState(false);
  const [cascadeOver, setCascadeOver] = useState(false);
  const [words, setWords] = useState<FallingWord[]>([]);
  const [cascadeInput, setCascadeInput] = useState('');
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [lives, setLives] = useState(3);
  const [clearedCount, setClearedCount] = useState(0);
  const cascadeStartRef = useRef<number>(0);
  const nextIdRef = useRef(1);

  // Rhythm Pulse Sprint state
  const [rhythmRunning, setRhythmRunning] = useState(false);
  const [rhythmQueue, setRhythmQueue] = useState<string[]>([]);
  const [rhythmIdx, setRhythmIdx] = useState(0);
  const [rhythmTyped, setRhythmTyped] = useState('');
  const [rhythmScore, setRhythmScore] = useState(0);
  const [rhythmCombo, setRhythmCombo] = useState(0);
  const [rhythmMaxCombo, setRhythmMaxCombo] = useState(0);
  const [rhythmTimeLeft, setRhythmTimeLeft] = useState(30);
  const lastWordClearedAtRef = useRef<number>(0);

  const startCascade = () => {
    soundEngine.unlock();
    setCascadeRunning(true);
    setCascadeOver(false);
    setWords([
      {
        id: nextIdRef.current++,
        word: WORD_POOL[Math.floor(Math.random() * WORD_POOL.length)],
        xPercent: 20 + Math.random() * 60,
        yPercent: 6,
        speed: 0.45,
      },
    ]);
    setCascadeInput('');
    setScore(0);
    setCombo(0);
    setBestCombo(0);
    setLives(3);
    setClearedCount(0);
    cascadeStartRef.current = Date.now();
  };

  useEffect(() => {
    if (!cascadeRunning) return;

    const tick = window.setInterval(() => {
      setWords((prev) => {
        let lostLife = 0;
        const moved: FallingWord[] = [];
        for (const w of prev) {
          const nextY = w.yPercent + w.speed;
          if (nextY >= 92) {
            lostLife++;
          } else {
            moved.push({ ...w, yPercent: nextY });
          }
        }

        if (lostLife > 0) {
          setCombo(0);
          setLives((l) => {
            const nextL = Math.max(0, l - lostLife);
            if (nextL === 0) {
              setCascadeRunning(false);
              setCascadeOver(true);
            }
            return nextL;
          });
        }

        if (moved.length < 4 && Math.random() < 0.08) {
          moved.push({
            id: nextIdRef.current++,
            word: WORD_POOL[Math.floor(Math.random() * WORD_POOL.length)],
            xPercent: 14 + Math.random() * 72,
            yPercent: 4,
            speed: 0.42 + Math.min(0.45, clearedCount * 0.015),
          });
        }
        return moved;
      });
    }, 60);

    return () => window.clearInterval(tick);
  }, [cascadeRunning, clearedCount]);

  useEffect(() => {
    if (cascadeOver && score > 0) {
      const mins = Math.max(0.1, (Date.now() - cascadeStartRef.current) / 60000);
      const wpm = Math.round((clearedCount * 5) / 5 / mins);
      onSaveGameResult('cascade', score, wpm, bestCombo);
    }
  }, [cascadeOver, score, clearedCount, bestCombo, onSaveGameResult]);

  const handleCascadeInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.trim().toLowerCase();
    setCascadeInput(e.target.value);
    soundEngine.playKeystroke(soundProfile, { correct: true, track: activeCourse });

    const matched = words.find((w) => w.word === val);
    if (matched) {
      setWords((prev) => prev.filter((w) => w.id !== matched.id));
      setCascadeInput('');
      const nextCombo = combo + 1;
      setCombo(nextCombo);
      setBestCombo((b) => Math.max(b, nextCombo));
      setClearedCount((c) => c + 1);
      setScore((s) => s + matched.word.length * 10 + nextCombo * 5);
      soundEngine.playKeystroke(soundProfile, {
        correct: true,
        isSpace: true,
        track: activeCourse,
      });
    }
  };

  // Rhythm Pulse Sprint
  const startRhythm = () => {
    soundEngine.unlock();
    const list = Array.from({ length: 40 }, () => WORD_POOL[Math.floor(Math.random() * WORD_POOL.length)]);
    setRhythmQueue(list);
    setRhythmIdx(0);
    setRhythmTyped('');
    setRhythmScore(0);
    setRhythmCombo(0);
    setRhythmMaxCombo(0);
    setRhythmTimeLeft(30);
    setRhythmRunning(true);
    lastWordClearedAtRef.current = Date.now();
  };

  useEffect(() => {
    if (!rhythmRunning) return;
    const timer = window.setInterval(() => {
      setRhythmTimeLeft((t) => {
        if (t <= 1) {
          setRhythmRunning(false);
          const wpm = Math.round((rhythmIdx * 5) / 5 / 0.5);
          if (rhythmScore > 0) {
            onSaveGameResult('rhythm', rhythmScore, wpm, rhythmMaxCombo);
          }
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [rhythmRunning, rhythmIdx, rhythmScore, rhythmMaxCombo, onSaveGameResult]);

  const handleRhythmChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!rhythmRunning) return;
    const val = e.target.value;
    const target = rhythmQueue[rhythmIdx] ?? '';
    soundEngine.playKeystroke(soundProfile, {
      correct: target.startsWith(val),
      track: activeCourse,
    });

    if (val.trim() === target) {
      const now = Date.now();
      const deltaMs = now - lastWordClearedAtRef.current;
      lastWordClearedAtRef.current = now;
      const inCadence = deltaMs >= 350 && deltaMs <= 2600;
      const nextCombo = inCadence ? rhythmCombo + 1 : 1;
      setRhythmCombo(nextCombo);
      setRhythmMaxCombo((m) => Math.max(m, nextCombo));
      setRhythmScore((s) => s + target.length * 12 + nextCombo * 8);
      setRhythmIdx((i) => i + 1);
      setRhythmTyped('');
    } else {
      setRhythmTyped(val);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-slate-900 dark:text-white">
            Typing Mini-Games
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-0.5">
            Sharpen reaction speed and steady cadence between structured lessons.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-200/80 dark:bg-[#12172A] border border-slate-300/60 dark:border-slate-800 self-start">
          <button
            type="button"
            onClick={() => setSelectedGame('cascade')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
              selectedGame === 'cascade'
                ? 'bg-white dark:bg-indigo-600 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Keystroke Cascade
          </button>
          <button
            type="button"
            onClick={() => setSelectedGame('rhythm')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
              selectedGame === 'rhythm'
                ? 'bg-white dark:bg-indigo-600 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Rhythm Pulse Sprint
          </button>
        </div>
      </div>

      {selectedGame === 'cascade' ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#12172A] p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-display font-bold">Keystroke Cascade</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Type falling words before they cross the baseline. Best score:{' '}
                <span className="font-mono font-semibold text-indigo-500">
                  {miniGames.cascade.highScore}
                </span>
              </p>
            </div>
            <div className="flex items-center gap-5 font-mono text-sm tabular-nums">
              <span>Score: {score}</span>
              <span>Combo: {combo}x</span>
              <span>Lives: {lives}</span>
            </div>
          </div>

          <div className="relative h-72 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-[#0B0E1A] overflow-hidden">
            {!cascadeRunning && !cascadeOver && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-4 text-center">
                <Trophy className="w-8 h-8 text-indigo-500" />
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Clear falling words to stack your combo multiplier.
                </p>
                <button
                  type="button"
                  onClick={startCascade}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-500"
                >
                  <Play className="w-4 h-4" />
                  Start Cascade
                </button>
              </div>
            )}

            {cascadeOver && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-4 text-center bg-slate-900/75 text-white">
                <div className="text-xl font-display font-bold">Round Complete</div>
                <div className="font-mono text-sm tabular-nums">
                  Final Score: {score} · Best Combo: {bestCombo}x · Words: {clearedCount}
                </div>
                <button
                  type="button"
                  onClick={startCascade}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-500"
                >
                  <RotateCcw className="w-4 h-4" />
                  Play Again
                </button>
              </div>
            )}

            {words.map((w) => (
              <div
                key={w.id}
                style={{
                  left: `${w.xPercent}%`,
                  top: `${w.yPercent}%`,
                  transform: 'translateX(-50%)',
                }}
                className="absolute px-3 py-1 rounded-lg bg-indigo-600 text-white font-mono text-sm font-semibold shadow-md"
              >
                {w.word}
              </div>
            ))}
          </div>

          <input
            type="text"
            disabled={!cascadeRunning}
            value={cascadeInput}
            onChange={handleCascadeInput}
            placeholder={cascadeRunning ? 'Type matching word...' : 'Press Start Cascade to play'}
            aria-label="Cascade word input"
            autoComplete="off"
            autoCapitalize="none"
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0E1A] px-4 py-3 text-base font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#12172A] p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-display font-bold">Rhythm Pulse Sprint (30s)</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Keep steady word intervals to build your cadence combo. Best score:{' '}
                <span className="font-mono font-semibold text-indigo-500">
                  {miniGames.rhythm.highScore}
                </span>
              </p>
            </div>
            <div className="flex items-center gap-5 font-mono text-sm tabular-nums">
              <span>Time: {rhythmTimeLeft}s</span>
              <span>Score: {rhythmScore}</span>
              <span>Combo: {rhythmCombo}x</span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-[#0B0E1A] p-8 text-center space-y-4">
            {rhythmRunning ? (
              <>
                <div className="text-3xl font-mono font-bold text-indigo-600 dark:text-indigo-400">
                  {rhythmQueue[rhythmIdx]}
                </div>
                <div className="text-xs font-mono text-slate-500">
                  Up next: {rhythmQueue[rhythmIdx + 1]} · {rhythmQueue[rhythmIdx + 2]}
                </div>
              </>
            ) : (
              <div className="space-y-3">
                <Zap className="w-8 h-8 text-indigo-500 mx-auto" />
                {rhythmTimeLeft === 0 && (
                  <div className="font-mono text-sm">
                    Final Score: {rhythmScore} · Max Combo: {rhythmMaxCombo}x
                  </div>
                )}
                <button
                  type="button"
                  onClick={startRhythm}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-500"
                >
                  <Play className="w-4 h-4" />
                  {rhythmTimeLeft === 0 ? 'Sprint Again' : 'Start 30s Sprint'}
                </button>
              </div>
            )}
          </div>

          <input
            type="text"
            disabled={!rhythmRunning}
            value={rhythmTyped}
            onChange={handleRhythmChange}
            placeholder={rhythmRunning ? 'Type the highlighted word...' : 'Press Start to sprint'}
            aria-label="Rhythm sprint input"
            autoComplete="off"
            autoCapitalize="none"
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0E1A] px-4 py-3 text-base font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      )}
    </div>
  );
};
