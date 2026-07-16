import { Hono } from 'hono';
import { context, redis, reddit } from '@devvit/web/server';
import { daysBetween, todayKey, UNLOCK_REPUTATION_TARGET } from '../../shared/daily';
import type {
  CompleteShiftRequest,
  CompleteShiftResponse,
  DecrementResponse,
  IncrementResponse,
  InitResponse,
  ProgressData,
  ProgressResponse,
} from '../../shared/api';

type ErrorResponse = {
  status: 'error';
  message: string;
};

export const api = new Hono();

const progressKey = (username: string) => `dreamlit:progress:${username}`;

const emptyProgress = (): ProgressData => ({
  bestScore: 0,
  visitStreak: 0,
  lastVisitDate: null,
  unlockedDecor: false,
});

const readProgress = async (username: string): Promise<ProgressData> => {
  const raw = await redis.get(progressKey(username));
  if (!raw) return emptyProgress();
  try {
    const parsed = JSON.parse(raw) as ProgressData;
    return {
      bestScore: parsed.bestScore ?? 0,
      visitStreak: parsed.visitStreak ?? 0,
      lastVisitDate: parsed.lastVisitDate ?? null,
      unlockedDecor: Boolean(parsed.unlockedDecor),
    };
  } catch {
    return emptyProgress();
  }
};

const writeProgress = async (username: string, progress: ProgressData) => {
  await redis.set(progressKey(username), JSON.stringify(progress));
};

api.get('/init', async (c) => {
  const { postId } = context;

  if (!postId) {
    console.error('API Init Error: postId not found in devvit context');
    return c.json<ErrorResponse>(
      {
        status: 'error',
        message: 'postId is required but missing from context',
      },
      400
    );
  }

  try {
    const [count, username] = await Promise.all([
      redis.get('count'),
      reddit.getCurrentUsername(),
    ]);

    return c.json<InitResponse>({
      type: 'init',
      postId: postId,
      count: count ? parseInt(count) : 0,
      username: username ?? 'anonymous',
    });
  } catch (error) {
    console.error(`API Init Error for post ${postId}:`, error);
    let errorMessage = 'Unknown error during initialization';
    if (error instanceof Error) {
      errorMessage = `Initialization failed: ${error.message}`;
    }
    return c.json<ErrorResponse>(
      { status: 'error', message: errorMessage },
      400
    );
  }
});

api.get('/progress', async (c) => {
  try {
    const username = (await reddit.getCurrentUsername()) ?? 'anonymous';
    const progress = await readProgress(username);
    return c.json<ProgressResponse>({
      type: 'progress',
      username,
      dateKey: todayKey(),
      progress,
    });
  } catch (error) {
    console.error('Progress fetch error', error);
    return c.json<ErrorResponse>(
      { status: 'error', message: 'Failed to load progress' },
      400
    );
  }
});

api.post('/progress/complete', async (c) => {
  try {
    const username = (await reddit.getCurrentUsername()) ?? 'anonymous';
    const body = (await c.req.json()) as CompleteShiftRequest;
    const dateKey = body.dateKey || todayKey();
    const prev = await readProgress(username);

    const score = Math.max(0, Math.floor(body.coins ?? 0));
    const reputation = Math.max(0, Math.floor(body.reputation ?? 0));
    const isNewBest = score > prev.bestScore;

    let visitStreak = prev.visitStreak;
    if (prev.lastVisitDate === dateKey) {
      // Same day replay — keep streak
    } else if (prev.lastVisitDate && daysBetween(prev.lastVisitDate, dateKey) === 1) {
      visitStreak = prev.visitStreak + 1;
    } else {
      visitStreak = 1;
    }

    const unlockedThisShift =
      !prev.unlockedDecor && reputation >= UNLOCK_REPUTATION_TARGET;

    const progress: ProgressData = {
      bestScore: Math.max(prev.bestScore, score),
      visitStreak,
      lastVisitDate: dateKey,
      unlockedDecor: prev.unlockedDecor || unlockedThisShift,
    };

    await writeProgress(username, progress);

    return c.json<CompleteShiftResponse>({
      type: 'complete',
      progress,
      isNewBest,
      unlockedThisShift,
    });
  } catch (error) {
    console.error('Progress complete error', error);
    return c.json<ErrorResponse>(
      { status: 'error', message: 'Failed to save progress' },
      400
    );
  }
});

api.post('/increment', async (c) => {
  const { postId } = context;
  if (!postId) {
    return c.json<ErrorResponse>(
      {
        status: 'error',
        message: 'postId is required',
      },
      400
    );
  }

  const count = await redis.incrBy('count', 1);
  return c.json<IncrementResponse>({
    count,
    postId,
    type: 'increment',
  });
});

api.post('/decrement', async (c) => {
  const { postId } = context;
  if (!postId) {
    return c.json<ErrorResponse>(
      {
        status: 'error',
        message: 'postId is required',
      },
      400
    );
  }

  const count = await redis.incrBy('count', -1);
  return c.json<DecrementResponse>({
    count,
    postId,
    type: 'decrement',
  });
});
