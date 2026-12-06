import { useState, type FormEvent } from 'react';
import { showToast } from '@devvit/web/client';
import type { PuzzleCategory } from '../../shared/types/game';
import { postMysterySuggestion } from '../services/apiClient';

type PitchMysteryModalProps = {
  open: boolean;
  onClose: () => void;
};

const CATEGORIES: readonly PuzzleCategory[] = [
  'Animal',
  'Famous Landmark',
  'Food',
  'Natural Phenomenon',
  'Fictional Creature',
  'Science',
  'Everyday Item',
  'Object',
];

export const PitchMysteryModal = ({
  open,
  onClose,
}: PitchMysteryModalProps) => {
  const [category, setCategory] = useState<string>('Animal');
  const [answer, setAnswer] = useState('');
  const [sampleClue, setSampleClue] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!open) {
    return null;
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!answer.trim() || !sampleClue.trim() || submitting) {
      return;
    }
    try {
      setSubmitting(true);
      const res = await postMysterySuggestion(
        category,
        answer.trim(),
        sampleClue.trim()
      );
      showToast(res.message);
      setAnswer('');
      setSampleClue('');
      onClose();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Could not submit your pitch.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pitch-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-2xl border border-cyan-400/30 bg-[#111734] p-5 shadow-2xl animate-fade-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2
              id="pitch-modal-title"
              className="text-base font-bold text-white"
            >
              💡 Pitch a Daily Mystery
            </h2>
            <p className="text-xs text-slate-400">
              Suggest a future case for the Reddit community!
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-8 h-8 rounded-full bg-slate-800 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label
              htmlFor="pitch-category"
              className="block text-xs font-semibold text-slate-300 mb-1"
            >
              Category
            </label>
            <select
              id="pitch-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full h-10 rounded-xl bg-slate-950 border border-slate-700 px-3 text-sm text-white focus:outline-none focus:border-cyan-400"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="pitch-answer"
              className="block text-xs font-semibold text-slate-300 mb-1"
            >
              Mystery Subject
            </label>
            <input
              id="pitch-answer"
              type="text"
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="e.g. Tardigrade, Taj Mahal, Sourdough..."
              maxLength={80}
              required
              className="w-full h-10 rounded-xl bg-slate-950 border border-slate-700 px-3 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
            />
          </div>

          <div>
            <label
              htmlFor="pitch-clue"
              className="block text-xs font-semibold text-slate-300 mb-1"
            >
              Your Favorite Clue Idea
            </label>
            <textarea
              id="pitch-clue"
              value={sampleClue}
              onChange={(e) => setSampleClue(e.target.value)}
              placeholder="Write one clever clue that doesn’t give away the answer..."
              maxLength={220}
              rows={3}
              required
              className="w-full rounded-xl bg-slate-950 border border-slate-700 p-3 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400 resize-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting || !answer.trim() || sampleClue.trim().length < 10}
            className="w-full h-10 rounded-xl bg-gradient-to-r from-amber-400 to-cyan-400 text-slate-950 font-extrabold text-sm cursor-pointer disabled:opacity-50"
          >
            {submitting ? 'Submitting...' : 'Submit Mystery Idea'}
          </button>
        </form>
      </div>
    </div>
  );
};
