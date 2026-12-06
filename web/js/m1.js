// M1 · Count the Garden (BUILD-SPEC §4): one tap per thing, read the numerals 1–10, feed Pip exactly N.
// Meet: Neelu drops three mangoes in Pip's basket while he counts. Round 1 feed Pip (drag N) · 2 how many? (tap the numeral) · 3 make the number (tap N in).
window.SPROUT = window.SPROUT || {};
(function (S) {
  const h = S.h, A = S.audio, X = (n) => S.sfx.play(n);
  const RANGE = [[1, 5], [1, 5], [6, 10], [1, 10], [2, 10]];
  const num = (k) => 'n:' + k;
  // dice patterns (1–5) and two rows (6–10), as fractions of the card
  const DICE = { 1: [[.5, .5]], 2: [[.3, .3], [.7, .7]], 3: [[.25, .25], [.5, .5], [.75, .75]], 4: [[.3, .28], [.7, .28], [.3, .72], [.7, .72]], 5: [[.25, .25], [.75, .25], [.5, .5], [.25, .75], [.75, .75]] };
  const layout = (n) => n <= 5 ? DICE[n] : Array.from({ length: n }, (_, i) => { const top = i < 5, k = top ? i : i - 5; return [.12 + k * .19, top ? .3 : .72]; });

  // Mango helpers shared with the stories.
  S.mango = (w = 96) => h('div', { class: 'mango', style: { width: w + 'px' } }, S.cutImg('mango'));
  S.basketSlot = (m, k) => { const row = Math.floor(k / 3), col = k % 3; m.style.left = (col * 31 + (row % 2) * 9) + '%'; m.style.bottom = (row * 30) + 'px'; m.style.top = 'auto'; };

  S.screens.m1 = (root, { node } = {}) => S.lessonShell(root, { world: 'm1', node, rounds: [3, 3, 3], run: async (L) => {
    const [lo, hi] = RANGE[L.stage] || RANGE[0];
    const used = [];
    const pickN = () => { let k, g = 0; do { k = S.rand(lo, hi); } while (used.includes(k) && g++ < 30); used.push(k); return k; };

    // A basket in front of Pip and a pile of mangoes on the right.
    const scene = (box, count) => {
      const basket = S.basket({ left: 400, top: 372, width: 250 });
      const pile = h('div', { class: 'pile', style: { left: '752px', top: '318px', width: '430px', height: '320px' } });
      box.append(basket, pile);
      const mangos = [];
      for (let i = 0; i < count; i++) {
        const m = S.mango(96); m.home = i; pile.append(m); toPile(m); mangos.push(m);
      }
      return { basket, pile, mangos };
    };
    const toPile = (m) => { const i = m.home, col = i % 4, row = Math.floor(i / 4); Object.assign(m.style, { left: col * 104 + (row % 2) * 22 + 'px', top: row * 98 + 'px', bottom: 'auto' }); m.style.setProperty('--r', ((i * 37) % 21 - 10) + 'deg'); };

    // ---------- Meet ----------
    {
      const box = L.stageBox();
      const basket = S.basket({ left: 520, top: 330, width: 250 }); box.append(basket);
      await L.say('Watch me!', ['p:watch_me']);
      for (let i = 0; i < 3; i++) {
        if (!L.alive()) return;
        L.neeluTo(590 + i * 30, 170); await S.wait(700);
        const m = S.mango(70); m.classList.add('dropin'); basket.inside.append(m); S.basketSlot(m, i); X('thud');
        await A.say([num(i + 1)]); await S.wait(200);
      }
      L.neeluHome();
      await L.say('Three mangoes! Your turn!', [num(3), 'p:mangoes', 400, 'p:your_turn']);
      if (!L.alive()) return;
    }

    // ---------- Round 1: feed Pip (drag N into the basket) ----------
    const feed = (N, tapMode) => L.task(async (T) => {
      T.key = 'n' + N;
      const { basket, pile, mangos } = scene(T.box, Math.min(12, N + 3));
      let inB = [], finished = false, busy = false;
      if (tapMode) T.box.append(S.block(String(N), { kind: 'num' })); // the numeral she has to make
      const sign = T.box.querySelector('.block'); if (sign) Object.assign(sign.style, { position: 'absolute', left: '470px', top: '150px' });
      const relayout = () => inB.forEach((m, k) => S.basketSlot(m, k));
      const intoBasket = (m) => { m.classList.remove('glow'); basket.inside.append(m); inB.push(m); m.style.width = '70px'; relayout(); };
      const outOfBasket = (m) => { inB = inB.filter((x) => x !== m); pile.append(m); m.style.width = '96px'; m.classList.remove('glow'); toPile(m); relayout(); };
      const lockAll = () => mangos.forEach((m) => m.classList.add('nodrag'));
      const counted = async () => {
        const c = inB.length;
        if (c === N) {
          finished = true; lockAll(); basket.classList.add('glow');
          if (tapMode) { await L.say(`Stop! ${N} mangoes!`, ['p:stop', 200, num(c), 'p:mangoes']); await T.correct(basket, [], `${N} mangoes!`); }
          else { await L.say(null, [num(c), 200, 'p:mangoes']); await T.correct(basket, ['p:yum'], `${N} mangoes. Yum!`); }
          T.done();
        } else if (c > N) {
          T.tries++; X('boop'); L.pip.flash('oops', 1300); S.restart(inB[inB.length - 1], 'wobble');
          await L.say(`That's ${c}. Too many! Take one out.`, ['p:that_is', num(c), 200, 'p:too_many']);
          if (!L.alive() || finished) return;
          if (T.tries === 2) inB.slice(N).forEach((m) => m.classList.add('glow'));
          if (tapMode || T.tries >= 3) { // the extra one hops back out by itself
            T.helped = true; await S.wait(300);
            while (inB.length > N) { const m = inB[inB.length - 1]; outOfBasket(m); S.restart(m, 'hopback'); }
            X('pop'); counted();
          }
        } else {
          A.say([num(c)], { remember: false });
        }
      };
      if (tapMode) {
        mangos.forEach((m) => m.addEventListener('pointerdown', (e) => {
          e.preventDefault(); if (finished || busy || m.parentElement !== pile) return;
          busy = true; setTimeout(() => { busy = false; }, 280);
          intoBasket(m); S.restart(m, 'dropin'); X('thud'); counted();
        }));
        await L.prompt('Tap them into the basket.', ['p:tap_into']);
      } else {
        mangos.forEach((m) => S.drag(m, {
          targets: () => [m.parentElement === basket.inside ? pile : basket],
          onDrop: (t) => {
            if (finished) return false;
            if (t === basket) { intoBasket(m); X('thud'); } else { outOfBasket(m); X('pop'); }
            counted(); return true;
          },
        }));
        await L.prompt(`Pip wants ${N} mangoes.`, ['p:wants', num(N), 'p:mangoes']);
      }
      T.idle({
        text: tapMode ? 'We need one more.' : `Pip wants ${N} mangoes.`,
        items: tapMode ? ['p:need_one_more'] : ['p:wants', num(N), 'p:mangoes'],
        target: () => inB.length > N ? inB[inB.length - 1] : mangos.find((m) => m.parentElement === pile),
      });
    });

    // ---------- Round 2: how many? (tap the numeral) ----------
    const howMany = (N) => L.task(async (T) => {
      T.key = 'n' + N;
      const card = h('div', { class: 'countcard', style: { left: '560px', top: '104px' } });
      const items = layout(N).map(([fx, fy]) => { const m = S.mango(64); m.classList.add('still'); Object.assign(m.style, { left: `calc(${fx * 100}% - 32px)`, top: `calc(${fy * 100}% - 38px)` }); card.append(m); return m; });
      const others = S.shuffle(Array.from({ length: hi - lo + 1 }, (_, i) => lo + i).filter((k) => k !== N)).slice(0, 2);
      const row = h('div', { class: 'choices', style: { left: '519px', top: '420px' } });
      let done = false; const blocks = {};
      S.shuffle([N, ...others]).forEach((k) => {
        const b = S.block(String(k), { kind: 'num', onTap: async () => {
          if (done) return; A.stop();
          if (k === N) {
            done = true; await L.countUp(items, { gap: 60 });
            await T.correct(b, [num(N)], `${N}!`); T.done();
          } else {
            await T.wrong(b, { said: ['p:that_says', num(k)], saidText: `That says ${k}.`, right: blocks[N],
              need: ['p:count_with_me', ...items.flatMap((m, i) => [() => S.restart(m, 'counted'), num(i + 1), 80])], needText: 'Count with me!' });
          }
        } });
        blocks[k] = b; row.append(b);
      });
      T.box.append(card, row);
      await L.prompt('How many? Tap the number.', ['p:how_many']);
      T.idle({ text: 'How many?', items: ['p:how_many'], target: () => blocks[N] });
    });

    // ---------- the lesson ----------
    for (let i = 0; i < 3; i++) await feed(pickN(), false);
    used.length = 0;
    for (let i = 0; i < 3; i++) await howMany(pickN());
    used.length = 0;
    let last = 0;
    for (let i = 0; i < 3; i++) { last = pickN(); await feed(last, true); }
    L.finish({ world: 'm1', key: 'n' + last, label: String(last), kind: 'number', n: last, say: [num(last), 200, 'p:mangoes'] });
  } });
})(window.SPROUT);
