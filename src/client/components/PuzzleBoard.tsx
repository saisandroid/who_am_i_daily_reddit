import { useState, type FormEvent } from 'react';
import {
  CLUE_BASE_POINTS,
  DIFFICULTY_LABELS,
  MAX_CLUES,
  MAX_GUESSES,
  WRONG_GUESS_PENALTY,
} from '../../shared/constants/game';
import type { PuzzleCategory, PuzzleDifficulty } from '../../shared/types/game';
import { MysteryIllustration } from './MysteryIllustration';

type PuzzleBoardProps = {
  puzzleNumber: number;
  dateLabel: string;
  category: PuzzleCategory;
  difficulty: PuzzleDifficulty;
  revealedClues: string[];
  guessesUsed: number;
  wrongGuesses: string[];
  feedbackMessage: string | null;
  closeGuess?: boolean | undefined;
  shakeKey: number;
  submitting: boolean;
  revealingClue: boolean;
  isPractice?: boolean;
  onSubmitGuess: (guess: string) => Promise<void>;
  onRevealNextClue: () => Promise<void>;
};

const DIFFICULTY_STYLES: Record<PuzzleDifficulty, string> = {
  easy: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
  medium: 'bg-amber-500/15 text-amber-300 border-amber-400/30',
  hard: 'bg-rose-500/15 text-rose-300 border-rose-400/30',
};

export const PuzzleBoard = ({
  puzzleNumber,
  dateLabel,
  category,
  difficulty,
  revealedClues,
  guessesUsed,
  wrongGuesses,
  feedbackMessage,
  closeGuess = false,
  shakeKey,
  submitting,
  revealingClue,
  isPractice = false,
  onSubmitGuess,
  onRevealNextClue,
}: PuzzleBoardProps) => {
  const [guessInput, setGuessInput] = useState('');

  const clueCount = revealedClues.length;
  const remainingGuesses = Math.max(0, MAX_GUESSES - guessesUsed);
  const canRevealMore = clueCount < MAX_CLUES;
  const latestClue = revealedClues[clueCount - 1] ?? '';
  const earlierClues = revealedClues.slice(0, -1);

  const basePts = CLUE_BASE_POINTS[clueCount - 1] ?? 20;
  const potentialScore = Math.max(
    0,
    basePts - wrongGuesses.length * WRONG_GUESS_PENALTY
  );
  const nextCluePts = CLUE_BASE_POINTS[clueCount] ?? 20;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = guessInput.trim();
    if (!trimmed || submitting) {
      return;
    }
    await onSubmitGuess(trimmed);
    setGuessInput('');
  };

  return (
    <div className="space-y-3.5 animate-fade-slide-up">
      {/* Compact Case Dossier Header */}
      <section className="rounded-2xl border border-violet-400/20 bg-[#121938]/90 p-3.5 shadow-lg">
        <div className="flex items-center gap-3.5">
          <MysteryIllustration category={category} revealed={false} compact />
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 mb-1">
              <span className="text-xs font-bold uppercase tracking-wider text-cyan-300">
                {isPractice ? `Practice #${puzzleNumber}` : `Case #${puzzleNumber}`}
              </span>
              <span className="text-slate-600">•</span>
              <span className="text-xs text-slate-400">{dateLabel}</span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center rounded-full bg-violet-500/20 border border-violet-400/30 px-2.5 py-0.5 text-xs font-semibold text-violet-200">
                {category}
              </span>
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${DIFFICULTY_STYLES[difficulty]}`}
              >
                {DIFFICULTY_LABELS[difficulty]}
              </span>
              <span className="inline-flex items-center rounded-full bg-amber-400/15 border border-amber-300/30 px-2.5 py-0.5 text-xs font-semibold text-amber-300">
                ⭐ {potentialScore} pts
              </span>
            </div>
          </div>
        </div>

        {/* 5 Clue Progress Dots + 3 Guess Pips */}
        <div className="mt-3 pt-2.5 border-t border-slate-700/50 flex items-center justify-between gap-3">
          <div
            className="flex items-center gap-1.5"
            aria-label={`Clue ${clueCount} of ${MAX_CLUES}`}
          >
            <span className="text-xs text-slate-400 mr-0.5">Clues</span>
            {Array.from({ length: MAX_CLUES }, (_, index) => {
              const active = index < clueCount;
              const isCurrent = index === clueCount - 1;
              return (
                <span
                  key={index}
                  className={`h-2 rounded-full transition-all ${
                    isCurrent
                      ? 'w-6 bg-amber-400 shadow-sm shadow-amber-400/60'
                      : active
                        ? 'w-3.5 bg-violet-400'
                        : 'w-3.5 bg-slate-700'
                  }`}
                />
              );
            })}
          </div>

          <div
            className="flex items-center gap-1.5"
            aria-label={`${remainingGuesses} guesses remaining`}
          >
            <span className="text-xs text-slate-400 mr-0.5">Guesses</span>
            {Array.from({ length: MAX_GUESSES }, (_, index) => {
              const available = index < remainingGuesses;
              return (
                <span
                  key={index}
                  className={`w-2.5 h-2.5 rounded-full transition-colors ${
                    available
                      ? 'bg-cyan-400 shadow-sm shadow-cyan-400/60'
                      : 'bg-rose-500/40 border border-rose-400/40'
                  }`}
                />
              );
            })}
          </div>
        </div>
      </section>

      {/* Active Clue Card — front and center */}
      <section aria-label="Active clue" className="space-y-2">
        <article
          key={clueCount}
          className="rounded-2xl p-4 border border-amber-300/45 bg-gradient-to-br from-violet-950/90 to-indigo-950/90 shadow-md shadow-violet-950/50 animate-fade-slide-up"
        >
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
              Clue {clueCount} of {MAX_CLUES}
            </span>
            <span className="text-[11px] font-medium text-cyan-300">
              Active Clue
            </span>
          </div>
          <p className="text-base leading-relaxed text-white font-medium">
            “{latestClue}”
          </p>
        </article>

        {/* Compact Earlier Clues Trail */}
        {earlierClues.length > 0 && (
          <div className="rounded-xl border border-slate-700/60 bg-[#0d132b]/80 px-3.5 py-2.5 space-y-1.5">
            {earlierClues.map((clueText, index) => (
              <p
                key={index}
                className="text-xs leading-relaxed text-slate-300"
              >
                <span className="font-bold text-violet-300 mr-1.5">
                  #{index + 1}
                </span>
                {clueText}
              </p>
            ))}
          </div>
        )}
      </section>

      {/* Incorrect / Close Guess Feedback */}
      {feedbackMessage && (
        <div
          key={shakeKey}
          role="status"
          aria-live="polite"
          className={`rounded-xl border px-3.5 py-2 text-sm font-medium animate-gentle-shake ${
            closeGuess
              ? 'border-amber-300/60 bg-amber-950/55 text-amber-200'
              : 'border-rose-400/40 bg-rose-950/50 text-rose-200'
          }`}
        >
          {feedbackMessage}
        </div>
      )}

      {/* Previous Wrong Guesses */}
      {wrongGuesses.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="text-slate-400">Tried:</span>
          {wrongGuesses.map((item, idx) => (
            <span
              key={`${item}-${idx}`}
              className="rounded-full bg-slate-800/90 border border-slate-700 px-2.5 py-0.5 text-slate-300 line-through decoration-rose-400/70"
            >
              {item}
            </span>
          ))}
        </div>
      )}

      {/* Focused Guess Input + Reveal Next Clue */}
      <section className="rounded-2xl border border-slate-700/70 bg-[#101633]/95 p-3.5 space-y-2.5">
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2">
          <label htmlFor="mystery-guess-input" className="sr-only">
            Who or what am I?
          </label>
          <input
            id="mystery-guess-input"
            type="text"
            value={guessInput}
            onChange={(e) => setGuessInput(e.target.value)}
            placeholder="Who or what am I? Type your guess..."
            autoComplete="off"
            maxLength={120}
            disabled={submitting}
            className="flex-1 h-11 rounded-xl bg-slate-950/80 border border-slate-600/80 px-3.5 text-sm sm:text-base text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/30 disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={submitting || guessInput.trim().length === 0}
            className="h-11 px-5 rounded-xl bg-gradient-to-r from-amber-400 to-cyan-400 hover:brightness-105 disabled:opacity-45 disabled:cursor-not-allowed text-slate-950 font-extrabold text-sm cursor-pointer transition-all shadow-md focus:outline-none focus:ring-2 focus:ring-cyan-300"
          >
            {submitting ? 'Checking...' : 'Submit Guess'}
          </button>
        </form>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2">
          {canRevealMore ? (
            <button
              type="button"
              onClick={() => void onRevealNextClue()}
              disabled={revealingClue || submitting}
              className="h-10 px-4 rounded-xl border border-amber-300/40 bg-amber-400/10 hover:bg-amber-400/20 text-amber-200 font-semibold text-xs sm:text-sm cursor-pointer transition-colors disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-amber-300"
            >
              {revealingClue
                ? 'Revealing...'
                : `🔎 Reveal Clue ${clueCount + 1} (${nextCluePts} base pts)`}
            </button>
          ) : (
            <span className="text-xs text-amber-300/90 font-medium">
              All 5 clues revealed — make your final guess!
            </span>
          )}
          <span className="text-[11px] text-slate-400 text-center sm:text-right">
            Revealing a clue never costs a guess.
          </span>
        </div>
      </section>
    </div>
  );
};
