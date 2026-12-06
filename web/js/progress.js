// Local save. Same shape as the Flutter build's progress.dart so data can move later (new fields are additive).
window.SPROUT = window.SPROUT || {};
(function (S) {
  const KEY = 'sprout.progress.v1';
  const today = () => new Date().toISOString().slice(0, 10);
  const defSettings = () => ({ upper: false, sleepAfter: 3, unlocked: false, narrator: 1, openAll: false, calm: false, mic: false });
  const def = () => ({ worlds: {}, stickers: {}, misses: {}, day: { date: today(), lessons: 0 },
    settings: defSettings(), path: {}, stickerList: [], items: {}, trace: { mode: 'guided', clean: 0, fails: 0 } });
  let st = def();
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) { const old = JSON.parse(raw); st = Object.assign(def(), old); st.settings = Object.assign(defSettings(), old.settings || {}); }
  } catch (_) {}
  if (st.day.date !== today()) st.day = { date: today(), lessons: 0 };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (_) {} };
  S.progress = {
    get state() { return st; },
    save,
    world(id) { return st.worlds[id] || (st.worlds[id] = { stage: 0, done: 0 }); },
    stickerCount(w) { return st.stickers[w] || 0; },
    missCount(w) { return st.misses[w] || 0; },
    addSticker(w) { st.stickers[w] = (st.stickers[w] || 0) + 1; save(); },
    addMiss(w) { st.misses[w] = (st.misses[w] || 0) + 1; save(); },
    // Per-item record (a sound, a number, a word) so lessons can pick the weakest first.
    note(world, key, firstTry) {
      const k = `${world}:${key}`; const it = st.items[k] || (st.items[k] = { seen: 0, first: 0 });
      it.seen++; if (firstTry) it.first++; save();
    },
    weakness(world, key) { const it = st.items[`${world}:${key}`]; return it ? it.seen - it.first * 1.5 : 1; },
    recordLesson(id, firstTry, of) {
      const w = this.world(id); w.done++;
      const before = w.stage;
      if (firstTry >= of - 1) w.stage = Math.min(4, w.stage + 1); else if (firstTry <= Math.floor(of / 4)) w.stage = Math.max(0, w.stage - 1);
      if (w.stage !== before) w.moved = { date: today(), up: w.stage > before };
      st.day.lessons++; save();
    },
    // The Path
    nodeDone(id) { if (!st.path[id]) { st.path[id] = today(); save(); } },
    isNodeDone(id) { return !!st.path[id]; },
    // Stickers from every world (the a-garden word stickers above stay for Blend Bridge).
    addStickerItem(item) { st.stickerList.push(Object.assign({ date: today() }, item)); save(); },
    get lessonsToday() { return st.day.lessons; },
    get isSleepy() { const n = st.settings.sleepAfter; return n > 0 && st.day.lessons >= n; },
    set(k, v) { st.settings[k] = v; save(); },
    resetToday() { st.day = { date: today(), lessons: 0 }; save(); },
    wipe() { st = def(); save(); },
  };
})(window.SPROUT);
