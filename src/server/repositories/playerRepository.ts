import { z } from 'zod';
import type {
  DailyCommunityStats,
  DailyLeaderboardEntry,
  PlayerDailyProgress,
  PlayerStatistics,
} from '../../shared/types/game';
import { createEmptyStatistics } from '../services/streakService';

export type ZMemberEntry = {
  member: string;
  score: number;
};

export type KeyValueStore = {
  get(key: string): Promise<string | undefined>;
  set(key: string, value: string): Promise<string | void>;
  incrBy(key: string, value: number): Promise<number>;
  expire(key: string, seconds: number): Promise<void>;
  zAdd(key: string, ...members: ZMemberEntry[]): Promise<number>;
  zRange(
    key: string,
    start: number | string,
    stop: number | string,
    options?: { by?: 'rank' | 'score' | 'lex'; reverse?: boolean }
  ): Promise<ZMemberEntry[]>;
};

const PlayerDailyProgressSchema = z.object({
  puzzleId: z.string(),
  dateKey: z.string(),
  revealedClueCount: z.number().int().min(1).max(5),
  guessesUsed: z.number().int().min(0).max(3),
  wrongGuesses: z.array(z.string()),
  completed: z.boolean(),
  solved: z.boolean(),
  score: z.number().int().min(0).max(100),
  completedAt: z.number().optional(),
});

const PlayerStatisticsSchema = z.object({
  totalCompleted: z.number().int().min(0),
  totalSolved: z.number().int().min(0),
  currentStreak: z.number().int().min(0),
  bestStreak: z.number().int().min(0),
  totalPoints: z.number().int().min(0),
  averageScore: z.number().int().min(0),
  lastCompletedDateKey: z.string().optional(),
});

const CommunityAggregateSchema = z.object({
  totalPlayers: z.number().int().min(0),
  totalSolved: z.number().int().min(0),
  totalPoints: z.number().int().min(0),
  clueDistribution: z
    .tuple([z.number(), z.number(), z.number(), z.number(), z.number()])
    .optional(),
  failedCount: z.number().int().min(0).optional(),
});

const PracticeProgressSchema = z.object({
  puzzleId: z.string(),
  revealedClueCount: z.number().int().min(1).max(5),
  guessesUsed: z.number().int().min(0).max(3),
  wrongGuesses: z.array(z.string()),
  completed: z.boolean(),
  solved: z.boolean(),
  score: z.number().int().min(0).max(100),
});

export type PracticeProgressRecord = z.infer<typeof PracticeProgressSchema>;

const EMPTY_DISTRIBUTION: [number, number, number, number, number] = [
  0, 0, 0, 0, 0,
];

const progressKey = (userId: string, dateKey: string) =>
  `whoami:v1:progress:${userId}:${dateKey}`;

const statsKey = (userId: string) => `whoami:v1:stats:${userId}`;

const communityKey = (dateKey: string) => `whoami:v1:community:${dateKey}`;

const leaderboardKey = (dateKey: string) => `whoami:v1:lb:${dateKey}`;

const sharedCommentKey = (userId: string, dateKey: string, postId: string) =>
  `whoami:v1:shared:${userId}:${dateKey}:${postId}`;

const practiceKey = (userId: string, puzzleId: string) =>
  `whoami:v1:practice:${userId}:${puzzleId}`;

const rateLimitKey = (userId: string, action: string) =>
  `whoami:v1:rl:${userId}:${action}`;

const suggestionKey = (id: string) => `whoami:v1:suggestion:${id}`;

const parseWithSchema = <T>(
  raw: string | undefined,
  schema: z.ZodType<T>
): T | undefined => {
  if (!raw) {
    return undefined;
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    const result = schema.safeParse(parsed);
    return result.success ? result.data : undefined;
  } catch {
    return undefined;
  }
};

export const getDailyProgress = async (
  store: KeyValueStore,
  userId: string,
  dateKey: string
): Promise<PlayerDailyProgress | undefined> => {
  const raw = await store.get(progressKey(userId, dateKey));
  return parseWithSchema(raw, PlayerDailyProgressSchema);
};

export const saveDailyProgress = async (
  store: KeyValueStore,
  userId: string,
  progress: PlayerDailyProgress
): Promise<void> => {
  await store.set(
    progressKey(userId, progress.dateKey),
    JSON.stringify(progress)
  );
};

export const getPlayerStatistics = async (
  store: KeyValueStore,
  userId: string
): Promise<PlayerStatistics> => {
  const raw = await store.get(statsKey(userId));
  return (
    parseWithSchema(raw, PlayerStatisticsSchema) ?? createEmptyStatistics()
  );
};

export const savePlayerStatistics = async (
  store: KeyValueStore,
  userId: string,
  stats: PlayerStatistics
): Promise<void> => {
  await store.set(statsKey(userId), JSON.stringify(stats));
};

export const getCommunityStats = async (
  store: KeyValueStore,
  dateKey: string
): Promise<DailyCommunityStats> => {
  const raw = await store.get(communityKey(dateKey));
  const record = parseWithSchema(raw, CommunityAggregateSchema);
  if (!record || record.totalPlayers <= 0) {
    return {
      totalPlayers: 0,
      totalSolved: 0,
      solveRate: 0,
      averageScore: 0,
      clueDistribution: [...EMPTY_DISTRIBUTION],
      failedCount: 0,
    };
  }

  return {
    totalPlayers: record.totalPlayers,
    totalSolved: record.totalSolved,
    solveRate: Math.round((record.totalSolved / record.totalPlayers) * 100),
    averageScore: Math.round(record.totalPoints / record.totalPlayers),
    clueDistribution: record.clueDistribution ?? [...EMPTY_DISTRIBUTION],
    failedCount:
      record.failedCount ?? Math.max(0, record.totalPlayers - record.totalSolved),
  };
};

export const recordCommunityCompletion = async (
  store: KeyValueStore,
  dateKey: string,
  solved: boolean,
  score: number,
  cluesUsed: number
): Promise<DailyCommunityStats> => {
  const raw = await store.get(communityKey(dateKey));
  const existing = parseWithSchema(raw, CommunityAggregateSchema) ?? {
    totalPlayers: 0,
    totalSolved: 0,
    totalPoints: 0,
    clueDistribution: [...EMPTY_DISTRIBUTION],
    failedCount: 0,
  };

  const dist: [number, number, number, number, number] = [
    ...(existing.clueDistribution ?? EMPTY_DISTRIBUTION),
  ];
  if (solved) {
    const idx = Math.max(0, Math.min(4, cluesUsed - 1));
    dist[idx] = (dist[idx] ?? 0) + 1;
  }

  const updated = {
    totalPlayers: existing.totalPlayers + 1,
    totalSolved: existing.totalSolved + (solved ? 1 : 0),
    totalPoints: existing.totalPoints + Math.max(0, score),
    clueDistribution: dist,
    failedCount: (existing.failedCount ?? 0) + (solved ? 0 : 1),
  };

  await store.set(communityKey(dateKey), JSON.stringify(updated));

  return {
    totalPlayers: updated.totalPlayers,
    totalSolved: updated.totalSolved,
    solveRate: Math.round((updated.totalSolved / updated.totalPlayers) * 100),
    averageScore: Math.round(updated.totalPoints / updated.totalPlayers),
    clueDistribution: updated.clueDistribution,
    failedCount: updated.failedCount,
  };
};

/**
 * Encodes a server-authoritative daily leaderboard entry into Redis Sorted Set.
 * Composite score ranks by points first, then breaks ties by fewer clues used.
 */
export const recordDailyLeaderboardEntry = async (
  store: KeyValueStore,
  dateKey: string,
  username: string,
  score: number,
  cluesUsed: number
): Promise<void> => {
  const safeUser = username.replace(/\|/g, '').trim() || 'redditor';
  const clampedClues = Math.max(1, Math.min(5, cluesUsed));
  const compositeScore = Math.max(0, score) * 10 + (6 - clampedClues);
  await store.zAdd(leaderboardKey(dateKey), {
    member: `${safeUser}|${clampedClues}`,
    score: compositeScore,
  });
};

export const getDailyLeaderboard = async (
  store: KeyValueStore,
  dateKey: string,
  currentUsername: string,
  limit = 8
): Promise<{
  entries: DailyLeaderboardEntry[];
  playerRank?: number | undefined;
}> => {
  const rawEntries = await store.zRange(leaderboardKey(dateKey), 0, 99, {
    by: 'rank',
    reverse: true,
  });

  const normalizedMe = currentUsername.toLowerCase();
  let playerRank: number | undefined;
  const entries: DailyLeaderboardEntry[] = [];

  rawEntries.forEach((item, index) => {
    const parts = item.member.split('|');
    const username = parts[0] ?? 'redditor';
    const cluesUsed = Number.parseInt(parts[1] ?? '5', 10) || 5;
    const score = Math.floor(item.score / 10);
    const rank = index + 1;

    if (playerRank === undefined && username.toLowerCase() === normalizedMe) {
      playerRank = rank;
    }

    if (entries.length < limit) {
      entries.push({
        rank,
        username,
        score,
        cluesUsed,
      });
    }
  });

  return { entries, playerRank };
};

export const hasSharedDailyComment = async (
  store: KeyValueStore,
  userId: string,
  dateKey: string,
  postId: string
): Promise<boolean> => {
  const raw = await store.get(sharedCommentKey(userId, dateKey, postId));
  return raw === '1';
};

export const markSharedDailyComment = async (
  store: KeyValueStore,
  userId: string,
  dateKey: string,
  postId: string
): Promise<void> => {
  await store.set(sharedCommentKey(userId, dateKey, postId), '1');
};

export const getPracticeProgress = async (
  store: KeyValueStore,
  userId: string,
  puzzleId: string
): Promise<PracticeProgressRecord | undefined> => {
  const raw = await store.get(practiceKey(userId, puzzleId));
  return parseWithSchema(raw, PracticeProgressSchema);
};

export const savePracticeProgress = async (
  store: KeyValueStore,
  userId: string,
  record: PracticeProgressRecord
): Promise<void> => {
  await store.set(practiceKey(userId, record.puzzleId), JSON.stringify(record));
};

export const saveMysterySuggestion = async (
  store: KeyValueStore,
  userId: string,
  username: string,
  category: string,
  answer: string,
  sampleClue: string
): Promise<void> => {
  const id = `${Date.now()}-${userId}`;
  await store.set(
    suggestionKey(id),
    JSON.stringify({
      userId,
      username,
      category,
      answer,
      sampleClue,
      createdAt: Date.now(),
    })
  );
};

/**
 * Simple sliding-window rate limiter backed by Redis.
 * Returns true if the request is allowed, false if rate-limited.
 */
export const checkRateLimit = async (
  store: KeyValueStore,
  userId: string,
  action: string,
  maxRequests = 20,
  windowSeconds = 10
): Promise<boolean> => {
  const key = rateLimitKey(userId, action);
  const count = await store.incrBy(key, 1);
  if (count === 1) {
    await store.expire(key, windowSeconds);
  }
  return count <= maxRequests;
};
