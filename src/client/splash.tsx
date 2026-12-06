import './index.css';

import { context, requestExpandedMode } from '@devvit/web/client';
import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  DIFFICULTY_LABELS,
  GAME_SUBTITLE,
  GAME_TAGLINE,
  GAME_TITLE,
} from '../shared/constants/game';
import type { DailyGameState } from '../shared/types/game';
import { getDetectiveRank } from '../shared/utils/normalize';
import { MysteryIllustration } from './components/MysteryIllustration';
import { fetchDailyState } from './services/apiClient';

export const Splash = () => {
  const [daily, setDaily] = useState<DailyGameState | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const state = await fetchDailyState();
        if (active) {
          setDaily(state);
        }
      } catch {
        // Splash remains playable even if preview fetch fails
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  const username = daily?.username ?? context.username ?? 'detective';
  const completed = daily?.progress.completed ?? false;
  const streak = daily?.statistics.currentStreak ?? 0;
  const rank = daily
    ? getDetectiveRank(daily.statistics.totalSolved, daily.statistics.bestStreak)
    : null;

  return (
    <main className="h-screen w-full overflow-hidden flex items-center justify-center p-3">
      <div className="w-full max-w-md rounded-2xl border border-violet-400/25 bg-[#101633]/95 px-5 py-4 text-center shadow-2xl shadow-violet-950/60 animate-fade-slide-up">
        {/* Compact Case Header */}
        <div className="flex items-center justify-between gap-2 text-[11px] mb-2.5">
          <span className="inline-flex items-center rounded-md bg-cyan-400/10 border border-cyan-300/30 px-2 py-0.5 font-bold uppercase tracking-wider text-cyan-200">
            {daily ? `Case #${daily.puzzle.puzzleNumber}` : 'Daily Case'}
          </span>
          <span className="text-slate-400 font-medium">
            {daily?.puzzle.dateKey ?? 'Today'}
          </span>
          {streak > 0 ? (
            <span className="inline-flex items-center rounded-md bg-amber-400/15 border border-amber-300/30 px-2 py-0.5 font-bold text-amber-300">
              🔥 {streak}d
            </span>
          ) : (
            <span className="text-slate-400 font-medium">
              {rank ? `${rank.badge} ${rank.title}` : 'Daily Edition'}
            </span>
          )}
        </div>

        <div className="flex items-center justify-center gap-3.5 text-left my-2">
          <div className="shrink-0">
            <MysteryIllustration
              category={daily?.puzzle.category ?? 'Object'}
              revealed={Boolean(completed && daily?.reveal)}
              emoji={daily?.reveal?.emoji}
              answerLabel={daily?.reveal?.answer}
              compact
            />
          </div>
          <div className="min-w-0">
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white leading-none">
              {GAME_TITLE}
            </h1>
            <p className="text-[11px] font-extrabold uppercase tracking-[0.22em] text-amber-300 mt-1">
              {GAME_SUBTITLE}
            </p>
            <p className="mt-1.5 text-xs text-slate-300">{GAME_TAGLINE}</p>
          </div>
        </div>

        {!loading && daily && (
          <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
            <span className="rounded-full bg-violet-500/20 border border-violet-400/30 px-2.5 py-0.5 text-xs font-semibold text-violet-200">
              {daily.puzzle.category}
            </span>
            <span className="rounded-full bg-slate-800/90 border border-slate-700 px-2.5 py-0.5 text-xs font-semibold text-amber-300">
              {DIFFICULTY_LABELS[daily.puzzle.difficulty]}
            </span>
            {daily.community.totalPlayers > 0 && (
              <span className="rounded-full bg-slate-800/90 border border-slate-700 px-2.5 py-0.5 text-xs text-slate-300">
                👥 {daily.community.totalPlayers} played
              </span>
            )}
          </div>
        )}

        <div className="mt-4">
          <button
            type="button"
            onClick={(e) => requestExpandedMode(e.nativeEvent, 'game')}
            className="w-full h-11 rounded-xl bg-gradient-to-r from-amber-400 via-amber-300 to-cyan-300 hover:brightness-105 text-slate-950 font-black text-sm sm:text-base cursor-pointer transition-all shadow-lg shadow-amber-950/40 focus:outline-none focus:ring-2 focus:ring-cyan-300"
          >
            {completed
              ? `View Today’s Result (${daily?.progress.score ?? 0}/100)`
              : 'Start Mystery'}
          </button>
        </div>

        <div className="mt-2.5 flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
          {daily?.snoovatarUrl && (
            <img
              src={daily.snoovatarUrl}
              alt=""
              className="w-4 h-4 rounded-full object-cover border border-slate-600"
            />
          )}
          <span>
            u/{username} • One shared mystery every day
          </span>
        </div>
      </div>
    </main>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Splash />
  </StrictMode>
);
