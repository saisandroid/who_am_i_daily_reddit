import { MAX_CLUES } from '../../shared/constants/game';
import { normalizeAnswer } from '../../shared/utils/normalize';
import type { DailyPuzzle } from '../types/puzzle';

export type PuzzleValidationIssue = {
  puzzleId: string;
  field: string;
  message: string;
};

export type PuzzleValidationResult = {
  valid: boolean;
  issues: PuzzleValidationIssue[];
};

const VALID_CATEGORIES = new Set([
  'Animal',
  'Famous Landmark',
  'Food',
  'Natural Phenomenon',
  'Fictional Creature',
  'Science',
  'Everyday Item',
  'Object',
]);

const VALID_DIFFICULTIES = new Set(['easy', 'medium', 'hard']);

export const validatePuzzleDataset = (
  puzzles: readonly DailyPuzzle[]
): PuzzleValidationResult => {
  const issues: PuzzleValidationIssue[] = [];
  const seenIds = new Set<string>();
  const seenNumbers = new Set<number>();

  if (puzzles.length === 0) {
    issues.push({
      puzzleId: 'dataset',
      field: 'puzzles',
      message: 'Dataset must contain at least one puzzle.',
    });
  }

  for (const puzzle of puzzles) {
    if (!puzzle.id.trim()) {
      issues.push({
        puzzleId: puzzle.id || '(missing)',
        field: 'id',
        message: 'Puzzle ID must be a non-empty string.',
      });
    } else if (seenIds.has(puzzle.id)) {
      issues.push({
        puzzleId: puzzle.id,
        field: 'id',
        message: `Duplicate puzzle ID "${puzzle.id}".`,
      });
    } else {
      seenIds.add(puzzle.id);
    }

    if (seenNumbers.has(puzzle.puzzleNumber)) {
      issues.push({
        puzzleId: puzzle.id,
        field: 'puzzleNumber',
        message: `Duplicate puzzleNumber ${puzzle.puzzleNumber}.`,
      });
    } else {
      seenNumbers.add(puzzle.puzzleNumber);
    }

    if (!VALID_CATEGORIES.has(puzzle.category)) {
      issues.push({
        puzzleId: puzzle.id,
        field: 'category',
        message: `Unsupported category "${puzzle.category}".`,
      });
    }

    if (!VALID_DIFFICULTIES.has(puzzle.difficulty)) {
      issues.push({
        puzzleId: puzzle.id,
        field: 'difficulty',
        message: `Unsupported difficulty "${puzzle.difficulty}".`,
      });
    }

    const normalizedAnswer = normalizeAnswer(puzzle.answer);
    if (!normalizedAnswer) {
      issues.push({
        puzzleId: puzzle.id,
        field: 'answer',
        message: 'Answer must normalize to a non-empty string.',
      });
    }

    if (puzzle.acceptedAnswers.length === 0) {
      issues.push({
        puzzleId: puzzle.id,
        field: 'acceptedAnswers',
        message: 'Must include at least one accepted answer.',
      });
    } else {
      const normalizedAccepted = puzzle.acceptedAnswers.map(normalizeAnswer);
      if (!normalizedAccepted.includes(normalizedAnswer)) {
        issues.push({
          puzzleId: puzzle.id,
          field: 'acceptedAnswers',
          message: `Canonical answer "${puzzle.answer}" must be present in acceptedAnswers.`,
        });
      }
      for (const accepted of puzzle.acceptedAnswers) {
        if (accepted !== accepted.trim().toLowerCase()) {
          issues.push({
            puzzleId: puzzle.id,
            field: 'acceptedAnswers',
            message: `Accepted answer "${accepted}" should be trimmed and lowercase.`,
          });
        }
      }
    }

    if (puzzle.clues.length !== MAX_CLUES) {
      issues.push({
        puzzleId: puzzle.id,
        field: 'clues',
        message: `Puzzle must have exactly ${MAX_CLUES} clues.`,
      });
    }

    puzzle.clues.forEach((clue, idx) => {
      if (!clue || clue.trim().length < 15) {
        issues.push({
          puzzleId: puzzle.id,
          field: `clues[${idx}]`,
          message: `Clue ${idx + 1} is missing or too short.`,
        });
        return;
      }

      const normalizedClue = normalizeAnswer(clue);
      if (normalizedAnswer.length >= 3) {
        const answerRegex = new RegExp(`\\b${normalizedAnswer}\\b`, 'i');
        if (answerRegex.test(normalizedClue)) {
          issues.push({
            puzzleId: puzzle.id,
            field: `clues[${idx}]`,
            message: `Clue ${idx + 1} directly leaks the answer "${puzzle.answer}".`,
          });
        }
      }
    });

    if (!puzzle.explanation || puzzle.explanation.trim().length < 25) {
      issues.push({
        puzzleId: puzzle.id,
        field: 'explanation',
        message: 'Explanation must be present and informative (at least 25 chars).',
      });
    }
  }

  return {
    valid: issues.length === 0,
    issues,
  };
};
