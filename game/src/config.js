// Every tuning number in one place. RUNGWORD is a climb: the player starts each spire on a
// 3-letter word and grows it by one letter a rung, to 9 letters at the summit. Three spires
// make the campaign; Endless keeps climbing past the summit until the footholds run out;
// the Daily Spire is one seed a day, the same for every player.
export const RUNG_SECONDS = 60;
export const FOOTHOLDS = 3;
export const LANTERNS = 3;
export const KEYSTONES_START = 1;
/** A lantern is earned back every this many rungs climbed in a row. */
export const LANTERN_EVERY_RUNGS = 4;
/** A keystone is earned at this rung of each spire (and every 5 rungs in Endless). */
export const KEYSTONE_RUNG = 5;

/** The campaign: three spires, each a named stair with its own seed word. */
export const SPIRES = [
  { name: 'SPIRE I — The Ink Gate', seed: 'art' },
  { name: 'SPIRE II — The Paper Stair', seed: 'car' },
  { name: 'SPIRE III — The Lantern Stair', seed: 'ant' },
];
/** Rung targets: the word length on each rung. Rung 1 is the seed (3 letters). */
export const RUNG_LENGTHS = [3, 4, 5, 6, 7, 8, 9];
export const SUMMIT_LENGTH = 9;

export const BEST_KEY = 'rungword.best';
export const DAILY_KEY = 'rungword.daily';

/** Points per letter, Scrabble-ish: common letters pay 1, rare letters pay more. */
export const LETTER_POINTS = {
  a: 1, b: 3, c: 2, d: 2, e: 1, f: 4, g: 2, h: 3, i: 1, j: 7, k: 5, l: 1,
  m: 2, n: 1, o: 1, p: 2, q: 8, r: 1, s: 1, t: 1, u: 2, v: 4, w: 4, x: 7,
  y: 3, z: 8,
};
/** Points for the climb itself, before letters and multipliers. */
export const CLIMB_BASE = 20;
/** Time bonus: this many points per second left on the rung timer. */
export const TIME_BONUS_PER_SECOND = 2;
/** Streak multiplier grows this much per consecutive climb, capped. */
export const STREAK_STEP = 0.5;
export const STREAK_MAX = 3;
/** A keystone climb (skipped rung) pays this share of the points. */
export const KEYSTONE_SHARE = 0.5;
/** The lexicon file, one word a line, loaded from game/ at boot. */
export const LEXICON_PATH = './words.txt';
