import type { PlayerStatistics } from '../../shared/types/game';
import { parseUtcDateKeyMs } from './puzzleService';

const MS_PER_DAY = 86_400_000;

export const createEmptyStatistics = (): PlayerStatistics => ({
  totalCompleted: 0,
  totalSolved: 0,
  currentStreak: 0,
  bestStreak: 0,
  totalPoints: 0,
  averageScore: 0,
});

/**
 * Returns true if `currentDateKey` is exactly one UTC calendar day after `previousDateKey`.
 */
export const isConsecutiveDateKey = (
  previousDateKey: string | undefined,
  currentDateKey: string
): boolean => {
  if (!previousDateKey) {
    return false;
  }
  const prevMs = parseUtcDateKeyMs(previousDateKey);
  const currMs = parseUtcDateKeyMs(currentDateKey);
  return currMs - prevMs === MS_PER_DAY;
};

export type CompletionUpdateInput = {
  current: PlayerStatistics;
  dateKey: string;
  solved: boolean;
  score: number;
};

/**
 * Updates player statistics on daily puzzle completion.
 * - Idempotent if `lastCompletedDateKey === dateKey` (prevents duplicate scoring/streak bumps).
 * - Consecutive solved days increment currentStreak; missed days reset streak to 1 (if solved) or 0 (if failed).
 */
export const applyDailyCompletionToStats = ({
  current,
  dateKey,
  solved,
  score,
}: CompletionUpdateInput): PlayerStatistics => {
  if (current.lastCompletedDateKey === dateKey) {
    return current;
  }

  const totalCompleted = current.totalCompleted + 1;
  const totalSolved = current.totalSolved + (solved ? 1 : 0);
  const totalPoints = current.totalPoints + Math.max(0, score);
  const averageScore = Math.round(totalPoints / totalCompleted);

  let nextStreak = 0;
  if (solved) {
    nextStreak = isConsecutiveDateKey(current.lastCompletedDateKey, dateKey)
      ? current.currentStreak + 1
      : 1;
  }

  const bestStreak = Math.max(current.bestStreak, nextStreak);

  return {
    totalCompleted,
    totalSolved,
    currentStreak: nextStreak,
    bestStreak,
    totalPoints,
    averageScore,
    lastCompletedDateKey: dateKey,
  };
};
