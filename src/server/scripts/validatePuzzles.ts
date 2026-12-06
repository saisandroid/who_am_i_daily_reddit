import { CURATED_PUZZLES } from '../data/puzzles';
import { validatePuzzleDataset } from '../validators/puzzleValidator';

const result = validatePuzzleDataset(CURATED_PUZZLES);

if (!result.valid) {
  console.error('❌ Puzzle dataset validation failed:');
  for (const issue of result.issues) {
    console.error(`  - [${issue.puzzleId}] ${issue.field}: ${issue.message}`);
  }
  process.exit(1);
}

console.log(`✅ Validated ${CURATED_PUZZLES.length} curated daily puzzles with 0 issues.`);
