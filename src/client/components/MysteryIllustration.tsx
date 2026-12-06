import type { PuzzleCategory } from '../../shared/types/game';

type MysteryIllustrationProps = {
  category: PuzzleCategory;
  revealed: boolean;
  emoji?: string | undefined;
  answerLabel?: string | undefined;
  compact?: boolean | undefined;
};

const CATEGORY_GRADIENTS: Record<PuzzleCategory, [string, string]> = {
  Animal: ['#22d3ee', '#8b5cf6'],
  'Famous Landmark': ['#f59e0b', '#ec4899'],
  Food: ['#fbbf24', '#f97316'],
  'Natural Phenomenon': ['#34d399', '#38bdf8'],
  'Fictional Creature': ['#c084fc', '#f43f5e'],
  Science: ['#38bdf8', '#6366f1'],
  'Everyday Item': ['#a78bfa', '#22d3ee'],
  Object: ['#fbbf24', '#8b5cf6'],
};

export const MysteryIllustration = ({
  category,
  revealed,
  emoji,
  answerLabel,
  compact = false,
}: MysteryIllustrationProps) => {
  const [startColor, endColor] = CATEGORY_GRADIENTS[category];
  const sizeClass = compact ? 'w-16 h-16' : 'w-24 h-24';

  if (revealed && emoji) {
    return (
      <div
        className={`relative ${sizeClass} mx-auto flex items-center justify-center rounded-2xl border border-amber-300/40 bg-gradient-to-br from-violet-500/25 via-indigo-900/60 to-cyan-500/25 shadow-lg shadow-violet-950/50 animate-reveal-pop`}
        role="img"
        aria-label={answerLabel ? `Revealed mystery: ${answerLabel}` : 'Revealed mystery'}
      >
        <svg
          className="absolute inset-0 w-full h-full opacity-40 pointer-events-none"
          viewBox="0 0 100 100"
          aria-hidden="true"
        >
          <defs>
            <radialGradient id="reveal-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={startColor} stopOpacity="0.8" />
              <stop offset="100%" stopColor={endColor} stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="50" cy="50" r="46" fill="url(#reveal-glow)" />
          <circle
            cx="50"
            cy="50"
            r="42"
            fill="none"
            stroke="#fbbf24"
            strokeWidth="1.2"
            strokeDasharray="4 4"
          />
        </svg>
        <span className={compact ? 'text-3xl relative z-10' : 'text-5xl relative z-10'}>
          {emoji}
        </span>
      </div>
    );
  }

  return (
    <div
      className={`relative ${sizeClass} mx-auto flex items-center justify-center rounded-2xl border border-violet-400/30 bg-indigo-950/70 shadow-inner`}
      role="img"
      aria-label={`Unsolved ${category} mystery`}
    >
      <svg
        className="w-full h-full p-2"
        viewBox="0 0 100 100"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="mystery-ring" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={startColor} />
            <stop offset="100%" stopColor={endColor} />
          </linearGradient>
        </defs>
        <circle
          cx="50"
          cy="50"
          r="42"
          fill="none"
          stroke="url(#mystery-ring)"
          strokeWidth="2.5"
          strokeDasharray="6 5"
          opacity="0.85"
        />
        <circle
          cx="50"
          cy="50"
          r="31"
          fill="url(#mystery-ring)"
          opacity="0.16"
        />
        <text
          x="50"
          y="63"
          textAnchor="middle"
          fill="#fbbf24"
          fontSize="40"
          fontWeight="800"
          fontFamily="ui-sans-serif, system-ui, sans-serif"
        >
          ?
        </text>
      </svg>
    </div>
  );
};
