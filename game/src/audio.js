// Sound, synthesised with WebAudio — no audio files, no network. A tiny
// blip per event: chop, pickup, build, bite, wolf down, daybreak, win.
// The first user gesture unlocks the context; screenshots stay silent.

export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context) return context;
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      context = new Ctor();
    } catch {
      context = null;
    }
    return context;
  }

  function tone(freq, seconds, type, gainValue, when) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx) return;
    const start = ctx.currentTime + (when ?? 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type ?? 'sine';
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(gainValue ?? 0.08, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + seconds + 0.02);
  }

  return {
    unlock() { ensure(); },
    chop() { tone(180, 0.09, 'square', 0.05); tone(120, 0.08, 'square', 0.04, 0.05); },
    pickup() { tone(660, 0.08, 'sine', 0.06); tone(880, 0.1, 'sine', 0.05, 0.07); },
    build() { tone(220, 0.12, 'triangle', 0.08); tone(330, 0.12, 'triangle', 0.07, 0.1); tone(440, 0.16, 'triangle', 0.06, 0.2); },
    hurt() { tone(140, 0.18, 'sawtooth', 0.09); },
    wolfDown() { tone(520, 0.1, 'square', 0.06); tone(390, 0.14, 'square', 0.06, 0.09); },
    daybreak() { tone(523, 0.14, 'sine', 0.06); tone(659, 0.14, 'sine', 0.06, 0.12); tone(784, 0.22, 'sine', 0.06, 0.24); },
    win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.07, i * 0.14)); },
    toggleMute() { muted = !muted; return muted; },
  };
}
