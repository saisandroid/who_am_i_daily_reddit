import { useEffect, useState } from 'react';
import { DIFFICULTY_LABELS } from '../../shared/constants/game';
import type {
  PracticePuzzleOption,
  PracticePuzzleState,
} from '../../shared/types/game';
import {
  fetchPracticeList,
  postPracticeGuess,
  postRevealPracticeClue,
  postStartPractice,
} from '../services/apiClient';
import { MysteryIllustration } from './MysteryIllustration';
import { PuzzleBoard } from './PuzzleBoard';

export const PracticeView = () => {
  const [options, setOptions] = useState<PracticePuzzleOption[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [activeState, setActiveState] = useState<PracticePuzzleState | null>(
    null
  );
  const [loadingPuzzle, setLoadingPuzzle] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [revealingClue, setRevealingClue] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [shakeKey, setShakeKey] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        setLoadingList(true);
        const res = await fetchPracticeList();
        if (active) {
          setOptions(res.puzzles);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : 'Failed to load practice list.'
          );
        }
      } finally {
        if (active) {
          setLoadingList(false);
        }
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  const handleSelectPuzzle = async (puzzleId: string, reset = false) => {
    try {
      setError(null);
      setFeedback(null);
      setLoadingPuzzle(true);
      const state = await postStartPractice(puzzleId, reset);
      setActiveState(state);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not open practice puzzle.'
      );
    } finally {
      setLoadingPuzzle(false);
    }
  };

  const handleRevealClue = async () => {
    if (!activeState) {
      return;
    }
    try {
      setRevealingClue(true);
      const updated = await postRevealPracticeClue(activeState.puzzle.id);
      setActiveState(updated);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not reveal next clue.'
      );
    } finally {
      setRevealingClue(false);
    }
  };

  const handleSubmitGuess = async (guess: string) => {
    if (!activeState) {
      return;
    }
    try {
      setSubmitting(true);
      const res = await postPracticeGuess(activeState.puzzle.id, guess);
      setActiveState(res.state);
      if (!res.correct && !res.state.completed) {
        setFeedback(res.message);
        setShakeKey((k) => k + 1);
      } else {
        setFeedback(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit guess.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingList) {
    return (
      <div className="rounded-2xl border border-slate-700/60 bg-[#101633]/80 p-8 text-center text-slate-300 text-sm">
        Loading archive mysteries...
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-rose-500/40 bg-rose-950/40 p-5 text-center space-y-3">
        <p className="text-sm text-rose-200">{error}</p>
        <button
          type="button"
          onClick={() => setError(null)}
          className="px-4 py-2 rounded-xl bg-slate-800 text-white text-xs font-semibold cursor-pointer"
        >
          Dismiss
        </button>
      </div>
    );
  }

  if (activeState) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              setActiveState(null);
              setFeedback(null);
            }}
            className="text-xs font-semibold text-cyan-300 hover:text-cyan-200 cursor-pointer"
          >
            ← All Practice Mysteries
          </button>
          <span className="text-[11px] rounded-full bg-slate-800 border border-slate-700 px-2.5 py-0.5 text-slate-300">
            Practice Mode (unranked)
          </span>
        </div>

        {activeState.completed && activeState.reveal ? (
          <section className="rounded-3xl border border-violet-400/35 bg-[#121938] p-6 text-center space-y-4 animate-reveal-pop">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan-300">
              PRACTICE REVEAL
            </p>
            <MysteryIllustration
              category={activeState.puzzle.category}
              revealed
              emoji={activeState.reveal.emoji}
              answerLabel={activeState.reveal.answer}
            />
            <h2 className="text-2xl sm:text-3xl font-black text-white uppercase">
              {activeState.reveal.answer}
            </h2>
            <p className="text-sm font-semibold text-amber-300">
              {activeState.solved
                ? `Solved for ${activeState.score}/100 practice points!`
                : 'Out of guesses — better luck on the next one!'}
            </p>
            <p className="text-sm text-slate-300 leading-relaxed rounded-xl bg-slate-900/70 border border-slate-700/60 p-3.5 text-left">
              {activeState.reveal.explanation}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() =>
                  void handleSelectPuzzle(activeState.puzzle.id, true)
                }
                className="h-10 px-4 rounded-xl border border-violet-400/40 bg-violet-500/15 hover:bg-violet-500/25 text-violet-100 text-xs font-semibold cursor-pointer"
              >
                ↻ Replay Puzzle
              </button>
              <button
                type="button"
                onClick={() => setActiveState(null)}
                className="h-10 px-5 rounded-xl bg-gradient-to-r from-violet-500 to-cyan-500 text-slate-950 text-xs font-extrabold cursor-pointer"
              >
                Pick Another Mystery
              </button>
            </div>
          </section>
        ) : (
          <PuzzleBoard
            puzzleNumber={activeState.puzzle.puzzleNumber}
            dateLabel="Archive"
            category={activeState.puzzle.category}
            difficulty={activeState.puzzle.difficulty}
            revealedClues={activeState.revealedClues}
            guessesUsed={activeState.guessesUsed}
            wrongGuesses={activeState.wrongGuesses}
            feedbackMessage={feedback}
            shakeKey={shakeKey}
            submitting={submitting}
            revealingClue={revealingClue}
            isPractice
            onSubmitGuess={handleSubmitGuess}
            onRevealNextClue={handleRevealClue}
          />
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4 animate-fade-slide-up">
      <div className="rounded-2xl border border-violet-400/20 bg-[#121938]/90 p-4">
        <h2 className="text-base font-bold text-white">Practice Archive</h2>
        <p className="text-xs text-slate-300 mt-1">
          Sharpen your deduction skills on curated mysteries. Practice never
          affects your official Daily score or streak.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {options.map((opt) => (
          <button
            key={opt.id}
            type="button"
            disabled={loadingPuzzle}
            onClick={() => void handleSelectPuzzle(opt.id, false)}
            className="text-left rounded-2xl border border-slate-700/70 bg-[#101633]/90 hover:border-cyan-400/50 hover:bg-[#161f47] p-3.5 transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-cyan-400"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-cyan-300">
                Mystery #{opt.puzzleNumber}
              </span>
              <span className="text-[11px] uppercase tracking-wider text-amber-300 font-semibold">
                {DIFFICULTY_LABELS[opt.difficulty]}
              </span>
            </div>
            <div className="mt-1 text-sm font-bold text-white">
              {opt.category}
            </div>
            <div className="mt-1 text-xs text-slate-400">
              5 clues • 3 guesses
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};
