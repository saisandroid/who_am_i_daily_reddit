import { Hono } from 'hono';
import { z } from 'zod';
import { context, reddit, redis } from '@devvit/web/server';
import type {
  ApiErrorResponse,
  DailyGameState,
  GuessResponse,
  PracticeListResponse,
  PracticePuzzleState,
  RevealClueResponse,
  ShareCommentResponse,
  SubscribeResponse,
  SuggestionResponse,
} from '../../shared/types/game';
import { buildShareableResultText } from '../../shared/utils/normalize';
import {
  checkRateLimit,
  getDailyProgress,
  getPlayerStatistics,
  hasSharedDailyComment,
  markSharedDailyComment,
  saveMysterySuggestion,
} from '../repositories/playerRepository';
import {
  getOrInitializeDailyState,
  revealNextDailyClue,
  revealNextPracticeClue,
  startOrGetPracticePuzzle,
  submitDailyGuess,
  submitPracticeGuess,
} from '../services/gameSessionService';
import {
  getDailyPuzzleForDateKey,
  getPracticePuzzleOptions,
  getUtcDateKey,
} from '../services/puzzleService';

const GuessBodySchema = z.object({
  guess: z
    .string()
    .trim()
    .min(1, 'Please enter a guess.')
    .max(120, 'Guess is too long.'),
});

const ShareCommentBodySchema = z.object({
  note: z.string().trim().max(240).optional(),
});

const PracticeStartBodySchema = z.object({
  puzzleId: z.string().trim().min(1).max(64),
  reset: z.boolean().optional(),
});

const PracticeClueBodySchema = z.object({
  puzzleId: z.string().trim().min(1).max(64),
});

const PracticeGuessBodySchema = z.object({
  puzzleId: z.string().trim().min(1).max(64),
  guess: z
    .string()
    .trim()
    .min(1, 'Please enter a guess.')
    .max(120, 'Guess is too long.'),
});

const SuggestionBodySchema = z.object({
  category: z.string().trim().min(2).max(40),
  answer: z.string().trim().min(2, 'Enter the mystery subject.').max(80),
  sampleClue: z.string().trim().min(10, 'Write a short sample clue.').max(220),
});

type AuthenticatedIdentity = {
  userId: string;
  username: string;
  snoovatarUrl?: string | undefined;
  isAuthenticated: boolean;
  postId: string;
  subredditName: string;
};

const resolveIdentity = async (): Promise<
  { ok: true; identity: AuthenticatedIdentity } | { ok: false; message: string; status: 400 | 401 }
> => {
  const { postId, userId, subredditName } = context;
  if (!postId) {
    return {
      ok: false,
      message: 'postId is missing from Reddit request context.',
      status: 400,
    };
  }

  if (!userId) {
    return {
      ok: false,
      message: 'Please sign in to Reddit to play Daily Mystery.',
      status: 401,
    };
  }

  let username = 'redditor';
  let snoovatarUrl: string | undefined;
  try {
    const fetched = await reddit.getCurrentUsername();
    if (fetched) {
      username = fetched;
      snoovatarUrl = await reddit.getSnoovatarUrl(fetched).catch(() => undefined);
    }
  } catch {
    // Fall back gracefully if username lookup is unavailable
  }

  return {
    ok: true,
    identity: {
      userId,
      username,
      snoovatarUrl,
      isAuthenticated: true,
      postId,
      subredditName: subredditName ?? 'reddit',
    },
  };
};

const toPostThingId = (postId: string): `t3_${string}` => {
  if (postId.startsWith('t3_')) {
    return `t3_${postId.slice(3)}`;
  }
  return `t3_${postId}`;
};

export const api = new Hono();

api.get('/daily', async (c) => {
  const auth = await resolveIdentity();
  if (!auth.ok) {
    return c.json<ApiErrorResponse>(
      { status: 'error', message: auth.message },
      auth.status
    );
  }

  try {
    const dateKey = getUtcDateKey();
    const state = await getOrInitializeDailyState(redis, {
      ...auth.identity,
      dateKey,
    });
    return c.json<DailyGameState>(state, 200);
  } catch (error) {
    console.error('Error loading daily mystery:', error);
    return c.json<ApiErrorResponse>(
      { status: 'error', message: 'Failed to load today’s mystery.' },
      500
    );
  }
});

api.post('/daily/reveal-clue', async (c) => {
  const auth = await resolveIdentity();
  if (!auth.ok) {
    return c.json<ApiErrorResponse>(
      { status: 'error', message: auth.message },
      auth.status
    );
  }

  const allowed = await checkRateLimit(
    redis,
    auth.identity.userId,
    'reveal-clue'
  );
  if (!allowed) {
    return c.json<ApiErrorResponse>(
      { status: 'error', message: 'Too many requests. Please slow down.' },
      429
    );
  }

  try {
    const dateKey = getUtcDateKey();
    const response = await revealNextDailyClue(
      redis,
      auth.identity.userId,
      dateKey
    );
    return c.json<RevealClueResponse>(response, 200);
  } catch (error) {
    console.error('Error revealing clue:', error);
    return c.json<ApiErrorResponse>(
      { status: 'error', message: 'Failed to reveal the next clue.' },
      500
    );
  }
});

api.post('/daily/guess', async (c) => {
  const auth = await resolveIdentity();
  if (!auth.ok) {
    return c.json<ApiErrorResponse>(
      { status: 'error', message: auth.message },
      auth.status
    );
  }

  const allowed = await checkRateLimit(redis, auth.identity.userId, 'guess');
  if (!allowed) {
    return c.json<ApiErrorResponse>(
      { status: 'error', message: 'Too many guesses too quickly. Wait a moment.' },
      429
    );
  }

  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json<ApiErrorResponse>(
      { status: 'error', message: 'Invalid JSON request body.' },
      400
    );
  }

  const parsed = GuessBodySchema.safeParse(body);
  if (!parsed.success) {
    const firstError = parsed.error.issues[0]?.message ?? 'Invalid guess.';
    return c.json<ApiErrorResponse>(
      { status: 'error', message: firstError },
      400
    );
  }

  try {
    const dateKey = getUtcDateKey();
    const response = await submitDailyGuess(
      redis,
      auth.identity.userId,
      dateKey,
      parsed.data.guess,
      auth.identity.username
    );
    return c.json<GuessResponse>(response, 200);
  } catch (error) {
    console.error('Error submitting guess:', error);
    return c.json<ApiErrorResponse>(
      { status: 'error', message: 'Could not evaluate your guess.' },
      500
    );
  }
});

api.post('/daily/share-comment', async (c) => {
  const auth = await resolveIdentity();
  if (!auth.ok) {
    return c.json<ApiErrorResponse>(
      { status: 'error', message: auth.message },
      auth.status
    );
  }

  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    body = {};
  }

  const parsed = ShareCommentBodySchema.safeParse(body);
  if (!parsed.success) {
    return c.json<ApiErrorResponse>(
      { status: 'error', message: 'Note must be 240 characters or fewer.' },
      400
    );
  }

  const dateKey = getUtcDateKey();
  const [progress, stats, alreadyShared] = await Promise.all([
    getDailyProgress(redis, auth.identity.userId, dateKey),
    getPlayerStatistics(redis, auth.identity.userId),
    hasSharedDailyComment(
      redis,
      auth.identity.userId,
      dateKey,
      auth.identity.postId
    ),
  ]);

  if (!progress || !progress.completed) {
    return c.json<ApiErrorResponse>(
      {
        status: 'error',
        message: 'Finish today’s mystery before sharing your result.',
      },
      400
    );
  }

  if (alreadyShared) {
    return c.json<ShareCommentResponse>(
      {
        shared: true,
        message: 'You already shared your result in the comments today!',
      },
      200
    );
  }

  const puzzle = getDailyPuzzleForDateKey(dateKey);
  const commentText = buildShareableResultText({
    puzzleNumber: puzzle.puzzleNumber,
    dateKey,
    solved: progress.solved,
    score: progress.score,
    cluesUsed: progress.revealedClueCount,
    guessesUsed: progress.guessesUsed,
    streak: stats.currentStreak,
    note: parsed.data.note,
  });

  try {
    const comment = await reddit.submitComment({
      id: toPostThingId(auth.identity.postId),
      text: commentText,
      runAs: 'USER',
    });
    await markSharedDailyComment(
      redis,
      auth.identity.userId,
      dateKey,
      auth.identity.postId
    );
    return c.json<ShareCommentResponse>(
      {
        shared: true,
        commentId: comment.id,
        message: 'Result posted to the comments!',
      },
      200
    );
  } catch (error) {
    console.error('Error submitting share comment:', error);
    return c.json<ApiErrorResponse>(
      {
        status: 'error',
        message:
          'Could not post comment directly. Use "Copy Result" to paste it in the thread!',
      },
      403
    );
  }
});

api.post('/daily/subscribe', async (c) => {
  const auth = await resolveIdentity();
  if (!auth.ok) {
    return c.json<ApiErrorResponse>(
      { status: 'error', message: auth.message },
      auth.status
    );
  }

  try {
    await reddit.subscribeToCurrentSubreddit();
    return c.json<SubscribeResponse>(
      {
        subscribed: true,
        message: `Joined r/${auth.identity.subredditName}! See you tomorrow for the next mystery.`,
      },
      200
    );
  } catch (error) {
    console.error('Error subscribing to subreddit:', error);
    return c.json<ApiErrorResponse>(
      {
        status: 'error',
        message: `Tap Join on r/${auth.identity.subredditName} to catch tomorrow’s mystery!`,
      },
      403
    );
  }
});

api.post('/suggestions', async (c) => {
  const auth = await resolveIdentity();
  if (!auth.ok) {
    return c.json<ApiErrorResponse>(
      { status: 'error', message: auth.message },
      auth.status
    );
  }

  const allowed = await checkRateLimit(
    redis,
    auth.identity.userId,
    'suggestion',
    3,
    60
  );
  if (!allowed) {
    return c.json<ApiErrorResponse>(
      { status: 'error', message: 'You just pitched a mystery — try again in a minute!' },
      429
    );
  }

  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json<ApiErrorResponse>(
      { status: 'error', message: 'Invalid request body.' },
      400
    );
  }

  const parsed = SuggestionBodySchema.safeParse(body);
  if (!parsed.success) {
    const firstError = parsed.error.issues[0]?.message ?? 'Invalid suggestion.';
    return c.json<ApiErrorResponse>(
      { status: 'error', message: firstError },
      400
    );
  }

  try {
    await saveMysterySuggestion(
      redis,
      auth.identity.userId,
      auth.identity.username,
      parsed.data.category,
      parsed.data.answer,
      parsed.data.sampleClue
    );
    return c.json<SuggestionResponse>(
      {
        accepted: true,
        message: 'Mystery pitched! Thanks for helping shape future daily cases.',
      },
      200
    );
  } catch (error) {
    console.error('Error saving suggestion:', error);
    return c.json<ApiErrorResponse>(
      { status: 'error', message: 'Could not save your mystery pitch.' },
      500
    );
  }
});

// ---------------- Practice Mode Endpoints ----------------

api.get('/practice/list', async (c) => {
  const auth = await resolveIdentity();
  if (!auth.ok) {
    return c.json<ApiErrorResponse>(
      { status: 'error', message: auth.message },
      auth.status
    );
  }

  const dateKey = getUtcDateKey();
  return c.json<PracticeListResponse>(
    { puzzles: getPracticePuzzleOptions(dateKey) },
    200
  );
});

api.post('/practice/start', async (c) => {
  const auth = await resolveIdentity();
  if (!auth.ok) {
    return c.json<ApiErrorResponse>(
      { status: 'error', message: auth.message },
      auth.status
    );
  }

  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json<ApiErrorResponse>(
      { status: 'error', message: 'Invalid JSON request body.' },
      400
    );
  }

  const parsed = PracticeStartBodySchema.safeParse(body);
  if (!parsed.success) {
    return c.json<ApiErrorResponse>(
      { status: 'error', message: 'Invalid practice puzzle ID.' },
      400
    );
  }

  const todayPuzzle = getDailyPuzzleForDateKey(getUtcDateKey());
  if (parsed.data.puzzleId === todayPuzzle.id) {
    return c.json<ApiErrorResponse>(
      {
        status: 'error',
        message: 'Today’s mystery is only playable in Daily Mode.',
      },
      400
    );
  }

  const state = await startOrGetPracticePuzzle(
    redis,
    auth.identity.userId,
    parsed.data.puzzleId,
    Boolean(parsed.data.reset)
  );

  if (!state) {
    return c.json<ApiErrorResponse>(
      { status: 'error', message: 'Practice puzzle not found.' },
      404
    );
  }

  return c.json<PracticePuzzleState>(state, 200);
});

api.post('/practice/reveal-clue', async (c) => {
  const auth = await resolveIdentity();
  if (!auth.ok) {
    return c.json<ApiErrorResponse>(
      { status: 'error', message: auth.message },
      auth.status
    );
  }

  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json<ApiErrorResponse>(
      { status: 'error', message: 'Invalid JSON request body.' },
      400
    );
  }

  const parsed = PracticeClueBodySchema.safeParse(body);
  if (!parsed.success) {
    return c.json<ApiErrorResponse>(
      { status: 'error', message: 'Invalid practice puzzle ID.' },
      400
    );
  }

  const state = await revealNextPracticeClue(
    redis,
    auth.identity.userId,
    parsed.data.puzzleId
  );

  if (!state) {
    return c.json<ApiErrorResponse>(
      { status: 'error', message: 'Practice puzzle not found.' },
      404
    );
  }

  return c.json<PracticePuzzleState>(state, 200);
});

api.post('/practice/guess', async (c) => {
  const auth = await resolveIdentity();
  if (!auth.ok) {
    return c.json<ApiErrorResponse>(
      { status: 'error', message: auth.message },
      auth.status
    );
  }

  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json<ApiErrorResponse>(
      { status: 'error', message: 'Invalid JSON request body.' },
      400
    );
  }

  const parsed = PracticeGuessBodySchema.safeParse(body);
  if (!parsed.success) {
    const firstError = parsed.error.issues[0]?.message ?? 'Invalid guess.';
    return c.json<ApiErrorResponse>(
      { status: 'error', message: firstError },
      400
    );
  }

  const result = await submitPracticeGuess(
    redis,
    auth.identity.userId,
    parsed.data.puzzleId,
    parsed.data.guess
  );

  if (!result) {
    return c.json<ApiErrorResponse>(
      { status: 'error', message: 'Practice puzzle not found.' },
      404
    );
  }

  return c.json(result, 200);
});
