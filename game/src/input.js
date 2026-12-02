// Input: keyboard and mouse, both driving the same draft. Letters type into the draft
// (at most one more letter than the word on the rung), Enter climbs, Backspace undoes.
// The powers sit on number keys, never on letters: a word like PART must type, not pause.
// 1 spends a lantern, 2 spends a keystone, 3 shuffles the rack, Esc pauses. Clicking a
// rack tile appends its letter; clicking the draft takes the last letter back. The run is
// read through `getRun` every time, so the handler always sees the current run.
export function createInput(getRun, actions) {
  const maxDraft = () => getRun().currentWord.length + 1;

  function appendLetter(letter) {
    const run = getRun();
    if (run.status !== 'play') return;
    if (run.draft.length >= maxDraft()) return;
    run.draft += letter;
    actions.onDraft();
  }

  function backspace() {
    const run = getRun();
    if (run.status !== 'play') return;
    if (run.draft.length > 0) {
      run.draft = run.draft.slice(0, -1);
      actions.onDraft();
    }
  }

  function submit() {
    const run = getRun();
    if (run.status !== 'play') return;
    if (run.draft.length === 0) return;
    actions.onSubmit(run.draft);
  }

  function onKey(event) {
    const run = getRun();
    const key = event.key;
    if (run.status === 'title' && (key === 'Enter' || key === ' ')) {
      event.preventDefault();
      actions.onStart();
      return;
    }
    if ((run.status === 'summit' || run.status === 'peak' || run.status === 'over') && key === 'Enter') {
      event.preventDefault();
      actions.onRestart();
      return;
    }
    if (run.status === 'paused' && (key === 'Escape' || key === 'Enter' || key === ' ')) {
      event.preventDefault();
      actions.onResume();
      return;
    }
    if (run.status !== 'play') return;
    if (key === 'Enter') {
      event.preventDefault();
      submit();
    } else if (key === 'Backspace') {
      event.preventDefault();
      backspace();
    } else if (key === 'Escape') {
      actions.onPause();
    } else if (key === '1') {
      actions.onLantern();
    } else if (key === '2') {
      actions.onKeystone();
    } else if (key === '3') {
      actions.onShuffle();
    } else if (/^[a-zA-Z]$/.test(key)) {
      appendLetter(key.toLowerCase());
    }
  }

  document.addEventListener('keydown', onKey);
  return {
    appendLetter,
    backspace,
    submit,
    /** A rack tile was clicked: append its letter. */
    tile(letter) { appendLetter(letter); },
    /** The draft was clicked: take the last letter back. */
    draft() { backspace(); },
  };
}
