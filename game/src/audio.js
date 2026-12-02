// Sound, made not fetched: a few WebAudio oscillator notes, no audio files, nothing loaded
// over the network. Created on the first user gesture (browsers demand that) and silent
// until then; the SOUND button mutes it.
export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context !== null) return context;
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      context = AudioContext ? new AudioContext() : null;
    } catch {
      context = null;
    }
    return context;
  }

  /** Play a short note: `freq` Hz, `seconds` long, `type` of wave, `gain` loudness. */
  function note(freq, seconds, type = 'sine', gain = 0.08) {
    if (muted) return;
    const ctx = ensure();
    if (ctx === null) return;
    try {
      const oscillator = ctx.createOscillator();
      const amp = ctx.createGain();
      oscillator.type = type;
      oscillator.frequency.value = freq;
      amp.gain.setValueAtTime(gain, ctx.currentTime);
      amp.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + seconds);
      oscillator.connect(amp);
      amp.connect(ctx.destination);
      oscillator.start();
      oscillator.stop(ctx.currentTime + seconds);
    } catch {
      // Sound is garnish: a failure here must never break the game.
    }
  }

  return {
    get muted() { return muted; },
    toggle() { muted = !muted; return muted; },
    unlock() { ensure(); },
    click() { note(660, 0.06, 'triangle', 0.04); },
    climb() { note(523, 0.09); setTimeout(() => note(784, 0.12), 70); },
    slip() { note(160, 0.18, 'sawtooth', 0.05); },
    lantern() { note(880, 0.1); setTimeout(() => note(1174, 0.14), 80); },
    summit() {
      [523, 659, 784, 1046].forEach((freq, index) => setTimeout(() => note(freq, 0.22), index * 110));
    },
  };
}
