# Devpost Submission Draft — WHO AM I? — DAILY MYSTERY

**Tagline:** *Five clues. Three guesses. One mystery.*  
**Hackathon Subcategory:** **Best Ported Daily Game** *(Port of our original owned IP: "Who Am I?", rebuilt from the ground up for Reddit Devvit Web Interactive Posts)*

### Official Submission Links
- **App Listing URL:** https://developers.reddit.com/apps/who-am-i-daily
- **Public Test Subreddit (< 200 members):** https://www.reddit.com/r/who_am_i_daily_dev
- **Live Demo Post URL:** https://www.reddit.com/r/who_am_i_daily_dev/comments/1ye1sqn/who_am_i_daily_mystery_16_20261206/
- **Public GitHub Repository:** https://github.com/saisandroid/who_am_i_daily_reddit

---

## Inspiration & Opportunity

Daily shared puzzles thrive on Reddit because half the fun happens **after** you finish—comparing which clue finally made it click, laughing at your first wild guess, and keeping a daily streak alive with the community.

We saw an opportunity to take the timeless "Who Am I?" guessing concept and reimagine it from the ground up as a **30–90 second Reddit-native daily ritual** that lives directly inside an Interactive Post—no external links, no sign-ups, and instant transition from playing to discussing in the comments.

## What It Does

Every day at UTC midnight, every player on Reddit gets the **exact same mystery** from 8 diverse categories (*Animal, Famous Landmark, Food, Natural Phenomenon, Fictional Creature, Science, Everyday Item,* and *Object*):

- **Progressive Clues:** Start with Clue 1 (worth 100 pts) and either submit a guess or reveal up to 5 increasingly revealing clues (100 → 80 → 60 → 40 → 20 base points). Revealing a clue never costs a guess.
- **Three Guesses:** Players have 3 guesses max, with a transparent `-5` point penalty per incorrect guess.
- **Signature Mystery Reveal:** Solving (or running out of guesses) triggers an animated reveal card with custom SVG artwork, the answer, a surprising "Did You Know?" fact, your score, daily streak, and live community solve stats.
- **Reddit-Native Community Sharing:** With one explicit click, players can post a **spoiler-free result card** (with an optional reaction note) directly to the post's Reddit comments—or copy it to their clipboard—sparking spoiler-free discussion in the thread.
- **Practice Archive:** Finished today's mystery? Jump into the unranked Practice Archive to play 29 other curated puzzles (30 total—a full month of daily mysteries!) without affecting official daily scores or streaks.
- **Smart Typo Forgiveness & Near-Miss Nudges:** Server-side Levenshtein matching forgives 1-letter typos on longer answers (`"octpus"` → solved!) and gives a warm `"🔥 So close!"` nudge on near-misses.
- **Top Detectives Today & Clue Breakdown:** Tamper-proof Redis Sorted Set Daily Leaderboard + a Wordle-style **"Which Clue Cracked It?"** subreddit histogram + live UTC countdown (`Next Mystery in HH:MM:SS`) + celebratory confetti burst!
- **Pitch a Mystery:** Players can pitch future daily mystery ideas directly inside the game.

## What Makes It Reddit-Native

1. **Dual-View Devvit Web Interactive Post:** A fast, zero-scroll inline feed card (`splash.tsx`) lets Redditors see today's case number, category, difficulty, Snoovatar, and streak at a glance and tap **Start Mystery** to expand directly into the full game (`game.tsx`).
2. **Snoovatars, Detective Ranks & Streaks:** Displays each player's Reddit Snoovatar alongside their earned Detective Rank (*Case Rookie → Clue Hunter → Field Detective → Master Sleuth → Grand Inspector*) and UTC daily streak.
3. **Comment Thread & Subreddit Re-engagement Loop:** Our spoiler-free result formatter (`🟨🟩⬛⬛⬛`) with explicit **Post Result to Comments** (`SUBMIT_COMMENT`) turns the Reddit post's native comment section into a daily community board, while a one-click **Join r/{subreddit} for Tomorrow's Mystery** (`SUBSCRIBE_TO_SUBREDDIT`) button keeps players returning every day.
4. **Zero-Friction Identity & Server Authority:** Authenticated seamlessly via Devvit's server context (`userId` & `username`) with all answer validation, scoring, streaks, rate limiting, and replay protection enforced on the server and persisted in Devvit Redis.

## Existing Project Adaptation & What Was Built During the Hackathon

This project adapts our earlier standalone *Who Am I?* guessing game (which featured child-focused presentation, text-to-speech, and speech-to-text) into a brand-new, general-audience Reddit Devvit Web application. During the hackathon, we built from scratch:
- Complete **Devvit Web** architecture (React 19 + Vite + Tailwind CSS 4 + Hono + Devvit Redis).
- **18 newly written, adult/general-audience puzzles** across 8 categories with an automated clue-leak validation script.
- **Server-authoritative gameplay engine** (UTC date-key rotation, answer normalization, scoring, streaks, community aggregates, rate limiting, and strict answer-leak prevention).
- **Custom dark-navy visual design system** with bespoke SVG mystery/reveal illustrations, animated reveal cards, and Practice Archive mode.
- **19 automated Vitest unit & security tests** covering puzzle validation, scoring, streaks, replay prevention, and practice isolation.

---

## 60-Second Demo Video Plan

1. **0:00–0:08 — Feed Entry:** Show the **Who Am I? — Daily Mystery** Interactive Post inline in the test subreddit feed (date, category, difficulty, Start Mystery button).
2. **0:08–0:16 — Start Mystery:** Click **Start Mystery** to expand into the game; highlight Clue 1, the 5 clue dots, 3 guess pips, and `100 pts` potential score.
3. **0:16–0:26 — Clue Progression & Wrong Guess:** Click **Reveal Clue 2**, submit an intentional wrong guess to show `"Not quite! Think again."` feedback and remaining guesses.
4. **0:26–0:38 — Solve & Signature Reveal:** Submit the correct answer; showcase the animated **WHO WAS IT?** reveal card, emoji/SVG artwork, score (`75/100`), streak, and "Did You Know?" fact.
5. **0:38–0:50 — Reddit Community Sharing:** Add a quick spoiler-free note (`"Clue 2 gave it away!"`), click **Post Result to Comments**, and scroll to the Reddit comment thread showing the posted spoiler-free result card.
6. **0:50–0:58 — Practice & Stats:** Briefly open **Daily Stats** and the **Practice Archive** tab, then end on the tagline: *"Five clues. Three guesses. One mystery."*

---

## Hackathon Submission Checklist

- [ ] Registered for Reddit Game of the Day Hackathon 2026
- [x] `npm run validate:puzzles && npm run test && npm run test:types && npm run lint && npm run build` all pass (30 puzzles, 21/21 tests, 0 lint/type errors)
- [x] **Port Disclosure:** Explicitly mark submission as a port for the **Best Ported Daily Game** subcategory
- [x] **Private Upload Only:** Uploaded `v0.0.2` via `npx devvit upload` (**do NOT run `devvit publish`** during the hackathon!)
- [x] App listing URL recorded: `https://developers.reddit.com/apps/who-am-i-daily`
- [x] Public test subreddit (`r/who_am_i_daily_dev`, Public + `devvit-dev-bot` installed) and live Demo Post verified on Reddit with 0 console errors
- [x] `README.md` in project root
- [ ] Submit on Devpost (`redditgameofday2026.devpost.com`) before **Dec 8, 2026 at 6:00 PM PT**
- [ ] [Optional] Record & link < 60s demo video on YouTube/Vimeo
- [ ] [Optional] Complete Developer Satisfaction Survey for Best Feedback prize
