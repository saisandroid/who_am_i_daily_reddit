import { MAX_CLUES } from '../../shared/constants/game';
import type {
  PracticePuzzleOption,
  PublicPuzzleSummary,
  RevealedPuzzleAnswer,
} from '../../shared/types/game';
import { levenshteinDistance, normalizeAnswer } from '../../shared/utils/normalize';
import { CURATED_PUZZLES, FALLBACK_PUZZLE } from '../data/puzzles';
import type { DailyPuzzle } from '../types/puzzle';

/**
 * Epoch date for puzzle numbering & deterministic daily rotation (UTC).
 */
const EPOCH_UTC_MS = Date.UTC(2026, 0, 1);
const MS_PER_DAY = 86_400_000;

/**
 * Returns the authoritative UTC date key in YYYY-MM-DD format.
 */
export const getUtcDateKey = (now: Date = new Date()): string => {
  const year = now.getUTCFullYear();
  const month = String(now.getUTCMonth() + 1).padStart(2, '0');
  const day = String(now.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/**
 * Parses a YYYY-MM-DD UTC date key into UTC midnight milliseconds.
 */
export const parseUtcDateKeyMs = (dateKey: string): number => {
  const parts = dateKey.split('-').map((segment) => Number.parseInt(segment, 10));
  const year = parts[0] ?? 2026;
  const month = parts[1] ?? 1;
  const day = parts[2] ?? 1;
  return Date.UTC(year, month - 1, day);
};

export const getPublishedPuzzles = (): readonly DailyPuzzle[] => {
  const published = CURATED_PUZZLES.filter((puzzle) => puzzle.status === 'published');
  return published.length > 0 ? published : [FALLBACK_PUZZLE];
};

/**
 * Deterministically selects the shared daily puzzle for a given UTC date key.
 * Everyone playing on the same dateKey receives the exact same puzzle.
 */
export const getDailyPuzzleForDateKey = (dateKey: string): DailyPuzzle => {
  const published = getPublishedPuzzles();
  const dayMs = parseUtcDateKeyMs(dateKey);
  const daysSinceEpoch = Math.floor((dayMs - EPOCH_UTC_MS) / MS_PER_DAY);
  const index = ((daysSinceEpoch % published.length) + published.length) % published.length;
  return published[index] ?? FALLBACK_PUZZLE;
};

export const getPuzzleById = (puzzleId: string): DailyPuzzle | undefined => {
  return getPublishedPuzzles().find((puzzle) => puzzle.id === puzzleId);
};

/**
 * Returns all published puzzles EXCEPT today's active daily mystery so players
 * can practice without spoiling or affecting today's official daily challenge.
 */
export const getPracticePuzzleOptions = (
  todayDateKey: string
): PracticePuzzleOption[] => {
  const todayPuzzle = getDailyPuzzleForDateKey(todayDateKey);
  return getPublishedPuzzles()
    .filter((puzzle) => puzzle.id !== todayPuzzle.id)
    .map((puzzle) => ({
      id: puzzle.id,
      puzzleNumber: puzzle.puzzleNumber,
      category: puzzle.category,
      difficulty: puzzle.difficulty,
      visualKey: puzzle.visualKey,
    }));
};

export type GuessEvaluation = 'exact' | 'typo_match' | 'close' | 'wrong';

/**
 * Evaluates a player guess against the canonical answer and accepted variations:
 * - 'exact': exact normalized match
 * - 'typo_match': 1-character typo on an answer >= 5 chars (accepted with friendly note!)
 * - 'close': 2-character near-miss or strong multi-word token overlap (gives "So close!" nudge)
 * - 'wrong': no match
 */
export const evaluateGuess = (
  puzzle: DailyPuzzle,
  rawGuess: string
): GuessEvaluation => {
  const normalizedGuess = normalizeAnswer(rawGuess);
  if (!normalizedGuess) {
    return 'wrong';
  }

  const acceptedList = Array.from(
    new Set<string>([
      normalizeAnswer(puzzle.answer),
      ...puzzle.acceptedAnswers.map(normalizeAnswer),
    ])
  ).filter((entry) => entry.length > 0);

  if (acceptedList.includes(normalizedGuess)) {
    return 'exact';
  }

  let bestDistance = Number.POSITIVE_INFINITY;
  let hasClosePartial = false;

  for (const target of acceptedList) {
    const dist = levenshteinDistance(normalizedGuess, target);
    if (dist === 1 && target.length >= 5) {
      return 'typo_match';
    }
    if (dist < bestDistance) {
      bestDistance = dist;
    }
    if (
      normalizedGuess.length >= 4 &&
      target.length >= 6 &&
      (target.includes(normalizedGuess) || normalizedGuess.includes(target))
    ) {
      hasClosePartial = true;
    }
  }

  if (bestDistance === 2 && normalizedGuess.length >= 5) {
    return 'close';
  }
  if (hasClosePartial) {
    return 'close';
  }

  return 'wrong';
};

/**
 * Checks whether a user's guess matches the canonical answer or any accepted variation
 * (including 1-letter typo tolerance for answers >= 5 characters).
 */
export const isGuessCorrect = (puzzle: DailyPuzzle, rawGuess: string): boolean => {
  const result = evaluateGuess(puzzle, rawGuess);
  return result === 'exact' || result === 'typo_match';
};

/**
 * Projects a puzzle into its safe public summary. Never includes answer or acceptedAnswers.
 */
export const toPublicPuzzleSummary = (
  puzzle: DailyPuzzle,
  dateKey: string
): PublicPuzzleSummary => ({
  id: puzzle.id,
  puzzleNumber: puzzle.puzzleNumber,
  dateKey,
  category: puzzle.category,
  difficulty: puzzle.difficulty,
  totalClues: MAX_CLUES,
  visualKey: puzzle.visualKey,
});

/**
 * Returns only the clues the player has unlocked so far.
 */
export const getRevealedClues = (
  puzzle: DailyPuzzle,
  revealedClueCount: number
): string[] => {
  const clamped = Math.max(1, Math.min(MAX_CLUES, revealedClueCount));
  return puzzle.clues.slice(0, clamped);
};

/**
 * Builds the reveal payload ONLY after a puzzle is completed.
 */
export const toRevealedAnswer = (puzzle: DailyPuzzle): RevealedPuzzleAnswer => ({
  answer: puzzle.answer,
  explanation: puzzle.explanation,
  visualKey: puzzle.visualKey,
  emoji: puzzle.emoji,
});
