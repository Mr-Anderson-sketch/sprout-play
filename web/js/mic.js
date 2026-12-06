// Optional listening for "Say it" (BUILD-SPEC §8, decision 2). Off unless a grown-up switches on "Let Pip listen".
// It measures loudness only, in the browser, while the button is held: nothing is recorded, kept or sent.
// Needs a secure page (https or localhost); on a plain LAN address the browser hides the microphone and Pip uses the star instead.
window.SPROUT = window.SPROUT || {};
(function (S) {
  let stream = null, ctx = null, an = null, buf = null, stopNow = null;
  S.mic = {
    get on() { return !!(S.progress.state.settings.mic && navigator.mediaDevices && navigator.mediaDevices.getUserMedia); },
    async open() {
      if (an) { if (ctx.state === 'suspended') ctx.resume().catch(() => {}); return true; }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
        const AC = window.AudioContext || window.webkitAudioContext; ctx = new AC(); ctx.resume().catch(() => {});
        an = ctx.createAnalyser(); an.fftSize = 1024; ctx.createMediaStreamSource(stream).connect(an);
        buf = new Float32Array(an.fftSize); return true;
      } catch (_) { S.mic.close(); return false; }
    },
    // The loudest moment (RMS, 0–1) over `ms`, or until stop() is called.
    listen(ms = 4000) {
      return new Promise((resolve) => {
        if (!an) return resolve(0);
        let peak = 0, done = false; const t0 = performance.now();
        const finish = () => { if (!done) { done = true; stopNow = null; resolve(peak); } };
        stopNow = finish;
        const tick = () => {
          if (done) return;
          an.getFloatTimeDomainData(buf); let s = 0; for (let i = 0; i < buf.length; i++) s += buf[i] * buf[i];
          peak = Math.max(peak, Math.sqrt(s / buf.length));
          if (performance.now() - t0 >= ms) finish(); else requestAnimationFrame(tick);
        };
        tick();
      });
    },
    stop() { if (stopNow) stopNow(); },
    close() {
      if (stopNow) stopNow();
      if (stream) stream.getTracks().forEach((t) => t.stop());
      if (ctx) ctx.close().catch(() => {});
      stream = ctx = an = buf = null;
    },
  };
})(window.SPROUT);
