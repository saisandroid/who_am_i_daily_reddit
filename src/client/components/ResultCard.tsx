import { useEffect, useState, type CSSProperties } from 'react';
import { showToast } from '@devvit/web/client';
import {
  COMMUNITY_CTA,
  MAX_CLUES,
  MAX_GUESSES,
} from '../../shared/constants/game';
import type {
  DailyCommunityStats,
  DailyLeaderboardEntry,
  PlayerDailyProgress,
  PlayerStatistics,
  PublicPuzzleSummary,
  RevealedPuzzleAnswer,
} from '../../shared/types/game';
import {
  buildShareableResultText,
  getDetectiveRank,
} from '../../shared/utils/normalize';
import { MysteryIllustration } from './MysteryIllustration';

type ResultCardProps = {
  username: string;
  snoovatarUrl?: string | undefined;
  subredditName: string;
  puzzle: PublicPuzzleSummary;
  progress: PlayerDailyProgress;
  reveal: RevealedPuzzleAnswer;
  statistics: PlayerStatistics;
  community: DailyCommunityStats;
  leaderboard: DailyLeaderboardEntry[];
  playerRank?: number | undefined;
  justSolved?: boolean | undefined;
  commentShared: boolean;
  sharingComment: boolean;
  subscribed: boolean;
  subscribing: boolean;
  onShareToComments: (note?: string) => Promise<void>;
  onSubscribeSubreddit: () => Promise<void>;
  onOpenPractice: () => void;
  onOpenPitch: () => void;
};

type ConfettiSpec = {
  tx: string;
  ty: string;
  rot: string;
  color: string;
  delay: string;
};

const CONFETTI_BURST: readonly ConfettiSpec[] = [
  { tx: '-88px', ty: '-74px', rot: '-210deg', color: '#fbbf24', delay: '0ms' },
  { tx: '-54px', ty: '-98px', rot: '180deg', color: '#22d3ee', delay: '30ms' },
  { tx: '-18px', ty: '-105px', rot: '-160deg', color: '#a78bfa', delay: '50ms' },
  { tx: '22px', ty: '-102px', rot: '220deg', color: '#34d399', delay: '20ms' },
  { tx: '60px', ty: '-92px', rot: '-260deg', color: '#fbbf24', delay: '40ms' },
  { tx: '92px', ty: '-68px', rot: '290deg', color: '#22d3ee', delay: '10ms' },
  { tx: '-74px', ty: '-36px', rot: '140deg', color: '#f472b6', delay: '60ms' },
  { tx: '76px', ty: '-32px', rot: '-140deg', color: '#a78bfa', delay: '55ms' },
  { tx: '-40px', ty: '-62px', rot: '310deg', color: '#34d399', delay: '35ms' },
  { tx: '44px', ty: '-58px', rot: '-290deg', color: '#f472b6', delay: '45ms' },
];

const formatUtcCountdown = (): string => {
  const now = new Date();
  const nextMidnight = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate() + 1,
    0,
    0,
    0
  );
  const diffSec = Math.max(0, Math.floor((nextMidnight - now.getTime()) / 1000));
  const hours = String(Math.floor(diffSec / 3600)).padStart(2, '0');
  const mins = String(Math.floor((diffSec % 3600) / 60)).padStart(2, '0');
  const secs = String(diffSec % 60).padStart(2, '0');
  return `${hours}:${mins}:${secs}`;
};

const getMedal = (rank: number): string => {
  if (rank === 1) return '🥇';
  if (rank === 2) return '🥈';
  if (rank === 3) return '🥉';
  return `#${rank}`;
};

export const ResultCard = ({
  username,
  snoovatarUrl,
  subredditName,
  puzzle,
  progress,
  reveal,
  statistics,
  community,
  leaderboard,
  playerRank,
  justSolved = false,
  commentShared,
  sharingComment,
  subscribed,
  subscribing,
  onShareToComments,
  onSubscribeSubreddit,
  onOpenPractice,
  onOpenPitch,
}: ResultCardProps) => {
  const [commentNote, setCommentNote] = useState('');
  const [countdown, setCountdown] = useState<string>(() => formatUtcCountdown());
  const rank = getDetectiveRank(statistics.totalSolved, statistics.bestStreak);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCountdown(formatUtcCountdown());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const shareText = buildShareableResultText({
    puzzleNumber: puzzle.puzzleNumber,
    dateKey: puzzle.dateKey,
    solved: progress.solved,
    score: progress.score,
    cluesUsed: progress.revealedClueCount,
    guessesUsed: progress.guessesUsed,
    streak: statistics.currentStreak,
    note: commentNote,
  });

  const handleCopyResult = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      showToast('Result copied to clipboard! Paste it in the comments.');
    } catch {
      showToast('Unable to access clipboard. Select and copy the preview below.');
    }
  };

  const maxClueCount = Math.max(1, ...community.clueDistribution);

  return (
    <div className="space-y-4 animate-reveal-pop">
      {/* Signature Mystery Reveal Card */}
      <section className="relative overflow-hidden rounded-3xl border border-amber-300/35 bg-gradient-to-b from-[#1a1f4a] via-[#121836] to-[#0e132c] p-5 text-center shadow-2xl shadow-violet-950/60">
        {justSolved && progress.solved && (
          <div
            className="pointer-events-none absolute left-1/2 top-24 z-20"
            aria-hidden="true"
          >
            {CONFETTI_BURST.map((piece, idx) => {
              const style: CSSProperties & {
                '--tx': string;
                '--ty': string;
                '--rot': string;
              } = {
                backgroundColor: piece.color,
                animationDelay: piece.delay,
                '--tx': piece.tx,
                '--ty': piece.ty,
                '--rot': piece.rot,
              };
              return (
                <span key={idx} className="confetti-piece" style={style} />
              );
            })}
          </div>
        )}

        <div className="flex items-center justify-between text-xs mb-3">
          <span className="font-bold uppercase tracking-[0.18em] text-cyan-300">
            WHO WAS IT?
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-900/80 border border-slate-700 px-2.5 py-0.5 text-[11px] font-semibold text-amber-200">
            {snoovatarUrl && (
              <img
                src={snoovatarUrl}
                alt=""
                className="w-4 h-4 rounded-full object-cover"
              />
            )}
            <span>
              {rank.badge} {rank.title}
            </span>
          </span>
        </div>

        <MysteryIllustration
          category={puzzle.category}
          revealed
          emoji={reveal.emoji}
          answerLabel={reveal.answer}
        />

        <h2 className="mt-3.5 text-3xl sm:text-4xl font-black tracking-tight text-white uppercase">
          {reveal.answer}
        </h2>

        <p
          className={`mt-1 text-sm sm:text-base font-semibold ${
            progress.solved ? 'text-emerald-300' : 'text-amber-300'
          }`}
        >
          {progress.solved
            ? `Nice work, u/${username} — you solved today’s mystery!`
            : 'Tough case today — come back tomorrow for a fresh mystery!'}
        </p>

        {/* Live Countdown + Daily Rank Pill */}
        <div className="mt-2.5 flex flex-wrap items-center justify-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-900/80 border border-slate-700 px-3 py-1 text-slate-300 font-mono">
            ⏳ Next Mystery in <strong className="text-cyan-300">{countdown}</strong>
          </span>
          {playerRank !== undefined && progress.solved && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/15 border border-amber-300/35 px-3 py-1 text-amber-200 font-bold">
              🏆 Ranked #{playerRank} today
            </span>
          )}
        </div>

        {/* Metrics Grid */}
        <div className="mt-4 grid grid-cols-4 gap-2">
          <div className="rounded-xl bg-slate-900/75 border border-slate-700/60 p-2.5">
            <div className="text-lg sm:text-xl font-extrabold text-amber-300">
              {progress.score}
            </div>
            <div className="text-[10px] uppercase tracking-wider text-slate-400">
              Score
            </div>
          </div>
          <div className="rounded-xl bg-slate-900/75 border border-slate-700/60 p-2.5">
            <div className="text-lg sm:text-xl font-extrabold text-cyan-300">
              {progress.revealedClueCount}/{MAX_CLUES}
            </div>
            <div className="text-[10px] uppercase tracking-wider text-slate-400">
              Clues
            </div>
          </div>
          <div className="rounded-xl bg-slate-900/75 border border-slate-700/60 p-2.5">
            <div className="text-lg sm:text-xl font-extrabold text-violet-300">
              {progress.guessesUsed}/{MAX_GUESSES}
            </div>
            <div className="text-[10px] uppercase tracking-wider text-slate-400">
              Guesses
            </div>
          </div>
          <div className="rounded-xl bg-slate-900/75 border border-slate-700/60 p-2.5">
            <div className="text-lg sm:text-xl font-extrabold text-orange-300">
              🔥 {statistics.currentStreak}
            </div>
            <div className="text-[10px] uppercase tracking-wider text-slate-400">
              Streak
            </div>
          </div>
        </div>

        {/* Surprising Explanation */}
        <div className="mt-4 rounded-2xl bg-indigo-950/70 border border-violet-400/25 p-3.5 text-left">
          <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300 mb-1">
            Did You Know?
          </div>
          <p className="text-sm leading-relaxed text-slate-200">
            {reveal.explanation}
          </p>
        </div>

        {/* Community Clue Distribution Histogram */}
        {community.totalPlayers > 0 && (
          <div className="mt-4 rounded-2xl bg-slate-950/60 border border-slate-800 p-3.5 text-left">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-300">
                Which Clue Cracked It?
              </span>
              <span className="text-[11px] text-slate-400">
                👥 {community.totalPlayers} played • {community.solveRate}% solved
              </span>
            </div>
            <div className="space-y-1.5">
              {community.clueDistribution.map((count, index) => {
                const clueNum = index + 1;
                const isMine =
                  progress.solved && progress.revealedClueCount === clueNum;
                const widthPct =
                  count > 0 ? Math.max(8, Math.round((count / maxClueCount) * 100)) : 4;
                return (
                  <div
                    key={clueNum}
                    className="flex items-center gap-2 text-xs"
                  >
                    <span
                      className={`w-12 font-semibold ${
                        isMine ? 'text-amber-300' : 'text-slate-400'
                      }`}
                    >
                      Clue {clueNum}
                    </span>
                    <div className="flex-1 h-4 rounded-md bg-slate-900 overflow-hidden">
                      <div
                        className={`h-full rounded-md transition-all ${
                          isMine
                            ? 'bg-gradient-to-r from-amber-400 to-cyan-400'
                            : 'bg-violet-500/60'
                        }`}
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                    <span
                      className={`w-7 text-right font-mono text-[11px] ${
                        isMine ? 'text-amber-300 font-bold' : 'text-slate-400'
                      }`}
                    >
                      {count}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Top Detectives Today Leaderboard */}
      {leaderboard.length > 0 && (
        <section className="rounded-2xl border border-violet-400/25 bg-[#101735]/95 p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300">
              🏆 Top Detectives Today
            </h3>
            <span className="text-[11px] text-slate-400">
              Server-verified scores
            </span>
          </div>
          <div className="divide-y divide-slate-800/80">
            {leaderboard.map((entry) => {
              const isMe =
                entry.username.toLowerCase() === username.toLowerCase();
              return (
                <div
                  key={`${entry.rank}-${entry.username}`}
                  className={`py-2 flex items-center justify-between text-xs ${
                    isMe ? 'text-amber-200 font-bold' : 'text-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-6 text-center font-bold">
                      {getMedal(entry.rank)}
                    </span>
                    <span className="truncate">
                      u/{entry.username}
                      {isMe ? ' (You)' : ''}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0 font-mono">
                    <span className="text-slate-400">
                      {entry.cluesUsed}/{MAX_CLUES} clues
                    </span>
                    <span className="text-cyan-300 font-bold w-12 text-right">
                      {entry.score} pts
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Reddit Community Discussion, Share & Tomorrow Re-engagement */}
      <section className="rounded-2xl border border-cyan-400/25 bg-[#101735]/95 p-4 space-y-3">
        <div>
          <h3 className="text-sm font-bold text-white">
            Join the Reddit Discussion
          </h3>
          <p className="text-xs text-cyan-200/90 mt-0.5">{COMMUNITY_CTA}</p>
        </div>

        <div>
          <label
            htmlFor="share-note-input"
            className="block text-[11px] text-slate-400 mb-1"
          >
            Optional spoiler-free note (which clue clicked for you?)
          </label>
          <input
            id="share-note-input"
            type="text"
            value={commentNote}
            onChange={(e) => setCommentNote(e.target.value)}
            maxLength={240}
            placeholder="e.g. Clue #2 gave it away instantly!"
            className="w-full h-10 rounded-xl bg-slate-950/80 border border-slate-700 px-3 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/30"
          />
        </div>

        <pre className="rounded-xl bg-slate-950/80 border border-slate-800 p-3 text-xs text-slate-200 whitespace-pre-wrap font-mono leading-relaxed">
          {shareText}
        </pre>

        <div className="flex flex-col sm:flex-row gap-2">
          <button
            type="button"
            disabled={sharingComment || commentShared}
            onClick={() => void onShareToComments(commentNote)}
            className="flex-1 h-11 rounded-xl bg-gradient-to-r from-amber-400 to-cyan-400 hover:brightness-105 disabled:opacity-55 text-slate-950 font-extrabold text-sm cursor-pointer transition-all focus:outline-none focus:ring-2 focus:ring-cyan-300"
          >
            {commentShared
              ? '✓ Shared in Comments'
              : sharingComment
                ? 'Posting...'
                : '💬 Post Result to Comments'}
          </button>

          <button
            type="button"
            onClick={() => void handleCopyResult()}
            className="h-11 px-4 rounded-xl border border-violet-400/40 bg-violet-500/15 hover:bg-violet-500/25 text-violet-100 font-semibold text-sm cursor-pointer transition-colors focus:outline-none focus:ring-2 focus:ring-violet-300"
          >
            📋 Copy
          </button>
        </div>

        {/* Next-Step Re-engagement Row */}
        <div className="pt-2.5 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            disabled={subscribed || subscribing}
            onClick={() => void onSubscribeSubreddit()}
            className="h-9 px-3 rounded-xl border border-emerald-400/35 bg-emerald-500/10 hover:bg-emerald-500/20 disabled:opacity-60 text-emerald-200 text-xs font-bold cursor-pointer transition-colors"
          >
            {subscribed
              ? `✓ Joined r/${subredditName}`
              : subscribing
                ? 'Joining...'
                : `🔔 Join r/${subredditName}`}
          </button>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onOpenPitch}
              className="text-xs font-bold text-cyan-300 hover:text-cyan-200 cursor-pointer"
            >
              💡 Pitch a Mystery
            </button>
            <button
              type="button"
              onClick={onOpenPractice}
              className="text-xs font-bold text-amber-300 hover:text-amber-200 cursor-pointer underline underline-offset-4"
            >
              Practice Archive →
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
