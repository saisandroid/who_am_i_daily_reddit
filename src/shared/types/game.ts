export type PuzzleCategory =
  | 'Animal'
  | 'Famous Landmark'
  | 'Food'
  | 'Natural Phenomenon'
  | 'Fictional Creature'
  | 'Science'
  | 'Everyday Item'
  | 'Object';

export type PuzzleDifficulty = 'easy' | 'medium' | 'hard';

export type PuzzleVisualKey =
  | 'octopus'
  | 'aurora'
  | 'compass'
  | 'croissant'
  | 'colosseum'
  | 'phoenix'
  | 'blackhole'
  | 'umbrella'
  | 'chameleon'
  | 'machupicchu'
  | 'lightning'
  | 'hourglass'
  | 'honey'
  | 'dna'
  | 'kraken'
  | 'zipper'
  | 'narwhal'
  | 'petra'
  | 'komodo'
  | 'eiffel'
  | 'ramen'
  | 'eclipse'
  | 'minotaur'
  | 'photosynthesis'
  | 'paperclip'
  | 'kaleidoscope'
  | 'mantisshrimp'
  | 'greatwall'
  | 'bioluminescence'
  | 'origami';

export type PublicPuzzleSummary = {
  id: string;
  puzzleNumber: number;
  dateKey: string;
  category: PuzzleCategory;
  difficulty: PuzzleDifficulty;
  totalClues: number;
  visualKey: PuzzleVisualKey;
};

export type RevealedPuzzleAnswer = {
  answer: string;
  explanation: string;
  visualKey: PuzzleVisualKey;
  emoji: string;
};

export type PlayerDailyProgress = {
  puzzleId: string;
  dateKey: string;
  revealedClueCount: number;
  guessesUsed: number;
  wrongGuesses: string[];
  completed: boolean;
  solved: boolean;
  score: number;
  completedAt?: number;
};

export type PlayerStatistics = {
  totalCompleted: number;
  totalSolved: number;
  currentStreak: number;
  bestStreak: number;
  totalPoints: number;
  averageScore: number;
  lastCompletedDateKey?: string;
};

export type DailyLeaderboardEntry = {
  rank: number;
  username: string;
  score: number;
  cluesUsed: number;
};

export type DailyCommunityStats = {
  totalPlayers: number;
  totalSolved: number;
  solveRate: number;
  averageScore: number;
  clueDistribution: [number, number, number, number, number];
  failedCount: number;
};

export type DailyGameState = {
  username: string;
  snoovatarUrl?: string | undefined;
  isAuthenticated: boolean;
  postId: string;
  subredditName: string;
  puzzle: PublicPuzzleSummary;
  revealedClues: string[];
  progress: PlayerDailyProgress;
  statistics: PlayerStatistics;
  community: DailyCommunityStats;
  leaderboard: DailyLeaderboardEntry[];
  playerRank?: number | undefined;
  reveal?: RevealedPuzzleAnswer | undefined;
  commentShared: boolean;
};

export type SubscribeResponse = {
  subscribed: boolean;
  message: string;
};

export type SuggestionResponse = {
  accepted: boolean;
  message: string;
};

export type GuessResponse = {
  correct: boolean;
  closeGuess?: boolean | undefined;
  message: string;
  progress: PlayerDailyProgress;
  revealedClues: string[];
  statistics: PlayerStatistics;
  community: DailyCommunityStats;
  leaderboard: DailyLeaderboardEntry[];
  playerRank?: number | undefined;
  reveal?: RevealedPuzzleAnswer | undefined;
};

export type RevealClueResponse = {
  revealedClues: string[];
  progress: PlayerDailyProgress;
};

export type ShareCommentResponse = {
  shared: boolean;
  commentId?: string;
  message: string;
};

export type PracticePuzzleOption = {
  id: string;
  puzzleNumber: number;
  category: PuzzleCategory;
  difficulty: PuzzleDifficulty;
  visualKey: PuzzleVisualKey;
};

export type PracticePuzzleState = {
  puzzle: PracticePuzzleOption;
  revealedClues: string[];
  revealedClueCount: number;
  guessesUsed: number;
  wrongGuesses: string[];
  completed: boolean;
  solved: boolean;
  score: number;
  reveal?: RevealedPuzzleAnswer | undefined;
};

export type PracticeListResponse = {
  puzzles: PracticePuzzleOption[];
};

export type ApiErrorResponse = {
  status: 'error';
  message: string;
};
