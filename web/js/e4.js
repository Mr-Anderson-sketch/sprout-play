// E4 · Story Steps (BUILD-SPEC §4): tricky words by sight, then little sentences she reads and makes happen.
// Meet: "the cat sat on the mat". Round 1 find the tricky word · 2 read it, then drag it so · 3 which picture says it?
window.SPROUT = window.SPROUT || {};
(function (S) {
  const h = S.h, A = S.audio, P = S.progress, X = (n) => S.sfx.play(n);

  // A sentence the actors and bases can act out: "the cat is on the mat".
  S.sentenceWords = ({ actor, prep, base }) => ['the', actor, 'is', prep, 'the', base];
  S.randomScene = () => { const base = S.pick(Object.keys(S.BASES)); return { actor: S.pick(S.ACTORS), base, prep: S.pick(S.BASES[base]) }; };
  const same = (a, b) => a.actor === b.actor && a.base === b.base && a.prep === b.prep;
  // A small picture of the sentence: the base, with the actor on it (in front, on top) or in it (behind, peeking out).
  S.miniScene = ({ actor, prep, base }, w = 240) => {
    const H = Math.round(w * 0.8), bw = Math.round(w * 0.7), aw = Math.round(w * 0.36);
    const el = h('div', { class: `mini ${prep}`, style: { width: w + 'px', height: H + 'px' } });
    const b = S.cutImg(base, { class: 'base' }); Object.assign(b.style, { width: bw + 'px', left: (w - bw) / 2 + 'px', bottom: '6px' });
    const a = S.cutImg(actor, { class: 'actor' }); Object.assign(a.style, { width: aw + 'px', left: (w - aw) / 2 + 'px', bottom: H * 0.4 + 'px' });
    const place = () => { if (!b.naturalWidth) return; const bh = bw * b.naturalHeight / b.naturalWidth; a.style.bottom = 6 + bh * (prep === 'on' ? 0.78 : 0.5) + 'px'; };
    if (b.complete) place(); else b.addEventListener('load', place);
    el.append(b, a); return el;
  };
  // A row of word cards; tapping one says it. light(i) shows which word Pip is reading.
  S.sentenceRow = (ws, { left, top, upper } = {}) => {
    const row = h('div', { class: 'sentence', style: { left: left + 'px', top: top + 'px' } });
    row.cards = ws.map((w) => {
      const c = h('div', { class: 'wordcard' }, upper ? w.toUpperCase() : w);
      c.addEventListener('pointerdown', (e) => { e.preventDefault(); A.stop(); S.tapPop(c); A.say(['w:' + w], { remember: false }); });
      row.append(c); return c;
    });
    row.light = (i) => row.cards.forEach((c, k) => c.classList.toggle('reading', k === i));
    row.readItems = () => ws.flatMap((w, i) => [() => row.light(i), 'w:' + w, 160]).concat([() => row.light(-1)]);
    return row;
  };

  S.screens.e4 = (root, { node } = {}) => S.lessonShell(root, { world: 'e4', node, rounds: [3, 3, 3], run: async (L) => {
    const upper = L.upper, step = L.stage;

    // ---------- Meet: the cat sat on the mat ----------
    {
      const box = L.stageBox();
      const row = S.sentenceRow(['the', 'cat', 'sat', 'on', 'the', 'mat'], { left: 250, top: 140, upper });
      const mat = h('div', { class: 'thing wide', style: { left: '660px', top: '470px' } }, S.cutImg('mat'));
      const cat = h('div', { class: 'thing', style: { left: '420px', top: '400px' } }, S.cutImg('cat'));
      box.append(row, mat, cat);
      await L.say('Watch me!', ['p:watch_me']);
      if (!L.alive()) return;
      await A.say(row.readItems());
      if (!L.alive()) return;
      cat.classList.add('hopto'); cat.style.left = '720px'; cat.style.top = '330px'; X('pop');
      await S.wait(700); await L.say('Your turn!', ['p:your_turn']);
      if (!L.alive()) return;
    }

    // ---------- Round 1: find the tricky word ----------
    const tricky = S.TRICKY.slice().sort((a, b) => P.weakness('e4', 't:' + b) - P.weakness('e4', 't:' + a));
    const findTricky = (t) => L.task(async (T) => {
      T.key = 't:' + t;
      const show = (w) => (upper ? w.toUpperCase() : w);
      const big = h('div', { class: 'wordcard big', style: { left: '640px', top: '110px' } }, show(t));
      T.box.append(big);
      await L.say(`This word is tricky. It says "${t}".`, ['p:tricky', 300, 'w:' + t]);
      if (!L.alive()) return;
      if (step >= 1) { big.classList.add('away'); await S.wait(350); }
      const others = S.shuffle(S.TRICKY.concat(['cat', 'sun', 'pig', 'map']).filter((x) => x !== t && x.toLowerCase() !== t.toLowerCase())).slice(0, 2);
      const row = h('div', { class: 'choices words', style: { left: '430px', top: step >= 1 ? '260px' : '380px' } });
      let finished = false; const cards = {};
      S.shuffle([t, ...others]).forEach((w) => {
        const c = h('div', { class: 'wordcard choice' }, show(w)); cards[w] = c;
        c.addEventListener('pointerdown', async (e) => {
          e.preventDefault(); if (finished) return; A.stop(); S.tapPop(c);
          if (w === t) { finished = true; await T.correct(c, ['w:' + t], `"${t}"!`); T.done(); }
          else await T.wrong(c, { said: ['p:that_says', 'w:' + w], saidText: `That says "${w}".`, right: cards[t], need: ['p:find_word', 'w:' + t], needText: `Tap the word "${t}".` });
        });
        row.append(c);
      });
      T.box.append(row);
      await L.prompt(`Tap the word "${t}".`, ['p:find_word', 'w:' + t]);
      T.idle({ text: `"${t}"`, items: ['p:find_word', 'w:' + t], target: () => cards[t] });
    });

    // ---------- Round 2: read it, then make it happen ----------
    let lastScene = null;
    const readDo = (sc) => L.task(async (T) => {
      const ws = S.sentenceWords(sc); T.key = 's:' + ws.join(' ');
      const row = S.sentenceRow(ws, { left: 250, top: 140, upper }); // below Neelu's perch
      // two bases (one is the sentence's) and two actors (one is the sentence's)
      const otherBase = S.pick(Object.keys(S.BASES).filter((b) => b !== sc.base));
      const otherActor = S.pick(S.ACTORS.filter((a) => a !== sc.actor));
      const bases = S.shuffle([sc.base, otherBase]).map((b, i) => { const el = h('div', { class: 'thing base', style: { left: 400 + i * 300 + 'px', top: '420px' } }, S.cutImg(b)); el.key = b; return el; });
      const actors = S.shuffle([sc.actor, otherActor]).map((a, i) => { const el = h('div', { class: 'thing actor', style: { left: '1040px', top: 230 + i * 190 + 'px' } }, S.cutImg(a)); el.key = a; return el; });
      T.box.append(row, ...bases, ...actors);
      let finished = false;
      const rightActor = actors.find((a) => a.key === sc.actor);
      actors.forEach((el) => S.drag(el, {
        targets: () => bases,
        onTap: () => { A.stop(); A.say(['w:' + el.key], { remember: false }); },
        onDrop: (b) => {
          if (finished) return false;
          if (el.key === sc.actor && b.key === sc.base) {
            finished = true; el.remove();
            const m = S.miniScene(sc, 300); m.classList.add('placed'); Object.assign(m.style, { position: 'absolute', left: parseFloat(b.style.left) - 30 + 'px', top: '330px' });
            b.replaceWith(m); X('thud'); actors.forEach((x) => x.classList.add('nodrag')); lastScene = sc;
            (async () => { await A.say(row.readItems()); if (!L.alive()) return; await T.correct(m, [], null); T.done(); })();
            return true;
          }
          const made = S.sentenceWords({ actor: el.key, prep: S.BASES[b.key].includes(sc.prep) ? sc.prep : S.BASES[b.key][0], base: b.key });
          T.wrong(el, { said: A.sentence(made), saidText: `That is "${made.join(' ')}".`, right: el.key === sc.actor ? bases.find((x) => x.key === sc.base) : rightActor,
            need: ['p:listen', 300, ...A.sentence(ws)], needText: `Listen: "${ws.join(' ')}".` });
          return false;
        },
      }));
      const items = ['p:read_do', 300, ...(step <= 1 ? row.readItems() : [])];
      await L.prompt('Read it. Then make it happen!', items);
      T.idle({ text: 'Read it. Then make it happen!', items: ['p:read_do'], target: () => rightActor });
    });

    // ---------- Round 3: which picture says it? ----------
    const whichPic = (sc) => L.task(async (T) => {
      const ws = S.sentenceWords(sc); T.key = 'p:' + ws.join(' ');
      const row = S.sentenceRow(ws, { left: 250, top: 140, upper }); // below Neelu's perch
      // distractors: another actor in the same place, the same actor somewhere else
      const opts = [sc]; let g = 0;
      const cands = [
        () => ({ actor: S.pick(S.ACTORS.filter((a) => a !== sc.actor)), base: sc.base, prep: sc.prep }),
        () => { const base = S.pick(Object.keys(S.BASES).filter((b) => b !== sc.base)); return { actor: sc.actor, base, prep: S.BASES[base].includes(sc.prep) ? sc.prep : S.BASES[base][0] }; },
        () => (S.BASES[sc.base].length > 1 ? { actor: sc.actor, base: sc.base, prep: sc.prep === 'on' ? 'in' : 'on' } : S.randomScene()),
      ];
      while (opts.length < 3 && g++ < 40) { const c = cands[(opts.length - 1 + g) % cands.length](); if (!opts.some((o) => same(o, c))) opts.push(c); }
      const box = h('div', { class: 'choices scenes', style: { left: '360px', top: '300px' } });
      let finished = false; const cards = [];
      S.shuffle(opts).forEach((o) => {
        const card = h('div', { class: 'scenecard' }, S.miniScene(o, 240)); card.sc = o; cards.push(card);
        card.addEventListener('pointerdown', async (e) => {
          e.preventDefault(); if (finished) return; A.stop(); S.tapPop(card);
          if (same(o, sc)) { finished = true; await T.correct(card, A.sentence(ws), `"${ws.join(' ')}"`); T.done(); }
          else {
            const said = S.sentenceWords(o);
            await T.wrong(card, { said: A.sentence(said), saidText: `That one is "${said.join(' ')}".`, right: cards.find((c) => same(c.sc, sc)),
              need: ['p:listen', 300, ...A.sentence(ws)], needText: `Listen: "${ws.join(' ')}".` });
          }
        });
        box.append(card);
      });
      T.box.append(row, box);
      await L.prompt('Which picture says it?', ['p:which_one', ...(step <= 1 ? [300, ...row.readItems()] : [])]);
      T.idle({ text: 'Which picture says it?', items: ['p:which_one'], target: () => cards.find((c) => same(c.sc, sc)) });
    });

    const picks = tricky.slice(0, 2).concat(S.pick(tricky.slice(2)));
    for (const t of picks) await findTricky(t);
    const scenes = []; while (scenes.length < 6) { const s = S.randomScene(); if (!scenes.some((x) => same(x, s))) scenes.push(s); }
    for (const sc of scenes.slice(0, 3)) await readDo(sc);
    for (const sc of scenes.slice(3)) await whichPic(sc);
    const end = lastScene || scenes[0], ws = S.sentenceWords(end);
    await L.say('You read a sentence!', ['p:you_read']);
    L.finish({ world: 'e4', key: 's:' + ws.join(' '), label: ws.join(' '), kind: 'sentence', scene: end, say: A.sentence(ws) });
  } });
})(window.SPROUT);
