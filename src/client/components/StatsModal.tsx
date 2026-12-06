import type { PlayerStatistics } from '../../shared/types/game';

type StatsModalProps = {
  open: boolean;
  username: string;
  stats: PlayerStatistics;
  onClose: () => void;
};

export const StatsModal = ({
  open,
  username,
  stats,
  onClose,
}: StatsModalProps) => {
  if (!open) {
    return null;
  }

  const solveRate =
    stats.totalCompleted > 0
      ? Math.round((stats.totalSolved / stats.totalCompleted) * 100)
      : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="stats-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-2xl border border-violet-400/25 bg-[#111734] p-5 shadow-2xl animate-fade-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2
              id="stats-modal-title"
              className="text-lg font-bold text-white"
            >
              Daily Stats
            </h2>
            <p className="text-xs text-slate-400">u/{username}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close statistics"
            className="w-9 h-9 rounded-full bg-slate-800/80 text-slate-300 hover:text-white hover:bg-slate-700 flex items-center justify-center cursor-pointer transition-colors focus:outline-none focus:ring-2 focus:ring-cyan-400"
          >
            ✕
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-slate-900/70 border border-slate-700/60 p-3 text-center">
            <div className="text-2xl font-extrabold text-cyan-300">
              {stats.totalCompleted}
            </div>
            <div className="text-xs text-slate-400 mt-0.5">Completed</div>
          </div>

          <div className="rounded-xl bg-slate-900/70 border border-slate-700/60 p-3 text-center">
            <div className="text-2xl font-extrabold text-amber-300">
              {stats.averageScore}
            </div>
            <div className="text-xs text-slate-400 mt-0.5">Avg Score</div>
          </div>

          <div className="rounded-xl bg-slate-900/70 border border-slate-700/60 p-3 text-center">
            <div className="text-2xl font-extrabold text-violet-300">
              🔥 {stats.currentStreak}
            </div>
            <div className="text-xs text-slate-400 mt-0.5">Current Streak</div>
          </div>

          <div className="rounded-xl bg-slate-900/70 border border-slate-700/60 p-3 text-center">
            <div className="text-2xl font-extrabold text-emerald-300">
              🏆 {stats.bestStreak}
            </div>
            <div className="text-xs text-slate-400 mt-0.5">Best Streak</div>
          </div>
        </div>

        <div className="mt-4 rounded-xl bg-indigo-950/60 border border-violet-500/20 px-3.5 py-2.5 flex items-center justify-between text-xs">
          <span className="text-slate-300">Solve Rate</span>
          <span className="font-semibold text-cyan-300">
            {solveRate}% ({stats.totalSolved}/{stats.totalCompleted})
          </span>
        </div>
      </div>
    </div>
  );
};
