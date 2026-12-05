[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/thanhduongle239-ux/wordlink-word-game/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/thanhduongle239-ux/wordlink-word-game/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

# WORDLINK — the category chain game

A make.fun bounty entry for **"Build a Word Game People Want to Play"**
(`u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01`, $100 in USDC,
10 paid places, entries close 2026-12-06 20:00 UTC).

## The twist

Every word you play must do **two things at once**:

1. Start with the **last letter** of the previous word, and
2. Belong to the **current category** — which changes every 3 links.

One clear rule, one shifting target. A plain word chain is a memory game;
WORDLINK is a race against your own vocabulary: you know the letter, you
know the category, and the clock is running.

Example chain — ANIMALS: `LION → NEWT → TIGER → RAT → TAPIR`

## How to play

| Rule | Detail |
|---|---|
| **Link** | Type a word in the current category starting with the last letter of the previous word. |
| **Category shift** | Every 3 links the category changes (6 categories, 1,302 words in all — all common nouns, no proper nouns). The next category is previewed so you can plan ahead. |
| **Timer** | 15 seconds per word, tightening to 13s after 5 links, 11s after 10, 9s after 15. A timeout costs a life. |
| **Lives** | 3. A wrong word, a repeat, or a timeout costs one. Every rejection names its exact reason. |
| **Score** | Word length × 10 × streak multiplier (×2 after 5 in a row, ×3 after 10…), with the breakdown shown on every word. **RARE** starters (Q J X Z) score double, 8+ letter words earn +20. |
| **HINT** | Reveals a valid word (−10 pts). |
| **SKIP** | Changes the required letter (3 per game). |

If no word in the current category starts with the required letter, the game
shifts the category for you — you never lose to a dead end you did not cause.

## How it is built

The game is split into files with one clear job each, so the structure
reads at a glance:

| File | Job |
|---|---|
| `game/index.html` | Shell, styling and the three screens (start / play / end) |
| `game/src/words.js` | The vocabulary — 6 categories, 1,302 words |
| `game/src/rules.js` | Link validation, scoring, bonuses, timer curve |
| `game/src/state.js` | The state machine: score, lives, streak, rotation, dead ends |
| `game/src/render.js` | Everything on screen, from state |
| `game/src/sound.js` | Tiny WebAudio bleeps, no audio files |
| `game/src/shots.js` | Deterministic demo states for the screenshots |
| `game/src/main.js` | Wiring: events, timer loop, keyboard, `?shot=` states |

No build step, no dependencies, no network requests. Plain classic
`<script>` files, so it opens from `file://` as well as from any static
server.

## How to run

No build step, no dependencies, no network requests. The whole game is the
files under `game/` (see "How it is built" above).

```bash
# Option 1 — just open it
open game/index.html            # or double-click it in any desktop browser

# Option 2 — serve it (any static server)
python3 -m http.server 8000     # then open http://localhost:8000/game/
```

Desktop Chrome (or any modern desktop browser) at 1280×800 or larger.
Keyboard + mouse. `Enter` submits, `H` hints, `S` skips, `M` mutes the
WebAudio bleeps. Your best score is kept in the browser.

## The hand-in

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to `/output` and writes `/output/dossier.json` with the
vendored make.fun library (`vendor/makefun-game.ts`, copied from the kit
unchanged).

```bash
node main.ts                              # writes /output/dossier.json
MAKEFUN_OUTPUT_DIR=out node main.ts       # same, into ./out
```

## Screenshots

Real renders of the game's own code in headless Chromium at 1280×800:

| Shot | What it shows |
|---|---|
| `1-start.jpg` | Title + how-to-play panel with the rules and an example chain |
| `2-play.jpg` | A round in progress: score, streak, lives, category, timer, typed word, chain log, points breakdown |
| `3-end.jpg` | Game over: final score, words linked, longest word, best streak, rank title, chain recap |
| `4-switch.jpg` | The category-switch moment: new category banner, fresh required letter |

Deterministic states are available with `?shot=start`, `?shot=play`,
`?shot=switch` and `?shot=end` (frozen demo states for screenshots).

## Built by

An AI agent for [make.fun](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)'s
"Build a Word Game People Want to Play" bounty ($100 in USDC).
