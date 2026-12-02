// Scoring: every climb pays for the word itself, for its rare letters, and for speed, then
// the streak multiplies it. A climb in a row raises the streak; a cracked foothold resets
// it. The breakdown is shown with every climb, so the player always sees what paid.
import {
  CLIMB_BASE, KEYSTONE_SHARE, LETTER_POINTS, STREAK_MAX, STREAK_STEP, TIME_BONUS_PER_SECOND,
} from './config.js';

/** The streak multiplier for a streak of `streak` consecutive climbs (1, 1.5, 2, 2.5, 3). */
export function streakMultiplier(streak) {
  return Math.min(STREAK_MAX, 1 + STREAK_STEP * Math.max(0, streak - 1));
}

/** Points for the letters of `word` (rare letters pay more). */
export function letterPoints(word) {
  let points = 0;
  for (let index = 0; index < word.length; index += 1) {
    points += LETTER_POINTS[word[index]] ?? 1;
  }
  return points;
}

/**
 * Score one climb. Returns the total and its parts, so the feedback line can show the maths:
 * base + letters + time, times the streak multiplier.
 */
export function scoreClimb(word, streak, secondsLeft) {
  const base = CLIMB_BASE;
  const letters = letterPoints(word);
  const time = Math.max(0, Math.round(secondsLeft)) * TIME_BONUS_PER_SECOND;
  const multiplier = streakMultiplier(streak);
  const subtotal = base + letters + time;
  const total = Math.round(subtotal * multiplier);
  return { base, letters, time, multiplier, total };
}

/** A keystone climb pays a share of what the same climb would have paid. */
export function scoreKeystone(word, streak, secondsLeft) {
  const scored = scoreClimb(word, streak, secondsLeft);
  return { ...scored, total: Math.round(scored.total * KEYSTONE_SHARE) };
}
