// Boot and the one loop: the lexicon loads first (a local data file, no network), then the
// game runs on a 100 ms timer tick while the player plays. Screens move between title,
// play, paused, summit, peak and game over; every transition repaints from the run's state.
//
// ?seed=N fixes the shuffle and hint randomness. ?shot=title|play|hint|summit (with
// &seed=N) stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, DAILY_KEY, SPIRES } from './config.js';
import { createRandom, seedFromString } from './random.js';
import { loadLexicon } from './words.js';
import { createRun, nextSpire, startRun, submitGuess, tick, useKeystone, useLantern } from './state.js';
import { STATUS_OVER, STATUS_PAUSED, STATUS_PEAK, STATUS_PLAY, STATUS_SUMMIT, STATUS_TITLE } from './state.js';
import { createRenderer } from './render.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);
const random = createRandom(seed);

/** Seeds with deep climbs (verified against the lexicon): endless and daily draw from these. */
const GOOD_SEEDS = ['art', 'ear', 'car', 'ant', 'sea', 'tea', 'rat', 'ate', 'are', 'air', 'arc', 'alt'];

const statusEl = document.getElementById('status');
const renderer = createRenderer();
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function todayLabel() {
  const now = new Date();
  return `${now.getUTCDate()} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][now.getUTCMonth()]} ${now.getUTCFullYear()}`;
}

const game = {
  lexicon: null,
  random,
  best: readBest(),
  run: null,
  mode: 'spire',
  /** Build a fresh run in `mode` (a new seed word for endless and daily). */
  newRun(mode) {
    let seedWord = SPIRES[0].seed;
    let dailyLabel = '';
    if (mode === 'endless') seedWord = GOOD_SEEDS[Math.floor(random() * GOOD_SEEDS.length)];
    if (mode === 'daily') {
      dailyLabel = todayLabel();
      seedWord = GOOD_SEEDS[seedFromString(dailyLabel) % GOOD_SEEDS.length];
    }
    this.mode = mode;
    return createRun({ mode, lexicon: this.lexicon, random, seedWord, dailyLabel });
  },
};

function afterChange() {
  const run = game.run;
  renderer.render(run, game.best);
  if (run.score > game.best) {
    game.best = run.score;
    saveBest(game.best);
    renderer.render(run, game.best);
  }
  if (run.status === STATUS_SUMMIT) {
    audio.summit();
    renderer.showOverlay(run, game.best, 'summit');
    renderer.announce(`Summit! Final score ${run.score}.`);
  } else if (run.status === STATUS_PEAK) {
    audio.summit();
    renderer.showOverlay(run, game.best, 'peak');
    renderer.announce(`Peak reached. Final score ${run.score}.`);
  } else if (run.status === STATUS_OVER) {
    audio.slip();
    renderer.showOverlay(run, game.best, 'over');
    renderer.announce(`The climb ends. Final score ${run.score}.`);
  }
}

function startMode(mode) {
  game.run = game.newRun(mode);
  renderer.render(game.run, game.best);
  renderer.showOverlay(game.run, game.best, 'title');
  renderer.announce('RUNGWORD. Press Enter or Begin the Climb to start.');
}

function beginClimb() {
  const run = game.run;
  audio.unlock();
  startRun(run);
  renderer.hideOverlay();
  audio.click();
  afterChange();
  renderer.announce(`Playing. Grow ${run.seedWord} by one letter.`);
}

const actions = {
  onStart() { beginClimb(); },
  onRestart() { startMode(game.mode); beginClimb(); },
  onResume() {
    game.run.status = STATUS_PLAY;
    renderer.hideOverlay();
    afterChange();
  },
  onPause() {
    if (game.run.status !== STATUS_PLAY) return;
    game.run.status = STATUS_PAUSED;
    renderer.showOverlay(game.run, game.best, 'paused');
    renderer.announce('Paused.');
  },
  onDraft() { renderer.renderDraft(game.run); renderer.renderRack(game.run); },
  onSubmit(word) {
    const result = submitGuess(game.run, word);
    if (result === 'climb' || result === 'summit' || result === 'peak') audio.climb();
    else if (result === 'wrong-length' || result === 'missing-letter') audio.slip();
    else audio.click();
    afterChange();
  },
  onLantern() {
    const hint = useLantern(game.run);
    if (hint !== null) audio.lantern();
    afterChange();
  },
  onShuffle() {
    const run = game.run;
    const letters = run.rackOrder;
    for (let index = letters.length - 1; index > 0; index -= 1) {
      const other = Math.floor(random() * (index + 1));
      [letters[index], letters[other]] = [letters[other], letters[index]];
    }
    audio.click();
    renderer.renderRack(run);
  },
  onKeystone() {
    const result = useKeystone(game.run);
    if (result === 'skip' || result === 'rewind') audio.climb();
    afterChange();
  },
};

const input = createInput(() => game.run, actions);

function wireButtons() {
  const els = renderer.els;
  els.rack.addEventListener('click', (event) => {
    const tile = event.target.closest('.tile[data-letter]');
    if (tile) input.tile(tile.dataset.letter);
  });
  els.draft.addEventListener('click', () => input.draft());
  document.getElementById('btn-submit').addEventListener('click', () => input.submit());
  document.getElementById('btn-clear').addEventListener('click', () => {
    game.run.draft = '';
    renderer.renderDraft(game.run);
    renderer.renderRack(game.run);
  });
  document.getElementById('btn-hint').addEventListener('click', () => actions.onLantern());
  document.getElementById('btn-shuffle').addEventListener('click', () => actions.onShuffle());
  document.getElementById('btn-keystone').addEventListener('click', () => actions.onKeystone());
  document.getElementById('btn-pause').addEventListener('click', () => {
    if (game.run.status === STATUS_PLAY) actions.onPause();
    else if (game.run.status === STATUS_PAUSED) actions.onResume();
  });
  document.getElementById('btn-sound').addEventListener('click', (event) => {
    const muted = audio.toggle();
    event.currentTarget.textContent = muted ? 'SOUND OFF' : 'SOUND ON';
  });
  const switchMode = (mode) => {
    if (game.run.status === STATUS_PLAY) return;
    startMode(mode);
  };
  document.getElementById('btn-mode-spire').addEventListener('click', () => switchMode('spire'));
  document.getElementById('btn-mode-endless').addEventListener('click', () => switchMode('endless'));
  document.getElementById('btn-mode-daily').addEventListener('click', () => switchMode('daily'));
  document.getElementById('panel').addEventListener('click', (event) => {
    const button = event.target.closest('[data-action]');
    if (!button) return;
    const action = button.dataset.action;
    if (action === 'start') beginClimb();
    else if (action === 'restart') { startMode(game.mode); beginClimb(); }
    else if (action === 'next-spire') {
      if (nextSpire(game.run)) {
        renderer.hideOverlay();
        afterChange();
        renderer.announce(`Playing. Grow ${game.run.seedWord} by one letter.`);
      }
    }
    else if (action === 'resume') actions.onResume();
    else if (action === 'mode-spire') startMode('spire');
    else if (action === 'mode-endless') startMode('endless');
    else if (action === 'mode-daily') startMode('daily');
  });
}

async function boot() {
  try {
    game.lexicon = await loadLexicon();
  } catch (error) {
    renderer.showOverlay({ score: 0, mode: 'spire', climbed: [], bestStreak: 0, climbs: 0 }, 0, 'title');
    statusEl.textContent = `The lexicon did not load: ${error.message}`;
    window.__shotReady = true;
    return;
  }
  document.getElementById('lex-count').textContent = game.lexicon.size.toLocaleString('en-US');
  document.getElementById('daily-seed').textContent = todayLabel();
  wireButtons();

  if (shot) {
    const staged = stageShot(shot, game);
    game.run = staged.run;
    game.mode = staged.run.mode;
    renderer.render(game.run, game.best);
    if (staged.overlay) renderer.showOverlay(game.run, game.best, staged.overlay);
    let painted = 0;
    const paint = () => {
      renderer.render(game.run, game.best);
      painted += 1;
      if (painted < 2) requestAnimationFrame(paint);
      else window.__shotReady = true;
    };
    requestAnimationFrame(paint);
    return;
  }

  game.run = game.newRun('spire');
  renderer.render(game.run, game.best);
  renderer.showOverlay(game.run, game.best, 'title');
  renderer.announce('RUNGWORD. Press Enter or Begin the Climb to start.');

  // The rung timer, ten ticks a second; a timeout cracks a foothold.
  setInterval(() => {
    const run = game.run;
    if (run.status !== STATUS_PLAY) return;
    const before = run.status;
    tick(run, 0.1);
    renderer.renderTimer(run);
    renderer.renderHud(run, game.best);
    if (run.status !== before) afterChange();
  }, 100);
}

window.__game = game;
boot();
