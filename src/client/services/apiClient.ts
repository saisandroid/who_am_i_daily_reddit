import type {
  DailyGameState,
  GuessResponse,
  PracticeListResponse,
  PracticePuzzleState,
  RevealClueResponse,
  ShareCommentResponse,
  SubscribeResponse,
  SuggestionResponse,
} from '../../shared/types/game';

export type PracticeGuessApiResponse = {
  state: PracticePuzzleState;
  correct: boolean;
  closeGuess?: boolean | undefined;
  message: string;
};

const extractErrorMessage = (payload: unknown, fallback: string): string => {
  if (
    typeof payload === 'object' &&
    payload !== null &&
    'message' in payload &&
    typeof payload.message === 'string'
  ) {
    return payload.message;
  }
  return fallback;
};

const requestJson = async <T>(
  url: string,
  options?: RequestInit
): Promise<T> => {
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers ?? {}),
    },
  });

  if (!response.ok) {
    const errPayload: unknown = await response.json().catch(() => null);
    throw new Error(
      extractErrorMessage(errPayload, `Request failed (${response.status})`)
    );
  }

  return response.json();
};

export const fetchDailyState = (): Promise<DailyGameState> =>
  requestJson<DailyGameState>('/api/daily');

export const postRevealDailyClue = (): Promise<RevealClueResponse> =>
  requestJson<RevealClueResponse>('/api/daily/reveal-clue', {
    method: 'POST',
    body: JSON.stringify({}),
  });

export const postDailyGuess = (guess: string): Promise<GuessResponse> =>
  requestJson<GuessResponse>('/api/daily/guess', {
    method: 'POST',
    body: JSON.stringify({ guess }),
  });

export const postShareComment = (
  note?: string
): Promise<ShareCommentResponse> =>
  requestJson<ShareCommentResponse>('/api/daily/share-comment', {
    method: 'POST',
    body: JSON.stringify({ note }),
  });

export const postSubscribeSubreddit = (): Promise<SubscribeResponse> =>
  requestJson<SubscribeResponse>('/api/daily/subscribe', {
    method: 'POST',
    body: JSON.stringify({}),
  });

export const postMysterySuggestion = (
  category: string,
  answer: string,
  sampleClue: string
): Promise<SuggestionResponse> =>
  requestJson<SuggestionResponse>('/api/suggestions', {
    method: 'POST',
    body: JSON.stringify({ category, answer, sampleClue }),
  });

export const fetchPracticeList = (): Promise<PracticeListResponse> =>
  requestJson<PracticeListResponse>('/api/practice/list');

export const postStartPractice = (
  puzzleId: string,
  reset = false
): Promise<PracticePuzzleState> =>
  requestJson<PracticePuzzleState>('/api/practice/start', {
    method: 'POST',
    body: JSON.stringify({ puzzleId, reset }),
  });

export const postRevealPracticeClue = (
  puzzleId: string
): Promise<PracticePuzzleState> =>
  requestJson<PracticePuzzleState>('/api/practice/reveal-clue', {
    method: 'POST',
    body: JSON.stringify({ puzzleId }),
  });

export const postPracticeGuess = (
  puzzleId: string,
  guess: string
): Promise<PracticeGuessApiResponse> =>
  requestJson<PracticeGuessApiResponse>('/api/practice/guess', {
    method: 'POST',
    body: JSON.stringify({ puzzleId, guess }),
  });
