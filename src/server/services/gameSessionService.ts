import { MAX_CLUES, MAX_GUESSES } from '../../shared/constants/game';
import type {
  DailyGameState,
  GuessResponse,
  PlayerDailyProgress,
  PracticePuzzleState,
  RevealClueResponse,
} from '../../shared/types/game';
import {
  getCommunityStats,
  getDailyLeaderboard,
  getDailyProgress,
  getPlayerStatistics,
  getPracticeProgress,
  hasSharedDailyComment,
  recordCommunityCompletion,
  recordDailyLeaderboardEntry,
  saveDailyProgress,
  savePlayerStatistics,
  savePracticeProgress,
  type KeyValueStore,
  type PracticeProgressRecord,
} from '../repositories/playerRepository';
import {
  evaluateGuess,
  getDailyPuzzleForDateKey,
  getPuzzleById,
  getRevealedClues,
  toPublicPuzzleSummary,
  toRevealedAnswer,
} from './puzzleService';
import { calculateScore } from './scoringService';
import { applyDailyCompletionToStats } from './streakService';

const createInitialDailyProgress = (
  puzzleId: string,
  dateKey: string
): PlayerDailyProgress => ({
  puzzleId,
  dateKey,
  revealedClueCount: 1,
  guessesUsed: 0,
  wrongGuesses: [],
  completed: false,
  solved: false,
  score: 0,
});

const createInitialPracticeProgress = (
  puzzleId: string
): PracticeProgressRecord => ({
  puzzleId,
  revealedClueCount: 1,
  guessesUsed: 0,
  wrongGuesses: [],
  completed: false,
  solved: false,
  score: 0,
});

export type DailyStateContext = {
  userId: string;
  username: string;
  snoovatarUrl?: string | undefined;
  isAuthenticated: boolean;
  postId: string;
  subredditName: string;
  dateKey: string;
};

export const getOrInitializeDailyState = async (
  store: KeyValueStore,
  ctx: DailyStateContext
): Promise<DailyGameState> => {
  const puzzle = getDailyPuzzleForDateKey(ctx.dateKey);
  const [savedProgress, statistics, community, lb, commentShared] =
    await Promise.all([
      getDailyProgress(store, ctx.userId, ctx.dateKey),
      getPlayerStatistics(store, ctx.userId),
      getCommunityStats(store, ctx.dateKey),
      getDailyLeaderboard(store, ctx.dateKey, ctx.username),
      hasSharedDailyComment(store, ctx.userId, ctx.dateKey, ctx.postId),
    ]);

  const progress =
    savedProgress && savedProgress.puzzleId === puzzle.id
      ? savedProgress
      : createInitialDailyProgress(puzzle.id, ctx.dateKey);

  if (!savedProgress || savedProgress.puzzleId !== puzzle.id) {
    await saveDailyProgress(store, ctx.userId, progress);
  }

  return {
    username: ctx.username,
    snoovatarUrl: ctx.snoovatarUrl,
    isAuthenticated: ctx.isAuthenticated,
    postId: ctx.postId,
    subredditName: ctx.subredditName,
    puzzle: toPublicPuzzleSummary(puzzle, ctx.dateKey),
    revealedClues: getRevealedClues(puzzle, progress.revealedClueCount),
    progress,
    statistics,
    community,
    leaderboard: lb.entries,
    playerRank: lb.playerRank,
    reveal: progress.completed ? toRevealedAnswer(puzzle) : undefined,
    commentShared,
  };
};

export const revealNextDailyClue = async (
  store: KeyValueStore,
  userId: string,
  dateKey: string
): Promise<RevealClueResponse> => {
  const puzzle = getDailyPuzzleForDateKey(dateKey);
  const existing = await getDailyProgress(store, userId, dateKey);
  const progress =
    existing && existing.puzzleId === puzzle.id
      ? existing
      : createInitialDailyProgress(puzzle.id, dateKey);

  if (progress.completed || progress.revealedClueCount >= MAX_CLUES) {
    return {
      revealedClues: getRevealedClues(puzzle, progress.revealedClueCount),
      progress,
    };
  }

  const updated: PlayerDailyProgress = {
    ...progress,
    revealedClueCount: Math.min(MAX_CLUES, progress.revealedClueCount + 1),
  };

  await saveDailyProgress(store, userId, updated);

  return {
    revealedClues: getRevealedClues(puzzle, updated.revealedClueCount),
    progress: updated,
  };
};

export const submitDailyGuess = async (
  store: KeyValueStore,
  userId: string,
  dateKey: string,
  rawGuess: string,
  username = 'redditor'
): Promise<GuessResponse> => {
  const puzzle = getDailyPuzzleForDateKey(dateKey);
  const [existing, currentStats, currentCommunity, currentLb] =
    await Promise.all([
      getDailyProgress(store, userId, dateKey),
      getPlayerStatistics(store, userId),
      getCommunityStats(store, dateKey),
      getDailyLeaderboard(store, dateKey, username),
    ]);

  const progress =
    existing && existing.puzzleId === puzzle.id
      ? existing
      : createInitialDailyProgress(puzzle.id, dateKey);

  // Prevent replaying or re-scoring an already completed daily puzzle
  if (progress.completed) {
    return {
      correct: progress.solved,
      message: "You've already completed today's mystery.",
      progress,
      revealedClues: getRevealedClues(puzzle, progress.revealedClueCount),
      statistics: currentStats,
      community: currentCommunity,
      leaderboard: currentLb.entries,
      playerRank: currentLb.playerRank,
      reveal: toRevealedAnswer(puzzle),
    };
  }

  const trimmedGuess = rawGuess.trim();
  const evaluation = evaluateGuess(puzzle, trimmedGuess);
  const matched = evaluation === 'exact' || evaluation === 'typo_match';
  const nextGuessesUsed = progress.guessesUsed + 1;

  if (matched) {
    const score = calculateScore({
      solved: true,
      cluesRevealed: progress.revealedClueCount,
      wrongGuesses: progress.wrongGuesses.length,
    });

    const completedProgress: PlayerDailyProgress = {
      ...progress,
      guessesUsed: nextGuessesUsed,
      completed: true,
      solved: true,
      score,
      completedAt: Date.now(),
    };

    const nextStats = applyDailyCompletionToStats({
      current: currentStats,
      dateKey,
      solved: true,
      score,
    });

    await Promise.all([
      saveDailyProgress(store, userId, completedProgress),
      savePlayerStatistics(store, userId, nextStats),
      recordDailyLeaderboardEntry(
        store,
        dateKey,
        username,
        score,
        completedProgress.revealedClueCount
      ),
    ]);

    const [nextCommunity, nextLb] = await Promise.all([
      recordCommunityCompletion(
        store,
        dateKey,
        true,
        score,
        completedProgress.revealedClueCount
      ),
      getDailyLeaderboard(store, dateKey, username),
    ]);

    return {
      correct: true,
      message:
        evaluation === 'typo_match'
          ? 'Close enough on the spelling — you solved today’s mystery!'
          : "You solved today's mystery!",
      progress: completedProgress,
      revealedClues: getRevealedClues(
        puzzle,
        completedProgress.revealedClueCount
      ),
      statistics: nextStats,
      community: nextCommunity,
      leaderboard: nextLb.entries,
      playerRank: nextLb.playerRank,
      reveal: toRevealedAnswer(puzzle),
    };
  }

  const nextWrongGuesses = [...progress.wrongGuesses, trimmedGuess];
  const outOfGuesses = nextGuessesUsed >= MAX_GUESSES;

  if (outOfGuesses) {
    const failedProgress: PlayerDailyProgress = {
      ...progress,
      guessesUsed: nextGuessesUsed,
      wrongGuesses: nextWrongGuesses,
      completed: true,
      solved: false,
      score: 0,
      completedAt: Date.now(),
    };

    const nextStats = applyDailyCompletionToStats({
      current: currentStats,
      dateKey,
      solved: false,
      score: 0,
    });

    await Promise.all([
      saveDailyProgress(store, userId, failedProgress),
      savePlayerStatistics(store, userId, nextStats),
    ]);

    const nextCommunity = await recordCommunityCompletion(
      store,
      dateKey,
      false,
      0,
      MAX_CLUES
    );

    return {
      correct: false,
      message: 'Out of guesses! Here is today’s mystery revealed.',
      progress: failedProgress,
      revealedClues: getRevealedClues(puzzle, MAX_CLUES),
      statistics: nextStats,
      community: nextCommunity,
      leaderboard: currentLb.entries,
      playerRank: currentLb.playerRank,
      reveal: toRevealedAnswer(puzzle),
    };
  }

  const remaining = MAX_GUESSES - nextGuessesUsed;
  const updatedProgress: PlayerDailyProgress = {
    ...progress,
    guessesUsed: nextGuessesUsed,
    wrongGuesses: nextWrongGuesses,
  };

  await saveDailyProgress(store, userId, updatedProgress);

  const isClose = evaluation === 'close';
  return {
    correct: false,
    closeGuess: isClose,
    message: isClose
      ? `🔥 So close! Check your spelling or narrow it down. ${remaining} ${remaining === 1 ? 'guess' : 'guesses'} remaining.`
      : `Not quite! Think again. ${remaining} ${remaining === 1 ? 'guess' : 'guesses'} remaining.`,
    progress: updatedProgress,
    revealedClues: getRevealedClues(puzzle, updatedProgress.revealedClueCount),
    statistics: currentStats,
    community: currentCommunity,
    leaderboard: currentLb.entries,
    playerRank: currentLb.playerRank,
  };
};

// ---------------- Practice Mode (never touches daily scores or streaks) ----------------

const toPracticeState = (
  puzzleId: string,
  record: PracticeProgressRecord
): PracticePuzzleState | undefined => {
  const puzzle = getPuzzleById(puzzleId);
  if (!puzzle) {
    return undefined;
  }

  return {
    puzzle: {
      id: puzzle.id,
      puzzleNumber: puzzle.puzzleNumber,
      category: puzzle.category,
      difficulty: puzzle.difficulty,
      visualKey: puzzle.visualKey,
    },
    revealedClues: getRevealedClues(
      puzzle,
      record.completed && !record.solved ? MAX_CLUES : record.revealedClueCount
    ),
    revealedClueCount: record.revealedClueCount,
    guessesUsed: record.guessesUsed,
    wrongGuesses: record.wrongGuesses,
    completed: record.completed,
    solved: record.solved,
    score: record.score,
    reveal: record.completed ? toRevealedAnswer(puzzle) : undefined,
  };
};

export const startOrGetPracticePuzzle = async (
  store: KeyValueStore,
  userId: string,
  puzzleId: string,
  reset: boolean
): Promise<PracticePuzzleState | undefined> => {
  const puzzle = getPuzzleById(puzzleId);
  if (!puzzle) {
    return undefined;
  }

  const existing = reset
    ? undefined
    : await getPracticeProgress(store, userId, puzzleId);
  const record = existing ?? createInitialPracticeProgress(puzzleId);

  if (!existing || reset) {
    await savePracticeProgress(store, userId, record);
  }

  return toPracticeState(puzzleId, record);
};

export const revealNextPracticeClue = async (
  store: KeyValueStore,
  userId: string,
  puzzleId: string
): Promise<PracticePuzzleState | undefined> => {
  const puzzle = getPuzzleById(puzzleId);
  if (!puzzle) {
    return undefined;
  }

  const existing =
    (await getPracticeProgress(store, userId, puzzleId)) ??
    createInitialPracticeProgress(puzzleId);

  if (!existing.completed && existing.revealedClueCount < MAX_CLUES) {
    const updated: PracticeProgressRecord = {
      ...existing,
      revealedClueCount: Math.min(MAX_CLUES, existing.revealedClueCount + 1),
    };
    await savePracticeProgress(store, userId, updated);
    return toPracticeState(puzzleId, updated);
  }

  return toPracticeState(puzzleId, existing);
};

export const submitPracticeGuess = async (
  store: KeyValueStore,
  userId: string,
  puzzleId: string,
  rawGuess: string
): Promise<
  | {
      state: PracticePuzzleState;
      correct: boolean;
      closeGuess?: boolean | undefined;
      message: string;
    }
  | undefined
> => {
  const puzzle = getPuzzleById(puzzleId);
  if (!puzzle) {
    return undefined;
  }

  const existing =
    (await getPracticeProgress(store, userId, puzzleId)) ??
    createInitialPracticeProgress(puzzleId);

  if (existing.completed) {
    const state = toPracticeState(puzzleId, existing);
    if (!state) {
      return undefined;
    }
    return {
      state,
      correct: existing.solved,
      message: 'Practice puzzle already finished. Replay anytime!',
    };
  }

  const trimmed = rawGuess.trim();
  const evaluation = evaluateGuess(puzzle, trimmed);
  const matched = evaluation === 'exact' || evaluation === 'typo_match';
  const nextGuessesUsed = existing.guessesUsed + 1;

  if (matched) {
    const score = calculateScore({
      solved: true,
      cluesRevealed: existing.revealedClueCount,
      wrongGuesses: existing.wrongGuesses.length,
    });
    const updated: PracticeProgressRecord = {
      ...existing,
      guessesUsed: nextGuessesUsed,
      completed: true,
      solved: true,
      score,
    };
    await savePracticeProgress(store, userId, updated);
    const state = toPracticeState(puzzleId, updated);
    if (!state) {
      return undefined;
    }
    return {
      state,
      correct: true,
      message:
        evaluation === 'typo_match'
          ? 'Close enough on the spelling — nice solve!'
          : 'Nice solve! (Practice mode does not affect daily streaks.)',
    };
  }

  const nextWrong = [...existing.wrongGuesses, trimmed];
  const outOfGuesses = nextGuessesUsed >= MAX_GUESSES;

  const updated: PracticeProgressRecord = {
    ...existing,
    guessesUsed: nextGuessesUsed,
    wrongGuesses: nextWrong,
    completed: outOfGuesses,
    solved: false,
    score: 0,
  };
  await savePracticeProgress(store, userId, updated);

  const state = toPracticeState(puzzleId, updated);
  if (!state) {
    return undefined;
  }

  const remaining = MAX_GUESSES - nextGuessesUsed;
  const isClose = evaluation === 'close';
  return {
    state,
    correct: false,
    closeGuess: isClose,
    message: outOfGuesses
      ? 'Out of guesses! Here is the answer.'
      : isClose
        ? `🔥 So close! Check your spelling or narrow it down. ${remaining} ${remaining === 1 ? 'guess' : 'guesses'} remaining.`
        : `Not quite! Think again. ${remaining} ${remaining === 1 ? 'guess' : 'guesses'} remaining.`,
  };
};
