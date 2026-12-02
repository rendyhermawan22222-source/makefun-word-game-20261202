// The wordplay at the heart of RUNGWORD: anagram growth. A climb is legal when the new
// word is in the lexicon, is exactly one letter longer than the word on the rung, and holds
// every letter of that word (in any order). Nothing else counts: the letters you have are
// the rope, and the rope only ever grows.
import { containsAll, letterCounts } from './words.js';

/** Why a guess fails: 'not-word', 'wrong-length', 'missing-letter' or null when it climbs. */
export function growthFault(current, guess) {
  if (guess.length !== current.length + 1) return 'wrong-length';
  const currentCounts = letterCounts(current);
  const guessCounts = letterCounts(guess);
  if (!containsAll(guessCounts, currentCounts)) return 'missing-letter';
  return null;
}

/** Every legal climb from `current`: lexicon words one letter longer holding all its letters. */
export function growthOptions(current, lexicon, onlyCommon = false) {
  const options = lexicon.growthCandidates(current);
  const filtered = onlyCommon ? options.filter((word) => lexicon.isCommon(word)) : options;
  return filtered.sort();
}

/** How many onward climbs a word has (used to steer hints and the autopilot away from dead ends). */
export function onwardCount(word, lexicon) {
  return growthOptions(word, lexicon).length;
}

/**
 * Pick a hint: a legal climb that itself still grows (so the hint never strands the
 * player on a dead end), preferring everyday words, then the one with the most onward
 * climbs. Null when every climb from here is a dead end — the lantern stays dark and
 * the keystone is the way out.
 */
export function pickHint(current, lexicon, random) {
  const alive = (onlyCommon) => growthOptions(current, lexicon, onlyCommon)
    .filter((word) => onwardCount(word, lexicon) > 0);
  let pool = alive(true);
  if (pool.length === 0) pool = alive(false);
  if (pool.length === 0) return null;
  pool.sort((a, b) => onwardCount(b, lexicon) - onwardCount(a, lexicon));
  const top = pool.slice(0, Math.min(4, pool.length));
  return top[Math.floor(random() * top.length)];
}

/** The one letter a legal climb adds to the current word (for the rack's "new letter" slot). */
export function addedLetter(current, next) {
  const currentCounts = letterCounts(current);
  const nextCounts = letterCounts(next);
  for (let index = 0; index < 26; index += 1) {
    if (nextCounts[index] > currentCounts[index]) return String.fromCharCode(97 + index);
  }
  return '';
}
