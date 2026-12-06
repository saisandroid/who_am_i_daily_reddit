import { MAX_CLUES, MAX_GUESSES } from '../constants/game';

const LEADING_ARTICLE_REGEX = /^(?:the|an?)\s+/;

/**
 * Normalizes a player guess or canonical answer for fair, deterministic matching:
 * - lowercases
 * - strips diacritics
 * - removes punctuation and symbols
 * - collapses whitespace
 * - strips a single leading article ("a", "an", "the")
 */
export const normalizeAnswer = (raw: string): string => {
  const cleaned = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const withoutArticle = cleaned.replace(LEADING_ARTICLE_REGEX, '').trim();
  return withoutArticle.length > 0 ? withoutArticle : cleaned;
};

/**
 * Computes standard Levenshtein edit distance between two normalized strings
 * for fair 1-character typo forgiveness and "So close!" feedback.
 */
export const levenshteinDistance = (a: string, b: string): number => {
  if (a === b) {
    return 0;
  }
  if (a.length === 0) {
    return b.length;
  }
  if (b.length === 0) {
    return a.length;
  }

  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const curr = new Array<number>(b.length + 1);
    curr[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      const deletion = (prev[j] ?? 0) + 1;
      const insertion = (curr[j - 1] ?? 0) + 1;
      const substitution = (prev[j - 1] ?? 0) + cost;
      curr[j] = Math.min(deletion, insertion, substitution);
    }
    prev = curr;
  }
  return prev[b.length] ?? 0;
};

export type ShareTextInput = {
  puzzleNumber: number;
  dateKey: string;
  solved: boolean;
  score: number;
  cluesUsed: number;
  guessesUsed: number;
  streak: number;
  note?: string;
};

export const buildShareableResultText = (input: ShareTextInput): string => {
  const clueBlocks = Array.from({ length: MAX_CLUES }, (_, index) => {
    const clueIdx = index + 1;
    if (clueIdx < input.cluesUsed) {
      return '🟨';
    }
    if (clueIdx === input.cluesUsed) {
      return input.solved ? '🟩' : '🟥';
    }
    return '⬛';
  }).join('');

  const lines = [
    `WHO AM I? — DAILY MYSTERY #${input.puzzleNumber}`,
    `📅 ${input.dateKey}`,
    `⭐ Score: ${input.score}/100`,
    `🔎 Clues: ${input.cluesUsed}/${MAX_CLUES} ${clueBlocks}`,
    `🎯 Guesses: ${input.guessesUsed}/${MAX_GUESSES}`,
    `🔥 Streak: ${input.streak} ${input.streak === 1 ? 'day' : 'days'}`,
  ];

  const trimmedNote = input.note?.trim();
  if (trimmedNote) {
    lines.push('', `💬 ${trimmedNote}`);
  }

  return lines.join('\n');
};

export type DetectiveRank = {
  title: string;
  badge: string;
};

export const getDetectiveRank = (
  totalSolved: number,
  bestStreak: number
): DetectiveRank => {
  if (totalSolved >= 14 || bestStreak >= 10) {
    return { title: 'Grand Inspector', badge: '🕵️‍♂️' };
  }
  if (totalSolved >= 7 || bestStreak >= 5) {
    return { title: 'Master Sleuth', badge: '🔍' };
  }
  if (totalSolved >= 3 || bestStreak >= 3) {
    return { title: 'Field Detective', badge: '🗂️' };
  }
  if (totalSolved >= 1) {
    return { title: 'Clue Hunter', badge: '✨' };
  }
  return { title: 'Case Rookie', badge: '🧭' };
};
