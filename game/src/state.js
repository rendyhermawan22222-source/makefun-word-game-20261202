// The run: one climb through a spire, an endless ascent, or the daily seed. The state holds
// everything the renderer shows and nothing it does not: the word on the rung, the score,
// the streak, the footholds, the lanterns and keystones, the rung timer, and the feedback
// log. Every rule lives here, so the renderer only ever paints what the state says.
import {
  FOOTHOLDS, KEYSTONES_START, KEYSTONE_RUNG, LANTERNS, LANTERN_EVERY_RUNGS,
  RUNG_LENGTHS, RUNG_SECONDS, SPIRES, SUMMIT_LENGTH,
} from './config.js';
import { growthFault, growthOptions, onwardCount, pickHint } from './ladder.js';
import { scoreClimb, scoreKeystone } from './scoring.js';

export const STATUS_TITLE = 'title';
export const STATUS_PLAY = 'play';
export const STATUS_PAUSED = 'paused';
export const STATUS_SUMMIT = 'summit';
export const STATUS_PEAK = 'peak';
export const STATUS_OVER = 'over';

/** Shuffle a copy of `letters` with the run's random source (the rack's display order). */
function shuffledLetters(word, random) {
  const letters = word.split('');
  for (let index = letters.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1));
    [letters[index], letters[other]] = [letters[other], letters[index]];
  }
  return letters;
}

export function createRun({ mode, lexicon, random, seedWord, spireIndex = 0, dailyLabel = '' }) {
  const run = {
    mode,
    lexicon,
    random,
    status: STATUS_TITLE,
    spireIndex,
    spireName: mode === 'spire' ? SPIRES[spireIndex].name : mode === 'daily' ? `DAILY SPIRE — ${dailyLabel}` : 'ENDLESS ASCENT',
    seedWord,
    rung: 1,
    currentWord: seedWord,
    climbed: [seedWord],
    rackOrder: shuffledLetters(seedWord, random),
    draft: '',
    score: 0,
    streak: 0,
    bestStreak: 0,
    footholds: FOOTHOLDS,
    lanterns: LANTERNS,
    keystones: KEYSTONES_START,
    secondsLeft: RUNG_SECONDS,
    log: [],
    hintWord: null,
    climbs: 0,
    wordsPlayed: 0,
    spiresCompleted: 0,
    campaignComplete: false,
    startedAt: null,
    endedAt: null,
  };
  return run;
}

/** The word length that belongs on the current rung. */
export function targetLength(run) {
  if (run.mode === 'endless') return run.currentWord.length;
  return RUNG_LENGTHS[Math.min(run.rung - 1, RUNG_LENGTHS.length - 1)];
}

export function optionsFromHere(run) {
  return growthOptions(run.currentWord, run.lexicon).length;
}

function note(run, kind, text) {
  run.log.push({ kind, text });
  if (run.log.length > 6) run.log.shift();
}

function loseFoothold(run, reason) {
  run.footholds -= 1;
  run.streak = 0;
  if (run.footholds <= 0) {
    run.status = STATUS_OVER;
    run.endedAt = Date.now();
    note(run, 'bad', `${reason} — no footholds left. The climb ends here.`);
  } else {
    note(run, 'bad', `${reason} — a foothold cracks! ${run.footholds} left.`);
  }
}

function climbTo(run, word, scored, viaKeystone) {
  run.currentWord = word;
  run.climbed.push(word);
  run.rackOrder = shuffledLetters(word, run.random);
  run.draft = '';
  run.hintWord = null;
  run.streak += 1;
  run.bestStreak = Math.max(run.bestStreak, run.streak);
  run.climbs += 1;
  run.score += scored.total;
  run.secondsLeft = RUNG_SECONDS;
  const via = viaKeystone ? ' (keystone)' : '';
  note(
    run,
    'good',
    `+${scored.total} — ${word.toUpperCase()} climbs rung ${run.rung + 1}${via}. ` +
    `Base ${scored.base} + letters ${scored.letters} + time ${scored.time}, streak ×${scored.multiplier}.`,
  );
  if (run.streak > 0 && run.streak % LANTERN_EVERY_RUNGS === 0) {
    run.lanterns += 1;
    note(run, 'hint', `Streak of ${run.streak}! The spire gifts you a lantern.`);
  }
  run.rung += 1;
  if (run.mode !== 'endless' && run.currentWord.length >= SUMMIT_LENGTH) {
    finishSpire(run);
    return;
  }
  if (run.mode === 'endless' && run.climbs % 5 === 0) {
    run.keystones += 1;
    note(run, 'hint', 'Five rungs climbed — a keystone joins your pack.');
  }
  if (growthOptions(run.currentWord, run.lexicon).length === 0) {
    run.status = STATUS_PEAK;
    run.endedAt = Date.now();
    note(run, 'info', `${word.toUpperCase()} grows no further — you have reached this word's peak.`);
  }
}

/**
 * A spire is summited: the run pauses on the summit so the player can see the whole climb
 * (the tower stays full, the word list intact). The next spire opens only when the player
 * asks for it — `nextSpire` below. The last spire ends the campaign.
 */
function finishSpire(run) {
  run.spiresCompleted += 1;
  run.campaignComplete = run.mode !== 'spire' || run.spireIndex >= SPIRES.length - 1;
  run.status = STATUS_SUMMIT;
  run.endedAt = Date.now();
  note(run, 'good', 'SUMMIT! You stand on the top of the Lexicon Spire.');
}

/** Open the next spire after a summit: a fresh seed word, the score and streak carried over. */
export function nextSpire(run) {
  if (run.status !== STATUS_SUMMIT || run.spireIndex >= SPIRES.length - 1) return false;
  run.spireIndex += 1;
  const next = SPIRES[run.spireIndex];
  run.spireName = next.name;
  run.seedWord = next.seed;
  run.currentWord = next.seed;
  run.climbed = [next.seed];
  run.rackOrder = shuffledLetters(next.seed, run.random);
  run.rung = 1;
  run.draft = '';
  run.hintWord = null;
  run.keystones = Math.max(run.keystones, 1);
  run.secondsLeft = RUNG_SECONDS;
  run.status = STATUS_PLAY;
  run.startedAt = Date.now();
  note(run, 'good', `${next.name} opens before you — a fresh seed word, ${next.seed.toUpperCase()}.`);
  note(run, 'info', `${optionsFromHere(run)} words can climb from here. Good luck, climber.`);
  return true;
}

/** Start (or restart) the run: the title gives way to the first rung. */
export function startRun(run) {
  run.status = STATUS_PLAY;
  run.startedAt = Date.now();
  note(run, 'info', `${run.spireName}: grow ${run.seedWord.toUpperCase()} — use every letter, add one.`);
  note(run, 'info', `${optionsFromHere(run)} words can climb from here. Good luck, climber.`);
}

/**
 * Submit the draft as a guess. Returns 'climb', 'summit', 'peak', 'over' or a rejection
 * reason ('not-word', 'wrong-length', 'missing-letter'). A nonsense word costs nothing;
 * a real word that does not grow cracks a foothold.
 */
export function submitGuess(run, rawWord) {
  const word = rawWord.toLowerCase().replace(/[^a-z]/g, '');
  run.wordsPlayed += 1;
  run.draft = '';
  if (word.length === 0) return 'empty';
  if (!run.lexicon.isWord(word)) {
    run.streak = 0;
    note(run, 'bad', `${word.toUpperCase()} is not in the lexicon — no harm done, try another.`);
    return 'not-word';
  }
  const fault = growthFault(run.currentWord, word);
  if (fault === 'wrong-length') {
    loseFoothold(run, `${word.toUpperCase()} is a real word, but a climb must be exactly one letter longer (${run.currentWord.length} → ${run.currentWord.length + 1})`);
    return 'wrong-length';
  }
  if (fault === 'missing-letter') {
    loseFoothold(run, `${word.toUpperCase()} is real, but it drops a letter of ${run.currentWord.toUpperCase()} — a climb keeps every letter`);
    return 'missing-letter';
  }
  if (run.climbed.includes(word)) {
    run.streak = 0;
    note(run, 'bad', `${word.toUpperCase()} is already on the tower — find a fresh climb.`);
    return 'repeat';
  }
  const nextStreak = run.streak + 1;
  const scored = scoreClimb(word, nextStreak, run.secondsLeft);
  climbTo(run, word, scored, false);
  if (run.status === STATUS_SUMMIT) return 'summit';
  if (run.status === STATUS_PEAK) return 'peak';
  if (run.status === STATUS_OVER) return 'over';
  return 'climb';
}

/** Spend a lantern: the spire lights one legal climb (one that still grows onward). */
export function useLantern(run) {
  if (run.lanterns <= 0) {
    note(run, 'info', 'No lanterns left — climb in a row to earn one back.');
    return null;
  }
  const hint = pickHint(run.currentWord, run.lexicon, run.random);
  if (hint === null) {
    note(run, 'info', 'The lantern finds no way up that still grows — this branch is a dead end. Spend a keystone (2) to rewind a rung.');
    return null;
  }
  run.lanterns -= 1;
  run.hintWord = hint;
  const onward = onwardCount(hint, run.lexicon);
  note(run, 'hint', `Lantern: ${hint.toUpperCase()} climbs from here — ${onward} word${onward === 1 ? '' : 's'} grow on from it.`);
  return hint;
}

/**
 * Spend a keystone: skip the rung (the spire lifts you one word up, at half points), or,
 * when the word grows no further, rewind one rung so a different branch can be tried.
 */
export function useKeystone(run) {
  if (run.keystones <= 0) {
    note(run, 'info', 'No keystones — one is granted at rung 5 of each spire.');
    return 'none';
  }
  const commonOptions = growthOptions(run.currentWord, run.lexicon, true);
  const options = commonOptions.length > 0 ? commonOptions : growthOptions(run.currentWord, run.lexicon);
  run.keystones -= 1;
  if (options.length === 0) {
    if (run.climbed.length < 2) return 'none';
    const previous = run.climbed[run.climbed.length - 2];
    run.climbed.pop();
    run.currentWord = previous;
    run.rackOrder = shuffledLetters(previous, run.random);
    run.rung = Math.max(1, run.rung - 1);
    run.draft = '';
    run.hintWord = null;
    run.secondsLeft = RUNG_SECONDS;
    note(run, 'hint', `Keystone rewinds the climb to ${previous.toUpperCase()} — pick a different branch.`);
    return 'rewind';
  }
  const word = options[Math.floor(run.random() * options.length)];
  const scored = scoreKeystone(word, run.streak + 1, run.secondsLeft);
  climbTo(run, word, scored, true);
  return 'skip';
}

/** The rung timer: a second of play. A timeout cracks a foothold and refills the timer. */
export function tick(run, dtSeconds) {
  if (run.status !== STATUS_PLAY) return;
  run.secondsLeft -= dtSeconds;
  if (run.secondsLeft > 0) return;
  run.secondsLeft = RUNG_SECONDS;
  loseFoothold(run, `The rung timer ran out on ${run.currentWord.toUpperCase()}`);
}
