import {
  CLUE_BASE_POINTS,
  MAX_CLUES,
  WRONG_GUESS_PENALTY,
} from '../../shared/constants/game';

export type ScoreInput = {
  solved: boolean;
  cluesRevealed: number;
  wrongGuesses: number;
};

/**
 * Server-authoritative score calculation:
 * - Clue 1: 100 pts, Clue 2: 80 pts, Clue 3: 60 pts, Clue 4: 40 pts, Clue 5: 20 pts
 * - Minus 5 points per incorrect guess
 * - Minimum score is 0; failed puzzles always award 0
 */
export const calculateScore = ({
  solved,
  cluesRevealed,
  wrongGuesses,
}: ScoreInput): number => {
  if (!solved) {
    return 0;
  }

  const clampedClues = Math.max(1, Math.min(MAX_CLUES, cluesRevealed));
  const basePoints = CLUE_BASE_POINTS[clampedClues - 1] ?? 0;
  const penalty = Math.max(0, wrongGuesses) * WRONG_GUESS_PENALTY;
  return Math.max(0, basePoints - penalty);
};
