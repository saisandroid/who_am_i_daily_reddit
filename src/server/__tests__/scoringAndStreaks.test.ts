import { describe, expect, it } from 'vitest';
import { calculateScore } from '../services/scoringService';
import {
  applyDailyCompletionToStats,
  createEmptyStatistics,
  isConsecutiveDateKey,
} from '../services/streakService';

describe('Server Scoring Service', () => {
  it('awards exact base points by clue revealed with zero wrong guesses', () => {
    expect(calculateScore({ solved: true, cluesRevealed: 1, wrongGuesses: 0 })).toBe(100);
    expect(calculateScore({ solved: true, cluesRevealed: 2, wrongGuesses: 0 })).toBe(80);
    expect(calculateScore({ solved: true, cluesRevealed: 3, wrongGuesses: 0 })).toBe(60);
    expect(calculateScore({ solved: true, cluesRevealed: 4, wrongGuesses: 0 })).toBe(40);
    expect(calculateScore({ solved: true, cluesRevealed: 5, wrongGuesses: 0 })).toBe(20);
  });

  it('subtracts 5 points per wrong guess and clamps minimum score to 0', () => {
    expect(calculateScore({ solved: true, cluesRevealed: 2, wrongGuesses: 1 })).toBe(75);
    expect(calculateScore({ solved: true, cluesRevealed: 5, wrongGuesses: 2 })).toBe(10);
    expect(calculateScore({ solved: true, cluesRevealed: 5, wrongGuesses: 10 })).toBe(0);
  });

  it('awards 0 points for a failed puzzle regardless of clues revealed', () => {
    expect(calculateScore({ solved: false, cluesRevealed: 1, wrongGuesses: 3 })).toBe(0);
    expect(calculateScore({ solved: false, cluesRevealed: 5, wrongGuesses: 3 })).toBe(0);
  });
});

describe('Server Streak Service', () => {
  it('detects consecutive UTC dates including month and year rollovers', () => {
    expect(isConsecutiveDateKey('2026-01-31', '2026-02-01')).toBe(true);
    expect(isConsecutiveDateKey('2026-12-31', '2027-01-01')).toBe(true);
    expect(isConsecutiveDateKey('2026-06-10', '2026-06-12')).toBe(false);
    expect(isConsecutiveDateKey(undefined, '2026-06-12')).toBe(false);
  });

  it('tracks first day, consecutive streak, missed day reset, and duplicate idempotency', () => {
    const empty = createEmptyStatistics();

    // Day 1 solve
    const day1 = applyDailyCompletionToStats({
      current: empty,
      dateKey: '2026-06-01',
      solved: true,
      score: 100,
    });
    expect(day1.currentStreak).toBe(1);
    expect(day1.bestStreak).toBe(1);
    expect(day1.totalCompleted).toBe(1);
    expect(day1.averageScore).toBe(100);

    // Duplicate same-day submission is ignored
    const duplicate = applyDailyCompletionToStats({
      current: day1,
      dateKey: '2026-06-01',
      solved: true,
      score: 100,
    });
    expect(duplicate).toEqual(day1);

    // Day 2 consecutive solve
    const day2 = applyDailyCompletionToStats({
      current: day1,
      dateKey: '2026-06-02',
      solved: true,
      score: 80,
    });
    expect(day2.currentStreak).toBe(2);
    expect(day2.bestStreak).toBe(2);
    expect(day2.averageScore).toBe(90);

    // Missed Day 3, solved Day 4 -> streak resets to 1, bestStreak remains 2
    const day4 = applyDailyCompletionToStats({
      current: day2,
      dateKey: '2026-06-04',
      solved: true,
      score: 60,
    });
    expect(day4.currentStreak).toBe(1);
    expect(day4.bestStreak).toBe(2);

    // Day 5 failed -> streak becomes 0, bestStreak stays 2
    const day5 = applyDailyCompletionToStats({
      current: day4,
      dateKey: '2026-06-05',
      solved: false,
      score: 0,
    });
    expect(day5.currentStreak).toBe(0);
    expect(day5.bestStreak).toBe(2);
    expect(day5.totalCompleted).toBe(4);
    expect(day5.totalSolved).toBe(3);
  });
});
