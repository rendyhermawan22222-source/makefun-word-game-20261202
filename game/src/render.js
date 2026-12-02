// Drawing only, in the DOM: the run's state in, pixels out. The HUD, the spire tower, the
// letter rack, the draft, the feedback log and the overlay panels (title, pause, summit,
// peak, game over) are all painted from the same state, so a screenshot always shows the
// game exactly as it is played.
import { RUNG_LENGTHS, SPIRES, SUMMIT_LENGTH } from './config.js';
import { optionsFromHere } from './state.js';
import { streakMultiplier } from './scoring.js';

const $ = (id) => document.getElementById(id);

export function createRenderer() {
  const els = {
    mode: $('hud-mode'), rung: $('hud-rung'), timer: $('hud-timer'),
    score: $('hud-score'), best: $('hud-best'), streak: $('hud-streak'),
    footholds: $('hud-footholds'), tower: $('tower'), climberNote: $('climber-note'),
    rack: $('rack'), draft: $('draft'), feedback: $('feedback'),
    hintCount: $('hint-count'), keyCount: $('key-count'),
    btnHint: $('btn-hint'), btnKeystone: $('btn-keystone'), btnPause: $('btn-pause'),
    btnSound: $('btn-sound'), optionsCount: $('options-count'),
    modeSpire: $('btn-mode-spire'), modeEndless: $('btn-mode-endless'), modeDaily: $('btn-mode-daily'),
    overlay: $('overlay'), panel: $('panel'), status: $('status'),
  };

  function renderHud(run, best) {
    els.mode.textContent = run.spireName;
    els.rung.textContent = run.mode === 'endless'
      ? `RUNG ${run.rung} · ${run.currentWord.length} LETTERS`
      : `RUNG ${run.rung} / ${RUNG_LENGTHS.length}`;
    els.score.textContent = String(run.score);
    els.best.textContent = String(Math.max(best, run.score));
    els.streak.textContent = `×${streakMultiplier(Math.max(1, run.streak)).toFixed(1).replace(/\.0$/, '')}`;
    els.streak.classList.toggle('hot', run.streak >= 2);
    els.footholds.textContent = '●'.repeat(run.footholds) + '○'.repeat(Math.max(0, 3 - run.footholds));
    renderTimer(run);
  }

  function renderTimer(run) {
    const seconds = Math.max(0, Math.ceil(run.secondsLeft));
    els.timer.textContent = `TIME ${seconds}s`;
    els.timer.classList.toggle('low', run.status === 'play' && seconds <= 10);
  }

  function renderTower(run) {
    const items = [];
    if (run.mode === 'endless') {
      const tail = run.climbed.slice(-7);
      const firstRung = run.climbed.length - tail.length + 1;
      tail.forEach((word, index) => {
        items.push({ rung: firstRung + index, length: word.length, word, now: index === tail.length - 1 });
      });
    } else {
      for (let index = 0; index < RUNG_LENGTHS.length; index += 1) {
        const rungNo = index + 1;
        const word = run.climbed[index] ?? null;
        items.push({ rung: rungNo, length: RUNG_LENGTHS[index], word, now: rungNo === run.rung && run.status === 'play' });
      }
    }
    els.tower.innerHTML = items.map((item) => {
      const cls = item.word ? (item.now ? 'now' : 'done') : '';
      const word = item.word ? item.word.toUpperCase() : '· · ·';
      return `<li class="${cls}"><span class="rung-no">RUNG ${item.rung}</span>` +
        `<span class="rung-word">${word}</span><span class="rung-len">${item.length} letters</span></li>`;
    }).join('') +
    `<li class="summit"><span class="rung-no">SUMMIT</span><span class="rung-word">★ ${SUMMIT_LENGTH} LETTERS ★</span></li>`;
    if (run.status === 'title') {
      els.climberNote.textContent = 'The climber waits at the foot of the spire.';
    } else if (run.status === 'summit') {
      els.climberNote.textContent = 'The climber stands on the summit — the whole spire below.';
    } else {
      const ways = optionsFromHere(run);
      els.climberNote.textContent = `The climber stands on rung ${run.rung} — ${run.currentWord.toUpperCase()} (${run.currentWord.length} letters), ${ways} way${ways === 1 ? '' : 's'} up.`;
    }
  }

  function renderRack(run) {
    const draftCounts = {};
    for (const letter of run.draft) draftCounts[letter] = (draftCounts[letter] ?? 0) + 1;
    const seen = {};
    const tiles = run.rackOrder.map((letter) => {
      seen[letter] = (seen[letter] ?? 0) + 1;
      const used = (draftCounts[letter] ?? 0) >= seen[letter];
      return `<div class="tile${used ? ' used' : ''}" data-letter="${letter}">${letter.toUpperCase()}</div>`;
    }).join('');
    els.rack.innerHTML = tiles + '<div class="tile new-slot" title="One new letter joins here">+</div>';
  }

  function renderDraft(run) {
    const letters = run.draft.toUpperCase().split('').join('');
    els.draft.innerHTML = `${letters}<span class="caret">▌</span>`;
  }

  function renderTools(run) {
    els.hintCount.textContent = String(run.lanterns);
    els.keyCount.textContent = String(run.keystones);
    els.btnHint.disabled = run.lanterns <= 0 || run.status !== 'play';
    els.btnKeystone.disabled = run.keystones <= 0 || run.status !== 'play';
    els.btnPause.disabled = run.status !== 'play' && run.status !== 'paused';
    els.modeSpire.classList.toggle('active', run.mode === 'spire');
    els.modeEndless.classList.toggle('active', run.mode === 'endless');
    els.modeDaily.classList.toggle('active', run.mode === 'daily');
  }

  function renderLog(run) {
    els.feedback.innerHTML = run.log.map((entry) => `<div class="msg ${entry.kind}">${entry.text}</div>`).join('');
  }

  function renderSide(run) {
    els.optionsCount.textContent = String(optionsFromHere(run));
  }

  function announce(message) {
    els.status.textContent = message;
  }

  /** Paint everything from the run's state. */
  function render(run, best) {
    renderHud(run, best);
    renderTower(run);
    renderRack(run);
    renderDraft(run);
    renderTools(run);
    renderLog(run);
    renderSide(run);
  }

  // ---- overlay panels ----

  function panelHtml(run, best, kind) {
    if (kind === 'title') {
      return `<h1>RUNGWORD</h1><h3>Climb the Lexicon Spire — a word game of anagram growth</h3>
      <p><b>Grow the word.</b> Your word sits on the rung. To climb, spell a real word that keeps
      <b>every letter you have</b>, in any order, plus <b>exactly one</b> new letter:
      <b>ART → PART → PRATE → PIRATE…</b> Three spires, seven rungs each, summit at nine letters.</p>
      <ul>
        <li><b>Climb in a row</b> to raise your streak — points multiply up to ×3. Rare letters pay more; beat the 60-second rung timer for a time bonus.</li>
        <li>A real word that does not grow cracks a foothold — you have <b>3</b>. Nonsense costs nothing, so experiment.</li>
        <li><b>Lantern (1)</b> lights a way up. <b>Keystone (2)</b> skips a rung — or rewinds one when the word grows no further. <b>Endless</b> climbs past the summit; <b>Daily</b> is one seed a day.</li>
      </ul>
      <p>Controls: type letters · <b>Enter</b> climbs · <b>Backspace</b> undoes · click the tiles · <b>1</b> lantern · <b>3</b> shuffle · <b>2</b> keystone · <b>Esc</b> pause</p>
      <div class="modes">
        <button type="button" data-action="mode-spire" class="${run.mode === 'spire' ? 'active' : ''}">SPIRE — 3 spires, 21 rungs</button>
        <button type="button" data-action="mode-endless" class="${run.mode === 'endless' ? 'active' : ''}">ENDLESS</button>
        <button type="button" data-action="mode-daily" class="${run.mode === 'daily' ? 'active' : ''}">DAILY SPIRE</button>
      </div>
      <button type="button" class="cta" data-action="start">BEGIN THE CLIMB</button>
      <p>Best score: <b>${best}</b> · Lexicon: <b>${document.getElementById('lex-count')?.textContent || '—'} words</b> · 100% offline</p>`;
    }
    if (kind === 'paused') {
      return `<h1>PAUSED</h1><h3>The spire waits for you.</h3>
      <p class="score-line">Score <b>${run.score}</b> · Rung <b>${run.rung}</b> · ${run.currentWord.toUpperCase()} on the rung</p>
      <button type="button" class="cta" data-action="resume">RESUME THE CLIMB</button>`;
    }
    const climbedList = run.climbed.map((word) => word.toUpperCase()).join(' → ');
    const head = kind === 'summit'
      ? '<h1>SUMMIT!</h1><h3>You stand on the top of the Lexicon Spire.</h3>'
      : kind === 'peak'
        ? '<h1>THE PEAK</h1><h3>This word grows no further — you climbed as far as it allows.</h3>'
        : '<h1>THE CLIMB ENDS</h1><h3>The last foothold cracked. The spire keeps its summit — this time.</h3>';
    const summitFoot = kind === 'summit'
      ? (run.campaignComplete
        ? '<p>Every spire climbed — the whole Lexicon Spire is yours. Try Endless, or the Daily Spire — a new seed every day.</p>'
        : `<p>${run.spireName} summited — ${run.spiresCompleted} of 3 spires. The next spire opens before you.</p>`)
      : '<p>Tip: the Lantern always lights a word that still grows onward. Spend it before the last foothold.</p>';
    const summitCta = kind === 'summit' && !run.campaignComplete
      ? '<button type="button" class="cta" data-action="next-spire">NEXT SPIRE</button> '
      : '';
    return `${head}
      <p class="score-line">Final score <b>${run.score}</b> · Best <b>${Math.max(best, run.score)}</b> · Best streak <b>×${run.bestStreak}</b> · Climbs <b>${run.climbs}</b></p>
      <p class="climb-list">${climbedList}</p>
      ${summitFoot}
      ${summitCta}<button type="button" class="cta" data-action="restart">CLIMB AGAIN</button>`;
  }

  function showOverlay(run, best, kind) {
    els.panel.innerHTML = panelHtml(run, best, kind);
    els.overlay.classList.remove('hidden');
  }

  function hideOverlay() {
    els.overlay.classList.add('hidden');
  }

  return {
    render, renderDraft, renderRack, renderTimer, renderLog, renderHud,
    showOverlay, hideOverlay, announce, els,
  };
}
