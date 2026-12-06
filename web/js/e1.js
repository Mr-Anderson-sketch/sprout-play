// E1 · Sound Safari (BUILD-SPEC §4): hear the first sound of a word and link it to its letter.
// One new sound per lesson, in the spec's order, keeping only sounds that have a picture (S.E1_ORDER); earlier sounds come back as review.
// Meet: Pip shows the block, Neelu brings the keyword. Round 1 who starts with /s/? · 2 sort into two baskets · 3 find the block.
window.SPROUT = window.SPROUT || {};
(function (S) {
  const h = S.h, A = S.audio, P = S.progress, X = (n) => S.sfx.play(n);
  const first = (w) => w[0];

  S.screens.e1 = (root, { node } = {}) => S.lessonShell(root, { world: 'e1', node, rounds: [3, 3, 3], run: async (L) => {
    const ORDER = S.E1_ORDER, done = P.world('e1').done;
    const snd = ORDER[Math.min(done, ORDER.length - 1)];
    const review = ORDER.slice(0, Math.min(done, ORDER.length - 1));
    const keyword = S.artFor(snd)[0];
    const upper = L.upper, step = L.stage;
    const last = S.endSound; // the last sound, not the last letter (gate ends in /t/); null keeps a word out
    // step 4 asks for the last sound in round 1, when some picture ends with this sound
    const endMode = step >= 4 && S.TILES.some((w) => last(w) === snd);
    const nChoices = step === 0 ? 2 : 3;
    const allowConf = step >= 2;
    const sayObj = (w) => ['w:' + w];
    // sounds for each task in a round: mostly the new sound, one review sound when there is one
    const targets = () => [snd, review.length && !endMode ? S.pick(review) : snd, snd];
    const objsWith = (c, of = first) => S.TILES.filter((w) => of(w) === c);
    // wrong answers: never a word with the same sound (cat is not wrong for /k/), never one whose sound is unclear
    const objsWithout = (c, n, of = first) => S.shuffle(S.TILES.filter((w) => { const s = of(w); return s != null && !S.sameSound(s, c) && (allowConf || !S.confusable(s, c)); })).slice(0, n);

    // ---------- Meet ----------
    {
      const box = L.stageBox(); L.pip.setPose('hold');
      const blk = S.block(snd, { upper }); Object.assign(blk.style, { position: 'absolute', left: '470px', top: '300px' });
      box.append(blk);
      await L.say('A new sound!', ['p:new_sound', 300, () => S.restart(blk, 'lit'), 's:' + snd]);
      if (!L.alive()) return;
      // Neelu flies in with the keyword object and drops it beside the block
      const obj = h('div', { class: 'thing carried', style: { left: '1010px', top: '120px' } }, S.cutImg(keyword));
      box.append(obj); L.neeluTo(1000, 30); await S.wait(300);
      L.neeluTo(700, 150); obj.style.left = '700px'; obj.style.top = '250px'; await S.wait(800);
      obj.classList.remove('carried'); obj.style.top = '330px'; X('thud'); L.neeluHome();
      await L.say(`${keyword}. ${keyword} starts with /${snd}/.`, ['w:' + keyword, 400, 'w:' + keyword, 'p:starts_with', 's:' + snd]);
      L.pip.setPose('idle'); S.restart(blk, 'lit');
      await L.say(`/${snd}/. Your turn!`, ['s:' + snd, 400, 'p:your_turn']);
      if (!L.alive()) return;
    }

    // ---------- Round 1: who starts with /s/? ----------
    const whoStarts = (c) => L.task(async (T) => {
      T.key = c;
      const soundOf = endMode ? last : first;
      const right = S.pick(objsWith(c, soundOf)); const opts = S.shuffle([right, ...objsWithout(c, nChoices - 1, soundOf)]);
      const xs = opts.length === 2 ? [480, 860] : [380, 670, 960];
      let done = false; const els = {};
      opts.forEach((w, i) => {
        const plot = h('div', { class: 'plot', style: { left: xs[i] + 'px', top: '540px' } });
        const el = h('div', { class: 'thing', style: { left: xs[i] + 20 + 'px', top: '330px' } }, S.cutImg(w));
        els[w] = el;
        el.addEventListener('pointerdown', async (e) => {
          e.preventDefault(); if (done) return; A.stop(); S.tapPop(el);
          if (w === right) {
            done = true; S.restart(el, 'hopping');
            await T.correct(el, [...sayObj(w), 200, endMode ? 'p:ends_in' : 'p:starts_with', 's:' + c], `${w} ${endMode ? 'ends' : 'starts'} with /${c}/!`); T.done();
          } else {
            await T.wrong(el, { said: ['p:that_is', 'w:' + w, 250, 's:' + soundOf(w), 'w:' + w], saidText: `That's ${w}. /${soundOf(w)}/ ${w}.`, right: els[right],
              need: ['p:listen', 300, 's:' + c, 500, 's:' + c, 300, 'p:we_need', 's:' + c], needText: `Listen: /${c}/… We need /${c}/.` });
          }
        });
        T.box.append(plot, el);
      });
      const ask = endMode ? 'Who ends with' : 'Who starts with';
      await L.prompt(`${ask} /${c}/?`, [endMode ? 'p:ends_with' : 'p:who_starts', 's:' + c]);
      T.idle({ text: `/${c}/?`, items: ['s:' + c], target: () => els[right] });
    });

    // ---------- Round 2: sort into two baskets ----------
    const other = (() => {
      const pool = (review.length ? review : ORDER).filter((x) => x !== snd && !S.confusable(x, snd) && objsWith(x).length);
      return pool.length ? S.pick(pool) : ORDER.find((x) => x !== snd);
    })();
    const sortOne = (c) => L.task(async (T) => {
      T.key = c;
      const baskets = [snd, other].map((s, i) => {
        const b = S.basket({ left: 380 + i * 330, top: 400, width: 230 }); b.sound = s; b.classList.add('sortbasket');
        const tag = S.block(s, { upper }); tag.classList.add('tag'); b.append(tag);
        b.addEventListener('pointerdown', (e) => { e.preventDefault(); A.stop(); S.restart(tag, 'lit'); A.say(['s:' + s], { remember: false }); });
        return b;
      });
      const w = S.pick(objsWith(c));
      const obj = h('div', { class: 'thing arriving', style: { left: '960px', top: '150px' } }, S.cutImg(w));
      T.box.append(...baskets, obj);
      const right = baskets.find((b) => b.sound === c);
      let done = false;
      obj.addEventListener('pointerdown', () => { if (!done) A.say(['w:' + w], { remember: false }); });
      S.drag(obj, {
        targets: () => baskets,
        onDrop: (t) => {
          if (done) return false;
          if (t.sound === c) {
            done = true; t.inside.append(obj); obj.classList.add('inbasket'); obj.style.left = '18%'; obj.style.top = 'auto'; obj.style.bottom = '0px';
            X('thud'); S.restart(t.querySelector('.tag'), 'lit');
            T.correct(t, ['w:' + w, 200, 's:' + c], `${w}, /${c}/!`).then(() => T.done());
            return true;
          }
          T.wrong(obj, { said: ['w:' + w, 200, 'p:starts_with', 's:' + c], saidText: `${w} starts with /${c}/.`, right,
            need: ['p:listen', 's:' + c, 300, 'w:' + w], needText: `Listen: /${c}/ ${w}.` });
          return false;
        },
      });
      await L.prompt(`${w}! Drop it in the basket that says /${c}/.`, ['w:' + w, 300, 'p:sort', 's:' + c]);
      T.idle({ text: `/${c}/`, items: ['w:' + w, 200, 's:' + c], target: () => right });
    });

    // ---------- Round 3: find the block ----------
    const findBlock = (c) => L.task(async (T) => {
      T.key = c;
      const n = step >= 3 ? 4 : 3;
      const pool = S.shuffle(ORDER.concat(['a', 'i', 'o', 'n', 'd', 'g']).filter((x, i, a) => a.indexOf(x) === i && !S.sameSound(x, c) && (allowConf || !S.confusable(x, c))));
      const letters = S.shuffle([c, ...pool.slice(0, n - 1)]);
      const shelf = h('div', { class: 'shelf', style: { left: n === 4 ? '330px' : '410px', top: '462px', width: n === 4 ? '880px' : '700px' } });
      const row = h('div', { class: 'blocks', style: { left: n === 4 ? '350px' : '440px', top: '300px', gap: n === 4 ? '64px' : '80px' } });
      let done = false; const blocks = {};
      letters.forEach((x) => {
        const b = S.block(x, { upper, onTap: async () => {
          if (done) return; A.stop();
          if (x === c) { done = true; b.classList.add('lifted-up'); await T.correct(b, ['s:' + c], `/${c}/!`); T.done(); }
          else await T.wrong(b, { said: ['p:that_says', 's:' + x], saidText: `That one says /${x}/.`, right: blocks[c],
            need: ['p:we_need', 's:' + c], needText: `We need /${c}/.` });
        } });
        blocks[x] = b; row.append(b);
      });
      T.box.append(shelf, row);
      await L.prompt(`Find the block that says /${c}/.`, ['p:find_block', 's:' + c]);
      T.idle({ text: `/${c}/`, items: ['s:' + c], target: () => blocks[c] });
    });

    for (const c of targets()) await whoStarts(c);
    for (const c of [snd, other, snd]) await sortOne(c);
    for (const c of targets()) await findBlock(c);
    L.finish({ world: 'e1', key: 's:' + snd, label: upper ? snd.toUpperCase() : snd, kind: 'sound', img: S.cut(keyword), letter: snd, say: ['s:' + snd, 300, 'w:' + keyword] });
  } });
})(window.SPROUT);
