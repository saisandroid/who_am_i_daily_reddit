import type {
  PuzzleCategory,
  PuzzleDifficulty,
  PuzzleVisualKey,
} from '../../shared/types/game';

export type PuzzleStatus = 'draft' | 'published';

export type DailyPuzzle = {
  id: string;
  puzzleNumber: number;
  category: PuzzleCategory;
  difficulty: PuzzleDifficulty;
  answer: string;
  acceptedAnswers: string[];
  clues: [string, string, string, string, string];
  explanation: string;
  visualKey: PuzzleVisualKey;
  emoji: string;
  status: PuzzleStatus;
};
