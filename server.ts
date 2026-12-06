import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import { calculateXpAward } from './src/lib/typingEngine.ts';
import { getLessonById } from './src/data/curriculum.ts';

const app = express();
const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

app.use(express.json({ limit: '256kb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'typemaster',
    supabaseConfigured: Boolean(
      (process.env.VITE_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL) &&
        (process.env.VITE_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
    ),
    timestamp: new Date().toISOString(),
  });
});

/**
 * Deterministic server-side XP & session validation endpoint.
 * Prevents tampered client payloads from claiming arbitrary XP rewards.
 */
app.post('/api/validate-session', (req, res) => {
  const body = req.body as {
    clientSessionId?: string;
    lessonId?: string;
    wpm?: number;
    accuracy?: number;
    passed?: boolean;
    isFirstCompletion?: boolean;
    streakDays?: number;
  };

  if (
    !body ||
    typeof body.clientSessionId !== 'string' ||
    typeof body.lessonId !== 'string' ||
    typeof body.wpm !== 'number' ||
    typeof body.accuracy !== 'number'
  ) {
    res.status(400).json({ error: 'Invalid session payload' });
    return;
  }

  const lesson = getLessonById(body.lessonId);
  const baseXp = lesson ? lesson.xpReward : 65;
  const boundedAccuracy = Math.max(0, Math.min(100, body.accuracy));
  const boundedWpm = Math.max(0, Math.min(300, body.wpm));

  const verifiedXp = calculateXpAward({
    baseXp,
    passed: Boolean(body.passed),
    accuracy: boundedAccuracy,
    wpm: boundedWpm,
    isFirstCompletion: Boolean(body.isFirstCompletion),
    streakDays: Math.max(0, Math.min(365, Number(body.streakDays || 0))),
  });

  res.json({
    clientSessionId: body.clientSessionId,
    verifiedXp,
    validatedAt: new Date().toISOString(),
  });
});

async function startServer() {
  const httpServer = http.createServer(app);

  if (!isProduction) {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`TypeMaster server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
