import { describe, expect, it } from 'vitest';
import {
  buildShareableResultText,
  getDetectiveRank,
  normalizeAnswer,
} from '../../shared/utils/normalize';
import { CURATED_PUZZLES } from '../data/puzzles';
import {
  evaluateGuess,
  getDailyPuzzleForDateKey,
  getPracticePuzzleOptions,
  getUtcDateKey,
  isGuessCorrect,
} from '../services/puzzleService';
import type { DailyPuzzle } from '../types/puzzle';
import { validatePuzzleDataset } from '../validators/puzzleValidator';

describe('Puzzle Dataset & Validator', () => {
  it('validates all curated puzzles with zero issues and at least 14 puzzles', () => {
    expect(CURATED_PUZZLES.length).toBeGreaterThanOrEqual(14);
    const result = validatePuzzleDataset(CURATED_PUZZLES);
    expect(result.valid).toBe(true);
    expect(result.issues).toEqual([]);
  });

  it('flags duplicate IDs and clues that leak the answer', () => {
    const leakyPuzzle: DailyPuzzle = {
      ...CURATED_PUZZLES[0]!,
      id: 'dup-id',
      answer: 'Octopus',
      acceptedAnswers: ['octopus'],
      clues: [
        'I am an octopus living in the ocean.',
        'Second clue is long enough to pass length check.',
        'Third clue is long enough to pass length check.',
        'Fourth clue is long enough to pass length check.',
        'Fifth clue is long enough to pass length check.',
      ],
    };
    const duplicatePuzzle: DailyPuzzle = {
      ...CURATED_PUZZLES[1]!,
      id: 'dup-id',
    };

    const result = validatePuzzleDataset([leakyPuzzle, duplicatePuzzle]);
    expect(result.valid).toBe(false);
    expect(result.issues.some((i) => i.field === 'id')).toBe(true);
    expect(result.issues.some((i) => i.field === 'clues[0]')).toBe(true);
  });
});

describe('Deterministic Daily Puzzle Selection & Rollover', () => {
  it('returns the exact same puzzle for the same UTC date key', () => {
    const a = getDailyPuzzleForDateKey('2026-06-15');
    const b = getDailyPuzzleForDateKey('2026-06-15');
    expect(a.id).toBe(b.id);
  });

  it('rotates to a different puzzle on consecutive UTC days', () => {
    const day1 = getDailyPuzzleForDateKey('2026-06-15');
    const day2 = getDailyPuzzleForDateKey('2026-06-16');
    expect(day1.id).not.toBe(day2.id);
  });

  it('formats UTC date keys deterministically regardless of local offset', () => {
    const date = new Date(Date.UTC(2026, 11, 6, 23, 59, 59));
    expect(getUtcDateKey(date)).toBe('2026-12-06');
  });

  it('excludes today’s daily puzzle from practice options', () => {
    const dateKey = '2026-07-04';
    const today = getDailyPuzzleForDateKey(dateKey);
    const practice = getPracticePuzzleOptions(dateKey);
    expect(practice.some((p) => p.id === today.id)).toBe(false);
    expect(practice.length).toBe(CURATED_PUZZLES.length - 1);
  });
});

describe('Answer Normalization & Matching', () => {
  it('normalizes case, punctuation, whitespace, diacritics, and leading articles', () => {
    expect(normalizeAnswer('  The   Octopus!! ')).toBe('octopus');
    expect(normalizeAnswer('An Aurora-Borealis?')).toBe('aurora borealis');
    expect(normalizeAnswer('café')).toBe('cafe');
    expect(normalizeAnswer('   ...  ')).toBe('');
  });

  it('matches canonical and accepted answer variations accurately', () => {
    const aurora = CURATED_PUZZLES.find((p) => p.id === 'mystery-002')!;
    expect(isGuessCorrect(aurora, 'Aurora Borealis')).toBe(true);
    expect(isGuessCorrect(aurora, 'the northern lights!')).toBe(true);
    expect(isGuessCorrect(aurora, '  AURORA  ')).toBe(true);
    expect(isGuessCorrect(aurora, 'rainbow')).toBe(false);
    expect(isGuessCorrect(aurora, '   ')).toBe(false);
  });

  it('forgives 1-letter typos on answers >= 5 chars and flags 2-letter near misses as close', () => {
    const octopus = CURATED_PUZZLES.find((p) => p.id === 'mystery-001')!;
    expect(evaluateGuess(octopus, 'octpus')).toBe('typo_match');
    expect(isGuessCorrect(octopus, 'octpus')).toBe(true);
    expect(evaluateGuess(octopus, 'octo')).toBe('close');
    expect(evaluateGuess(octopus, 'elephant')).toBe('wrong');
  });
});

describe('Shareable Result Card', () => {
  it('builds a spoiler-free share card with score, clues, guesses, and streak', () => {
    const text = buildShareableResultText({
      puzzleNumber: 4,
      dateKey: '2026-12-06',
      solved: true,
      score: 80,
      cluesUsed: 2,
      guessesUsed: 1,
      streak: 4,
      note: 'Clue 2 clicked immediately!',
    });

    expect(text).toContain('WHO AM I? — DAILY MYSTERY #4');
    expect(text).toContain('Score: 80/100');
    expect(text).toContain('Clues: 2/5 🟨🟩⬛⬛⬛');
    expect(text).toContain('Streak: 4 days');
    expect(text).toContain('Clue 2 clicked immediately!');
  });

  it('assigns progressive Detective Ranks based on solves and best streak', () => {
    expect(getDetectiveRank(0, 0).title).toBe('Case Rookie');
    expect(getDetectiveRank(1, 1).title).toBe('Clue Hunter');
    expect(getDetectiveRank(3, 2).title).toBe('Field Detective');
    expect(getDetectiveRank(7, 4).title).toBe('Master Sleuth');
    expect(getDetectiveRank(14, 10).title).toBe('Grand Inspector');
  });
});
