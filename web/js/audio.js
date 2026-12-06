// Pip's voice. say(['p:hello', 300, 'w:cat', 's:c', 'n:7']) plays in order; numbers are pauses in ms; functions run in place.
// Keys: s:<letter> sound · w:<word> word · p:<key> prompt · n:<number> number (spoken from the words folder).
// Every step is time-boxed so a stuck file never freezes the UI. replay() repeats the last line (the hear-again button).
window.SPROUT = window.SPROUT || {};
(function (S) {
  const DIRS = { s: 'audio/sounds', w: 'audio/words', p: 'audio/prompts', n: 'audio/words' };
  let seq = 0, current = null, currentEnd = null, talkingCb = null, enabled = true, last = [];
  function setTalking(v) { if (talkingCb) talkingCb(v); }
  function playOne(src, maxMs) {
    return new Promise((resolve) => {
      const a = new Audio(src); current = a; let done = false;
      const end = () => { if (!done) { done = true; currentEnd = null; resolve(); } };
      currentEnd = end;
      a.addEventListener('ended', end); a.addEventListener('error', end);
      a.play().catch(end);
      setTimeout(end, maxMs);
    });
  }
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const file = (k, name) => {
    if (k === 'n') { const w = S.numWord(+name); return w ? `${DIRS.n}/${w}.mp3` : null; }
    if (k === 'w') name = String(name).replace(/ /g, '_');
    return DIRS[k] ? `${DIRS[k]}/${name}.mp3` : null;
  };
  S.audio = {
    onTalking(cb) { talkingCb = cb; },
    setEnabled(v) { enabled = v; },
    stop() { seq++; if (current) { try { current.pause(); } catch (_) {} current = null; } if (currentEnd) currentEnd(); setTalking(false); },
    async say(items, { remember = true } = {}) {
      const my = ++seq; if (!enabled) return;
      if (remember && items.some((it) => typeof it === 'string')) last = items.filter((it) => typeof it !== 'function');
      for (const it of items) {
        if (seq !== my) return;
        if (typeof it === 'number') { await sleep(it); continue; }
        if (typeof it === 'function') { it(); continue; }
        const i = String(it).indexOf(':'); const src = file(String(it).slice(0, i), String(it).slice(i + 1));
        if (!src) continue;
        setTalking(true);
        await playOne(src, 6000);
        setTalking(false);
      }
    },
    replay() { if (last.length) return this.say(last, { remember: false }); return Promise.resolve(); },
    praise() { // never the same praise twice in a row
      let k; do { k = S.PRAISE[Math.floor(Math.random() * S.PRAISE.length)]; } while (k === this._lastPraise && S.PRAISE.length > 1);
      this._lastPraise = k; return 'p:' + k;
    },
    // Say a sentence word by word: ['w:the', 120, 'w:cat', …].
    sentence(words, gap = 140) { return words.flatMap((w, i) => (i ? [gap, 'w:' + w] : ['w:' + w])); },
  };
})(window.SPROUT);
