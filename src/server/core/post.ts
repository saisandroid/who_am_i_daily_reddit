import { reddit } from '@devvit/web/server';
import { getDailyPuzzleForDateKey, getUtcDateKey } from '../services/puzzleService';

export const createPost = async () => {
  const dateKey = getUtcDateKey();
  const puzzle = getDailyPuzzleForDateKey(dateKey);

  return await reddit.submitCustomPost({
    title: `Who Am I? — Daily Mystery #${puzzle.puzzleNumber} (${dateKey})`,
    postData: {
      game: 'who-am-i-daily',
      version: 1,
      createdDateKey: dateKey,
    },
  });
};
