import { describe, expect, it } from 'vitest';
import {
  checkRateLimit,
  type KeyValueStore,
  type ZMemberEntry,
} from '../repositories/playerRepository';
import {
  getOrInitializeDailyState,
  revealNextDailyClue,
  startOrGetPracticePuzzle,
  submitDailyGuess,
  submitPracticeGuess,
} from '../services/gameSessionService';
import {
  getDailyPuzzleForDateKey,
  getPracticePuzzleOptions,
} from '../services/puzzleService';

const createMemoryStore = (): KeyValueStore => {
  const data = new Map<string, string>();
  const zsets = new Map<string, Map<string, number>>();
  return {
    async get(key: string) {
      return data.get(key);
    },
    async set(key: string, value: string) {
      data.set(key, value);
    },
    async incrBy(key: string, value: number) {
      const current = Number.parseInt(data.get(key) ?? '0', 10);
      const next = current + value;
      data.set(key, String(next));
      return next;
    },
    async expire() {
      // No-op in memory test store
    },
    async zAdd(key: string, ...members: ZMemberEntry[]) {
      const set = zsets.get(key) ?? new Map<string, number>();
      for (const m of members) {
        set.set(m.member, m.score);
      }
      zsets.set(key, set);
      return members.length;
    },
    async zRange(key: string, start: number | string, stop: number | string, options) {
      const set = zsets.get(key);
      if (!set) {
        return [];
      }
      const list: ZMemberEntry[] = Array.from(set.entries()).map(
        ([member, score]) => ({ member, score })
      );
      list.sort((a, b) =>
        options?.reverse ? b.score - a.score : a.score - b.score
      );
      const s = typeof start === 'number' ? start : 0;
      const e = typeof stop === 'number' ? stop + 1 : list.length;
      return list.slice(s, e);
    },
  };
};

describe('Server-Authoritative Daily Game Session', () => {
  const dateKey = '2026-08-10';
  const baseCtx = {
    userId: 't2_alice',
    username: 'alice',
    isAuthenticated: true,
    postId: 't3_post1',
    subredditName: 'whoami_test',
    dateKey,
  };

  it('never leaks the answer before completion and reveals clues without consuming guesses', async () => {
    const store = createMemoryStore();
    const initial = await getOrInitializeDailyState(store, baseCtx);

    expect(initial.reveal).toBeUndefined();
    expect(initial.revealedClues.length).toBe(1);
    expect(initial.progress.guessesUsed).toBe(0);
    expect(JSON.stringify(initial)).not.toContain(
      getDailyPuzzleForDateKey(dateKey).answer
    );

    const afterClue2 = await revealNextDailyClue(store, baseCtx.userId, dateKey);
    expect(afterClue2.revealedClues.length).toBe(2);
    expect(afterClue2.progress.guessesUsed).toBe(0);
  });

  it('scores a valid solve on clue 2 after 1 wrong guess (75 pts) and prevents replay scoring', async () => {
    const store = createMemoryStore();
    const puzzle = getDailyPuzzleForDateKey(dateKey);

    await getOrInitializeDailyState(store, baseCtx);
    await revealNextDailyClue(store, baseCtx.userId, dateKey);

    const wrong = await submitDailyGuess(
      store,
      baseCtx.userId,
      dateKey,
      'definitely wrong'
    );
    expect(wrong.correct).toBe(false);
    expect(wrong.progress.completed).toBe(false);
    expect(wrong.reveal).toBeUndefined();

    const solved = await submitDailyGuess(
      store,
      baseCtx.userId,
      dateKey,
      puzzle.answer.toUpperCase(),
      baseCtx.username
    );
    expect(solved.correct).toBe(true);
    expect(solved.progress.completed).toBe(true);
    expect(solved.progress.solved).toBe(true);
    expect(solved.progress.score).toBe(75);
    expect(solved.reveal?.answer).toBe(puzzle.answer);
    expect(solved.statistics.currentStreak).toBe(1);
    expect(solved.community.totalPlayers).toBe(1);
    expect(solved.community.totalSolved).toBe(1);
    expect(solved.community.clueDistribution[1]).toBe(1);
    expect(solved.leaderboard.length).toBe(1);
    expect(solved.leaderboard[0]?.username).toBe('alice');
    expect(solved.playerRank).toBe(1);

    // Attempting to submit again must NOT change score, streak, or community count
    const replay = await submitDailyGuess(
      store,
      baseCtx.userId,
      dateKey,
      puzzle.answer
    );
    expect(replay.progress.score).toBe(75);
    expect(replay.statistics.totalPoints).toBe(75);
    expect(replay.community.totalPlayers).toBe(1);
  });

  it('enforces the 3-guess limit and reveals answer with 0 points on failure', async () => {
    const store = createMemoryStore();
    const puzzle = getDailyPuzzleForDateKey(dateKey);

    await getOrInitializeDailyState(store, baseCtx);
    await submitDailyGuess(store, baseCtx.userId, dateKey, 'wrong 1');
    await submitDailyGuess(store, baseCtx.userId, dateKey, 'wrong 2');
    const third = await submitDailyGuess(
      store,
      baseCtx.userId,
      dateKey,
      'wrong 3'
    );

    expect(third.correct).toBe(false);
    expect(third.progress.completed).toBe(true);
    expect(third.progress.solved).toBe(false);
    expect(third.progress.score).toBe(0);
    expect(third.reveal?.answer).toBe(puzzle.answer);
    expect(third.revealedClues.length).toBe(5);
  });

  it('isolates practice mode from official daily scores and streaks', async () => {
    const store = createMemoryStore();
    const practiceOption = getPracticePuzzleOptions(dateKey)[0]!;

    await startOrGetPracticePuzzle(store, baseCtx.userId, practiceOption.id, false);
    const res = await submitPracticeGuess(
      store,
      baseCtx.userId,
      practiceOption.id,
      'wrong guess'
    );
    expect(res?.state.guessesUsed).toBe(1);

    const dailyState = await getOrInitializeDailyState(store, baseCtx);
    expect(dailyState.progress.guessesUsed).toBe(0);
    expect(dailyState.statistics.totalCompleted).toBe(0);
    expect(dailyState.statistics.currentStreak).toBe(0);
  });

  it('enforces Redis-backed request rate limits', async () => {
    const store = createMemoryStore();
    expect(await checkRateLimit(store, 't2_bob', 'guess', 2, 10)).toBe(true);
    expect(await checkRateLimit(store, 't2_bob', 'guess', 2, 10)).toBe(true);
    expect(await checkRateLimit(store, 't2_bob', 'guess', 2, 10)).toBe(false);
  });
});
