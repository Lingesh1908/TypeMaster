import type { IncomingMessage, ServerResponse } from 'node:http';
import { calculateXpAward } from '../src/lib/typingEngine.ts';
import { getLessonById } from '../src/data/curriculum.ts';

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Method not allowed' }));
    return;
  }

  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
  }

  try {
    const body = JSON.parse(raw || '{}') as {
      clientSessionId?: string;
      lessonId?: string;
      wpm?: number;
      accuracy?: number;
      passed?: boolean;
      isFirstCompletion?: boolean;
      streakDays?: number;
    };

    if (
      typeof body.clientSessionId !== 'string' ||
      typeof body.lessonId !== 'string' ||
      typeof body.wpm !== 'number' ||
      typeof body.accuracy !== 'number'
    ) {
      res.statusCode = 400;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: 'Invalid session payload' }));
      return;
    }

    const lesson = getLessonById(body.lessonId);
    const verifiedXp = calculateXpAward({
      baseXp: lesson ? lesson.xpReward : 65,
      passed: Boolean(body.passed),
      accuracy: Math.max(0, Math.min(100, body.accuracy)),
      wpm: Math.max(0, Math.min(300, body.wpm)),
      isFirstCompletion: Boolean(body.isFirstCompletion),
      streakDays: Math.max(0, Math.min(365, Number(body.streakDays || 0))),
    });

    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        clientSessionId: body.clientSessionId,
        verifiedXp,
        validatedAt: new Date().toISOString(),
      })
    );
  } catch {
    res.statusCode = 400;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Malformed JSON body' }));
  }
}
