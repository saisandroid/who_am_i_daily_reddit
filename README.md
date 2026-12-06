# WHO AM I? — DAILY MYSTERY

**Five clues. Three guesses. One mystery.**

A Reddit-native daily guessing game built with **React 19, TypeScript, Tailwind CSS 4, Hono, and Reddit Devvit Web Interactive Posts** for the **Reddit Game of the Day Hackathon 2026**.

---

## Overview

Every day (UTC rollover), the entire Reddit community receives **one shared mystery** spanning 8 categories: *Animal, Famous Landmark, Food, Natural Phenomenon, Fictional Creature, Science, Everyday Item,* and *Object*.

Players reveal up to **5 progressive clues** and have **3 guesses** to solve the mystery in 30–90 seconds. All answer validation, scoring, streaks, and replay protection are **100% server-authoritative** and persisted in **Devvit Redis**.

---

## How to Play

1. Open the **Who Am I? — Daily Mystery** Interactive Post directly in your Reddit feed and click **Start Mystery**.
2. Read **Clue 1** and submit a guess — or click **Reveal Next Clue** (revealing a clue never costs a guess!).
3. You have **3 guesses** total and up to **5 progressive clues**.
4. Solve early for a higher score, unlock the **Signature Mystery Reveal** (custom illustration, answer, and "Did You Know?" fact), and share your spoiler-free result card in the Reddit comments.
5. Want more? Switch to the **Practice Archive** tab to play curated archive mysteries without affecting your official daily score or streak.

### Transparent Scoring Model

| Clue Used When Solved | Base Points |
|---|---:|
| Clue 1 | 100 |
| Clue 2 | 80 |
| Clue 3 | 60 |
| Clue 4 | 40 |
| Clue 5 | 20 |

- **Incorrect guess penalty**: `-5` points per wrong guess (minimum score `0`).
- **Failed puzzle (3 wrong guesses)**: `0` points, answer and explanation are revealed.
- **Anti-cheat & replay protection**: Answers never leave the server before completion, and completed daily puzzles cannot be re-scored.

---

## Technology Stack

- **Platform**: Reddit Devvit Web (`@devvit/web`, `@devvit/start`, `devvit` v0.15.4)
- **Frontend**: React 19, TypeScript 6, Tailwind CSS 4, Vite 8
- **Backend**: Hono on Devvit serverless Node.js runtime, Zod runtime validation
- **Persistence**: Devvit Redis (user-scoped progress, streaks, practice state, rate limiting, and daily community aggregates)
- **Testing**: Vitest 3 + automated puzzle dataset validation script

---

## Architecture Overview

```text
src/
├── client/
│   ├── splash.html / splash.tsx     # Fast inline Reddit feed entry card
│   ├── game.html / game.tsx         # Full expanded Interactive Post experience
│   ├── components/
│   │   ├── MysteryIllustration.tsx  # Lightweight original SVG mystery/reveal art
│   │   ├── PuzzleBoard.tsx          # Progressive clues, guess form, & progress pills
│   │   ├── ResultCard.tsx           # Signature Mystery Reveal + Reddit share panel
│   │   ├── PracticeView.tsx         # Unranked practice archive mode
│   │   └── StatsModal.tsx           # Lightweight daily stats & streaks modal
│   └── services/apiClient.ts        # Typed client API wrappers
├── server/
│   ├── index.ts                     # Hono server entry point
│   ├── core/post.ts                 # Interactive Post creator
│   ├── data/puzzles.ts              # 18 curated, validated daily mysteries
│   ├── repositories/                # Redis persistence + sliding-window rate limiter
│   ├── routes/                      # /api/*, /internal/menu/*, /internal/triggers/*
│   ├── services/                    # Puzzle engine, scoring, streaks, session logic
│   ├── validators/                  # Automated clue-leak & schema validator
│   └── __tests__/                   # Vitest unit & security test suites
└── shared/
    ├── constants/game.ts            # Scoring & game rules constants
    ├── types/game.ts                # Shared client/server types (no answers)
    └── utils/normalize.ts           # Answer normalization & spoiler-free share card
```

---

## Local Development & Devvit Setup

### Prerequisites
- **Node.js 22+** (`nvm use 22`)
- A Reddit developer account logged into Devvit CLI (`npx devvit login`)
- A private or test subreddit (< 200 members) for playtesting

### Setup & Commands

```bash
# Install dependencies
npm install

# Validate all 18 curated puzzles (checks IDs, clues, explanations, no answer leaks)
npm run validate:puzzles

# Run unit & security tests
npm run test

# Type-check all workspaces (client, server, shared)
npm run test:types

# Lint source files
npm run lint

# Production build (client + server bundles)
npm run build

# Playtest live inside a Reddit test subreddit
npx devvit playtest <your-test-subreddit>
```

### Adding New Puzzles

1. Add a new entry to `CURATED_PUZZLES` in `src/server/data/puzzles.ts` with a unique `id`, `puzzleNumber`, 5 progressive clues, normalized `acceptedAnswers`, and a surprising `explanation`.
2. Run `npm run validate:puzzles` to verify no clue accidentally leaks the answer and all required fields pass validation.

---

## Uploading to Reddit (Hackathon Submission)

Follow Reddit's private-upload workflow (do not publish for general release unless instructed):

```bash
npm run validate:puzzles && npm run test && npm run test:types && npm run lint && npm run build
npx devvit upload
```

Then install the uploaded app on your test subreddit (< 200 members) and use the subreddit moderator menu **"Create Daily Mystery Post"** (or let the `onAppInstall` trigger create the first Interactive Post automatically).

---

## Existing IP Adaptation

**Who Am I? — Daily Mystery** adapts the core progressive-clue guessing concept of our existing *Who Am I?* app into a purpose-built Reddit daily game:
- **Preserved**: Multi-category guessing identity, progressive clue discovery, and rewarding reveal feedback.
- **Redesigned for Reddit**: Replaced child-oriented UI and TTS/STT mobile flows with a sleek dark-navy daily puzzle experience for a general Reddit audience, deterministic UTC shared daily rotation, server-authoritative Redis scoring & streaks, spoiler-free Reddit comment sharing, and a Practice Archive mode.

---

## Credits & Asset Licenses

- All puzzle copy, SVG illustrations (`MysteryIllustration.tsx`), and game logic are original works created for the Reddit Game of the Day Hackathon 2026.
- Licensed under `BSD-3-Clause` (see `LICENSE`).
