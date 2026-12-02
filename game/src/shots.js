// The screenshot scenes behind ?shot=title|play|hint|summit. Each one plays the real rules
// forward from a fresh run for a fixed number of climbs, steered by a breadth-first search
// for a path to the target length, so the frame is what a real game looks like and the
// same seed always gives the same frame.
import { RUNG_SECONDS, SPIRES } from './config.js';
import { growthOptions } from './ladder.js';
import { pickHint } from './ladder.js';
import { startRun, submitGuess, useLantern } from './state.js';

/**
 * A climb path from `start` to a word of `targetLength`: breadth-first over the lexicon,
 * shortest in rungs, ties broken alphabetically, so the path is the same every run.
 * Everyday words are tried first, so the path reads like words a player knows; the full
 * lexicon is the fallback.
 */
export function findClimbPath(start, targetLength, lexicon) {
  return bfsPath(start, targetLength, lexicon, true)
    ?? bfsPath(start, targetLength, lexicon, false);
}

function bfsPath(start, targetLength, lexicon, onlyCommon) {
  const parent = new Map([[start, null]]);
  let frontier = [start];
  let found = null;
  while (frontier.length > 0 && found === null) {
    const next = [];
    for (const word of frontier) {
      if (word.length === targetLength) { found = word; break; }
      for (const option of growthOptions(word, lexicon, onlyCommon)) {
        if (!parent.has(option)) {
          parent.set(option, word);
          next.push(option);
        }
      }
    }
    frontier = next;
  }
  if (found === null) return null;
  const path = [found];
  while (parent.get(path[path.length - 1]) !== null) path.push(parent.get(path[path.length - 1]));
  return path.reverse();
}

/** Submit each word of `path` (after the first, the seed) with a fixed rung timer, so the score is repeatable. */
function playPath(run, path, secondsLeft) {
  for (let index = 1; index < path.length; index += 1) {
    run.secondsLeft = secondsLeft;
    submitGuess(run, path[index]);
    if (run.status !== 'play') break;
  }
}

/**
 * Set `game` to the named scene and return the overlay to show over it ('title', 'summit'
 * or null). `game` carries the lexicon, a seeded random source and a run factory.
 */
export function stageShot(name, game) {
  if (name === 'title') {
    const run = game.newRun('spire');
    return { run, overlay: 'title' };
  }
  if (name === 'hint') {
    const run = game.newRun('spire');
    startRun(run);
    // Four climbs along the summit path, so the lantern lights a word that still grows.
    const path = findClimbPath(SPIRES[0].seed, 9, game.lexicon);
    playPath(run, path.slice(0, 5), 47);
    useLantern(run);
    run.secondsLeft = 23;
    if (run.hintWord !== null) run.draft = run.hintWord.slice(0, 3);
    return { run, overlay: null };
  }
  if (name === 'summit') {
    const run = game.newRun('spire');
    startRun(run);
    const path = findClimbPath(SPIRES[0].seed, 9, game.lexicon);
    playPath(run, path, 44);
    return { run, overlay: 'summit' };
  }
  // 'play' (and any other name): a mid-climb frame, dense with words, streak and feedback —
  // five climbs along the summit path, so the word on the rung still has ways up.
  const run = game.newRun('spire');
  startRun(run);
  const path = findClimbPath(SPIRES[0].seed, 9, game.lexicon);
  playPath(run, path.slice(0, 6), 41);
  const hint = pickHint(run.currentWord, game.lexicon, game.random);
  // Show typing in progress: the first letters of a real way up (the hint when it is
  // alive, else the first legal climb — the player is mid-word either way).
  const wayUp = hint ?? growthOptions(run.currentWord, game.lexicon)[0];
  if (wayUp) run.draft = wayUp.slice(0, 2);
  run.secondsLeft = 37;
  return { run, overlay: null };
}
