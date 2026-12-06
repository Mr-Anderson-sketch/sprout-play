// Sound effects synthesised with WebAudio (BUILD-SPEC §5.4): tiny, consistent, never fail to load.
// The names are the contract; a recorded SFX pack can replace them one by one later.
window.SPROUT = window.SPROUT || {};
(function (S) {
  let ctx = null, master = null;
  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
      ctx = new AC(); master = ctx.createGain(); master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    const calm = S.progress && S.progress.state.settings.calm;
    master.gain.value = calm ? 0.22 : 0.45;
    return ctx;
  }
  window.addEventListener('pointerdown', () => ensure(), { capture: true });

  function tone({ type = 'sine', f0, f1 = f0, t = 0, dur = 0.15, vol = 0.3, attack = 0.006 }) {
    const c = ensure(); if (!c) return; const t0 = c.currentTime + t;
    const o = c.createOscillator(), g = c.createGain(); o.type = type;
    o.frequency.setValueAtTime(f0, t0); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + attack); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.03);
  }
  function noise({ t = 0, dur = 0.2, vol = 0.2, f0 = 800, f1 = f0, q = 1, type = 'bandpass' }) {
    const c = ensure(); if (!c) return; const t0 = c.currentTime + t;
    const len = Math.max(1, Math.ceil(c.sampleRate * dur)), buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource(); src.buffer = buf;
    const f = c.createBiquadFilter(); f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t0); if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(master); src.start(t0); src.stop(t0 + dur + 0.03);
  }
  const SOUNDS = {
    pop: () => tone({ f0: 520, f1: 900, dur: 0.09, vol: 0.22 }),
    thud: () => { tone({ f0: 170, f1: 60, dur: 0.17, vol: 0.45 }); noise({ dur: 0.05, vol: 0.07, f0: 500 }); },
    chime: () => { tone({ type: 'triangle', f0: 1319, dur: 0.5, vol: 0.2 }); tone({ f0: 1976, t: 0.09, dur: 0.65, vol: 0.16 }); },
    chime_small: () => tone({ type: 'triangle', f0: 1319, dur: 0.35, vol: 0.12 }),
    boop: () => tone({ f0: 420, f1: 250, dur: 0.24, vol: 0.16 }),
    whoosh: () => noise({ dur: 0.34, vol: 0.1, f0: 300, f1: 2400, q: 0.7 }),
    sparkle: () => [0, 0.06, 0.12, 0.18].forEach((t, i) => tone({ f0: 2200 + i * 330, t, dur: 0.13, vol: 0.07 })),
    fanfare: () => [523, 659, 784, 1047].forEach((f, i) => tone({ type: 'triangle', f0: f, t: i * 0.14, dur: i === 3 ? 0.75 : 0.24, vol: 0.18 })),
    snap: () => { noise({ dur: 0.04, vol: 0.18, f0: 3000, type: 'highpass' }); tone({ f0: 1100, f1: 700, dur: 0.07, vol: 0.16 }); },
    tumble: () => [0, 0.17, 0.36].forEach((t, i) => tone({ f0: 190 - i * 30, f1: 70, t, dur: 0.16, vol: 0.38 })),
    tick: () => tone({ type: 'square', f0: 1800, dur: 0.03, vol: 0.045 }),
    page: () => noise({ dur: 0.24, vol: 0.11, f0: 1600, f1: 600, q: 0.6 }),
    chirp: () => { tone({ f0: 2100, f1: 3400, dur: 0.08, vol: 0.1 }); tone({ f0: 2300, f1: 3800, t: 0.1, dur: 0.08, vol: 0.1 }); },
    hmm: () => tone({ type: 'triangle', f0: 196, f1: 176, dur: 0.5, vol: 0.16, attack: 0.06 }),
    star: () => [988, 1319, 1760].forEach((f, i) => tone({ type: 'triangle', f0: f, t: i * 0.07, dur: 0.26, vol: 0.13 })),
    splash: () => noise({ dur: 0.3, vol: 0.14, f0: 900, f1: 300, q: 0.9 }),
  };
  S.sfx = { play(name) { try { const s = SOUNDS[name]; if (s) s(); } catch (_) {} } };
})(window.SPROUT);
