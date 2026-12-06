import './index.css';

import { showToast } from '@devvit/web/client';
import { StrictMode, useCallback, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { GAME_SUBTITLE, GAME_TITLE } from '../shared/constants/game';
import type { DailyGameState } from '../shared/types/game';
import { getDetectiveRank } from '../shared/utils/normalize';
import { PitchMysteryModal } from './components/PitchMysteryModal';
import { PracticeView } from './components/PracticeView';
import { PuzzleBoard } from './components/PuzzleBoard';
import { ResultCard } from './components/ResultCard';
import { StatsModal } from './components/StatsModal';
import {
  fetchDailyState,
  postDailyGuess,
  postRevealDailyClue,
  postShareComment,
  postSubscribeSubreddit,
} from './services/apiClient';

type ActiveTab = 'daily' | 'practice';

export const App = () => {
  const [tab, setTab] = useState<ActiveTab>('daily');
  const [daily, setDaily] = useState<DailyGameState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submittingGuess, setSubmittingGuess] = useState(false);
  const [revealingClue, setRevealingClue] = useState(false);
  const [sharingComment, setSharingComment] = useState(false);
  const [subscribed, setSubscribed] = useState(false);
  const [subscribing, setSubscribing] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [closeGuess, setCloseGuess] = useState(false);
  const [justSolved, setJustSolved] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);
  const [statsOpen, setStatsOpen] = useState(false);
  const [pitchOpen, setPitchOpen] = useState(false);

  const reloadDaily = useCallback(async () => {
    try {
      setError(null);
      setLoading(true);
      const state = await fetchDailyState();
      setDaily(state);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load today’s mystery.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchDailyState()
      .then((state) => {
        if (active) {
          setDaily(state);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load today’s mystery.'
          );
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const handleRevealNextClue = async () => {
    if (!daily || revealingClue) {
      return;
    }
    try {
      setRevealingClue(true);
      const res = await postRevealDailyClue();
      setDaily((prev) =>
        prev
          ? {
              ...prev,
              revealedClues: res.revealedClues,
              progress: res.progress,
            }
          : prev
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Could not reveal next clue.'
      );
    } finally {
      setRevealingClue(false);
    }
  };

  const handleSubmitGuess = async (guess: string) => {
    if (!daily || submittingGuess) {
      return;
    }
    try {
      setSubmittingGuess(true);
      const res = await postDailyGuess(guess);
      setDaily((prev) =>
        prev
          ? {
              ...prev,
              revealedClues: res.revealedClues,
              progress: res.progress,
              statistics: res.statistics,
              community: res.community,
              leaderboard: res.leaderboard,
              playerRank: res.playerRank,
              reveal: res.reveal ?? prev.reveal,
            }
          : prev
      );

      if (!res.correct && !res.progress.completed) {
        setFeedback(res.message);
        setCloseGuess(Boolean(res.closeGuess));
        setShakeKey((k) => k + 1);
      } else {
        setFeedback(null);
        setCloseGuess(false);
        if (res.correct) {
          setJustSolved(true);
        }
      }
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Failed to submit your guess.'
      );
    } finally {
      setSubmittingGuess(false);
    }
  };

  const handleShareToComments = async (note?: string) => {
    if (!daily || sharingComment) {
      return;
    }
    try {
      setSharingComment(true);
      const res = await postShareComment(note);
      if (res.shared) {
        setDaily((prev) => (prev ? { ...prev, commentShared: true } : prev));
        showToast(res.message);
      }
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : 'Could not post comment. Try Copy instead!'
      );
    } finally {
      setSharingComment(false);
    }
  };

  const handleSubscribeSubreddit = async () => {
    if (subscribed || subscribing) {
      return;
    }
    try {
      setSubscribing(true);
      const res = await postSubscribeSubreddit();
      if (res.subscribed) {
        setSubscribed(true);
        showToast(res.message);
      }
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Could not join subreddit.'
      );
    } finally {
      setSubscribing(false);
    }
  };

  const rank = daily
    ? getDetectiveRank(daily.statistics.totalSolved, daily.statistics.bestStreak)
    : null;

  return (
    <div className="min-h-screen w-full flex flex-col">
      {/* Compact Sticky Top Header */}
      <header className="sticky top-0 z-30 border-b border-violet-400/20 bg-[#0b1024]/95 backdrop-blur-md">
        <div className="max-w-xl mx-auto px-4 py-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            {daily?.snoovatarUrl && (
              <img
                src={daily.snoovatarUrl}
                alt={`u/${daily.username}`}
                className="w-8 h-8 rounded-full border border-violet-400/40 bg-slate-900 object-cover shrink-0"
              />
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-base sm:text-lg font-black tracking-tight text-white">
                  {GAME_TITLE}
                </span>
                <span className="hidden sm:inline text-[10px] font-bold uppercase tracking-[0.18em] text-amber-300 bg-amber-400/10 border border-amber-300/25 rounded-full px-2 py-0.5">
                  {GAME_SUBTITLE}
                </span>
              </div>
              {daily && rank && (
                <p className="text-[11px] text-slate-400 truncate">
                  u/{daily.username} • {rank.badge} {rank.title}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {daily && (
              <button
                type="button"
                onClick={() => setStatsOpen(true)}
                aria-label="Open daily statistics"
                className="h-8 px-2.5 rounded-xl bg-slate-900/90 border border-slate-700 hover:border-cyan-400/50 text-xs font-bold text-amber-300 flex items-center gap-1.5 cursor-pointer transition-colors focus:outline-none focus:ring-2 focus:ring-cyan-400"
              >
                <span>🔥 {daily.statistics.currentStreak}</span>
                <span className="text-slate-600">|</span>
                <span className="text-cyan-200">Stats</span>
              </button>
            )}
          </div>
        </div>

        {/* Mode Switcher */}
        <div className="max-w-xl mx-auto px-4 pb-2 flex gap-2">
          <button
            type="button"
            onClick={() => setTab('daily')}
            className={`flex-1 h-8 rounded-lg text-xs font-bold transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-cyan-400 ${
              tab === 'daily'
                ? 'bg-violet-500/25 text-white border border-violet-400/50'
                : 'bg-slate-900/60 text-slate-400 border border-transparent hover:text-slate-200'
            }`}
          >
            🔎 Daily Mystery
          </button>
          <button
            type="button"
            onClick={() => setTab('practice')}
            className={`flex-1 h-8 rounded-lg text-xs font-bold transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-cyan-400 ${
              tab === 'practice'
                ? 'bg-cyan-500/20 text-white border border-cyan-400/50'
                : 'bg-slate-900/60 text-slate-400 border border-transparent hover:text-slate-200'
            }`}
          >
            🗂️ Practice Archive
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-xl w-full mx-auto px-4 py-4 pb-8">
        {tab === 'practice' ? (
          <PracticeView />
        ) : loading ? (
          <div className="rounded-2xl border border-violet-400/20 bg-[#121938]/80 p-10 text-center space-y-3">
            <div className="w-9 h-9 mx-auto rounded-full border-2 border-cyan-400 border-t-transparent animate-spin" />
            <p className="text-sm text-slate-300">Loading today’s case...</p>
          </div>
        ) : error || !daily ? (
          <div className="rounded-2xl border border-rose-500/40 bg-rose-950/40 p-6 text-center space-y-3">
            <h2 className="text-base font-bold text-white">
              Could not load today’s mystery
            </h2>
            <p className="text-sm text-rose-200">
              {error ?? 'Please check your connection and try again.'}
            </p>
            <button
              type="button"
              onClick={() => void reloadDaily()}
              className="h-10 px-5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm cursor-pointer"
            >
              Try Again
            </button>
          </div>
        ) : daily.progress.completed && daily.reveal ? (
          <ResultCard
            username={daily.username}
            snoovatarUrl={daily.snoovatarUrl}
            subredditName={daily.subredditName}
            puzzle={daily.puzzle}
            progress={daily.progress}
            reveal={daily.reveal}
            statistics={daily.statistics}
            community={daily.community}
            leaderboard={daily.leaderboard}
            playerRank={daily.playerRank}
            justSolved={justSolved}
            commentShared={daily.commentShared}
            sharingComment={sharingComment}
            subscribed={subscribed}
            subscribing={subscribing}
            onShareToComments={handleShareToComments}
            onSubscribeSubreddit={handleSubscribeSubreddit}
            onOpenPractice={() => setTab('practice')}
            onOpenPitch={() => setPitchOpen(true)}
          />
        ) : (
          <PuzzleBoard
            puzzleNumber={daily.puzzle.puzzleNumber}
            dateLabel={daily.puzzle.dateKey}
            category={daily.puzzle.category}
            difficulty={daily.puzzle.difficulty}
            revealedClues={daily.revealedClues}
            guessesUsed={daily.progress.guessesUsed}
            wrongGuesses={daily.progress.wrongGuesses}
            feedbackMessage={feedback}
            closeGuess={closeGuess}
            shakeKey={shakeKey}
            submitting={submittingGuess}
            revealingClue={revealingClue}
            onSubmitGuess={handleSubmitGuess}
            onRevealNextClue={handleRevealNextClue}
          />
        )}
      </main>

      {daily && (
        <StatsModal
          open={statsOpen}
          username={daily.username}
          stats={daily.statistics}
          onClose={() => setStatsOpen(false)}
        />
      )}

      <PitchMysteryModal open={pitchOpen} onClose={() => setPitchOpen(false)} />
    </div>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
