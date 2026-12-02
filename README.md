# RUNGWORD — Climb the Lexicon Spire

**RUNGWORD: climb the Lexicon Spire — 3 spires, 21 rungs, 314,710-word lexicon, anagram-growth ladders, streaks, lantern hints, keystones, endless + daily modes**

An original word game for the make.fun bounty "Build a Word Game People Want to Play".
It runs in a desktop browser from its own files, keyboard + mouse, self-contained, works
offline — no install, no network.

## The wordplay at its heart

**Anagram growth.** Your word sits on a rung of the Lexicon Spire. To climb one rung you
must spell a real word that keeps **every letter you already have**, in any order, plus
**exactly one** new letter:

```
ART → PART → PRATE → PIRATE → …
```

Your vocabulary *is* the rope, and it only ever grows. Every climb is a small anagram
puzzle: rearrange the letters you hold, find the one new letter that makes a real word.
A word that grows no further is a **peak** — you climbed as far as that branch allows —
so the game is also about choosing branches that keep growing.

## The game

- **The Spire (campaign)** — 3 spires, 7 rungs each, summit at 9 letters. Spire I starts
  on ART, Spire II on CAR, Spire III on ANT. Finish one spire and the next opens.
- **Endless** — climb past the summit until your footholds run out; a keystone every
  5 rungs.
- **Daily Spire** — one seed a day, the same for every player.
- **Streaks** — climb in a row to multiply points up to ×3. Rare letters (Q, Z, X, J…)
  pay more; beating the 60-second rung timer pays a time bonus.
- **Footholds (3)** — a real word that does not grow cracks one; nonsense words cost
  nothing, so experiment freely. Lose all three and the climb ends.
- **Lantern (1)** — lights a word that climbs from here *and* still grows onward.
  Earned back every 4-rung streak.
- **Keystone (2)** — skips a rung at half points, or rewinds one rung when your word
  grows no further, so you can try a different branch.

## Controls

| Key / click | Action |
| --- | --- |
| Type letters | Build your word (at most one letter more than the rung's word) |
| Click a letter tile | Add that letter to your word |
| Click the word / Backspace | Take the last letter back |
| Enter | Climb (submit the word) |
| 1 | Spend a lantern (reveal a way up) |
| 3 | Shuffle the rack |
| 2 | Spend a keystone (skip or rewind a rung) |
| Esc | Pause |

## How to run it

```sh
node serve.ts          # serves game/ on http://localhost:8080
```

Open http://localhost:8080 in desktop Chrome. Or serve `game/` with any static server
and open `index.html`. Screenshots are staged scenes of real play:
`node serve.ts --port 8123` in one terminal, `node shot.mjs 8123 screenshots` in another.

## Files

- `main.ts` — the entrypoint: copies `game/` + `screenshots/` to `/output` and writes
  `dossier.json` with the vendored make.fun library.
- `game/index.html`, `game/style.css` — the page and its night-library look.
- `game/words.txt` — the lexicon (314,710 words), a data file the game fetches from
  `game/` itself at boot. It is a cleaned public word list (dwyl's english-words),
  with abbreviations and no-vowel initialisms removed. `game/common.txt` is its
  everyday subset (9,132 words from first20hours' google-10000-english frequency
  list), which the Lantern hints and the screenshot paths prefer, so the game always
  suggests words a player knows.
- `game/src/config.js` — tuning, spires, scoring values.
- `game/src/words.js` — lexicon loading and letter-multiset checks.
- `game/src/ladder.js` — the anagram-growth engine (legal climbs, hints).
- `game/src/scoring.js` — points, streak multiplier, time bonus.
- `game/src/state.js` — the run: spires, footholds, lanterns, keystones, timer, log.
- `game/src/input.js` — keyboard + mouse input.
- `game/src/render.js` — everything the player sees (HUD, tower, rack, panels).
- `game/src/audio.js` — WebAudio notes (no audio files).
- `game/src/shots.js` — the staged screenshot scenes (real play, seeded).
- `game/src/main.js` — boot, the timer loop, mode switching.
- `game/src/random.js` — seeded random (mulberry32) for shuffles, hints, the daily seed.

## License

MIT — see LICENSE.
