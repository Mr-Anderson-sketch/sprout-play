// M2 · Ten and Some More (BUILD-SPEC §4): a teen number is a full ten-frame and some more; read and write 11–20.
// Meet: Pip fills a ten-frame, "ten!", then two more. Round 1 make ten · 2 and some more (count on) · 3 trace it, then match it.
window.SPROUT = window.SPROUT || {};
(function (S) {
  const h = S.h, A = S.audio, X = (n) => S.sfx.play(n);
  const RANGE = [[11, 13], [11, 15], [16, 20], [11, 20], [11, 20]];
  const num = (k) => 'n:' + k;

  // A ten-frame: two rows of five. Counters fill the next empty cell.
  S.tenFrame = ({ left, top, filled = 0, cell = 70, cls = '' } = {}) => {
    const f = h('div', { class: `tenframe ${cls}`, style: { left: left + 'px', top: top + 'px', '--cell': cell + 'px' } });
    f.cells = Array.from({ length: 10 }, () => { const c = h('div', { class: 'cell' }); f.append(c); return c; });
    f.count = () => f.cells.filter((c) => c.firstChild).length;
    f.add = (m) => { const c = f.cells.find((x) => !x.firstChild); if (!c) return false; c.append(m || S.mango(cell - 12)); return c.firstChild; };
    f.removeLast = () => { const c = [...f.cells].reverse().find((x) => x.firstChild); if (c) c.firstChild.remove(); };
    for (let i = 0; i < filled; i++) f.add();
    return f;
  };
  // A mini picture of 10 + k for matching
  const teenPicture = (n, onTap) => {
    const card = h('div', { class: 'teencard' });
    card.append(S.tenFrame({ left: 18, top: 22, filled: 10, cell: 34, cls: 'tiny' }), S.tenFrame({ left: 218, top: 22, filled: n - 10, cell: 34, cls: 'tiny' }));
    card.addEventListener('pointerdown', (e) => { e.preventDefault(); onTap(card); });
    return card;
  };

  S.screens.m2 = (root, { node } = {}) => S.lessonShell(root, { world: 'm2', node, rounds: [3, 3, 2], run: async (L) => {
    const [lo, hi] = RANGE[L.stage] || RANGE[0];
    const pre = L.stage === 0 ? [7, 8, 8] : [5, 6, 7];
    // pile spots: rows of seven, so twelve still fit on the stage
    const spot = (m) => Object.assign(m.style, { left: (m.home % 7) * 104 + 'px', top: Math.floor(m.home / 7) * 92 + (m.home % 2) * 14 + 'px' });
    const pile = (box, count, left = 380) => {
      const row = h('div', { class: 'pile row', style: { left: left + 'px', top: '420px' } });
      const ms = Array.from({ length: count }, (_, i) => { const m = S.mango(92); m.home = i; spot(m); row.append(m); return m; });
      box.append(row); return { row, ms };
    };

    // ---------- Meet ----------
    {
      const box = L.stageBox();
      const a = S.tenFrame({ left: 360, top: 150 }), b = S.tenFrame({ left: 784, top: 150 });
      box.append(a, b);
      await L.say('Watch me!', ['p:watch_me']);
      for (let i = 1; i <= 10; i++) { if (!L.alive()) return; const m = a.add(); S.restart(m, 'dropin'); X('tick'); await A.say([num(i)]); }
      S.restart(a, 'glowpulse'); await L.say('Ten!', ['p:ten']);
      for (let i = 11; i <= 12; i++) { if (!L.alive()) return; const m = b.add(); S.restart(m, 'dropin'); X('tick'); await A.say([num(i)]); }
      await L.say('Ten… eleven, twelve. Your turn!', [num(10), 200, num(11), num(12), 400, 'p:your_turn']);
      if (!L.alive()) return;
    }

    // ---------- Round 1: make ten ----------
    const makeTen = (k) => L.task(async (T) => {
      T.key = 'ten';
      const f = S.tenFrame({ left: 470, top: 130, filled: k }); T.box.append(f);
      const { ms } = pile(T.box, 10 - k + 1, 440);
      let finished = false;
      // onDrop must answer at once (true = keep it); the talking happens after
      ms.forEach((m) => S.drag(m, {
        targets: () => [f],
        onDrop: () => {
          if (finished || f.count() >= 10) return false;
          m.remove(); m.style.left = m.style.top = ''; f.add(m); m.classList.add('nodrag');
          X('tick'); const c = f.count();
          if (c === 10) {
            finished = true; ms.forEach((x) => x.classList.add('nodrag')); S.restart(f, 'glowpulse');
            (async () => { await L.say('Ten!', [num(10), 200, 'p:ten']); await T.correct(f, [], 'Ten!'); T.done(); })();
          } else A.say([num(c)], { remember: false });
          return true;
        },
      }));
      await L.prompt(`${k}. Make ten!`, [num(k), 300, 'p:make_ten']);
      T.idle({ text: 'Make ten!', items: ['p:make_ten'], target: () => ms.find((m) => m.parentElement && m.parentElement.classList.contains('pile')) });
    });

    // ---------- Round 2: ten and some more ----------
    const someMore = (n) => L.task(async (T) => {
      T.key = 'n' + n;
      const a = S.tenFrame({ left: 360, top: 130, filled: 10 }), b = S.tenFrame({ left: 784, top: 130 });
      T.box.append(a, b);
      const { row, ms } = pile(T.box, n - 10 + 2, 400);
      let finished = false, busy = false;
      const home = (m) => { m.classList.remove('nodrag'); row.append(m); spot(m); S.restart(m, 'hopback'); };
      ms.forEach((m) => S.drag(m, {
        targets: () => [b],
        onDrop: () => {
          if (finished || busy || b.count() >= 10) return false;
          m.remove(); m.style.left = m.style.top = ''; b.add(m); m.classList.add('nodrag');
          X('tick'); const c = 10 + b.count();
          if (c === n) {
            finished = true; ms.forEach((x) => x.classList.add('nodrag'));
            const blk = S.block(String(n), { kind: 'num' }); blk.classList.add('popnum'); Object.assign(blk.style, { position: 'absolute', left: '1060px', top: '420px' }); T.box.append(blk);
            (async () => { await L.say(null, [num(c)]); await T.correct(blk, [num(10), 'p:and', num(n - 10), 'p:more'], `${n}! Ten and ${n - 10} more.`); T.done(); })();
          } else if (c > n) {
            // one too many: Pip says so and the extra one hops back to the pile by itself
            busy = true; T.tries++; X('boop'); L.pip.flash('oops', 1300); S.restart(m, 'wobble');
            (async () => {
              await L.say(`That's ${c}! We wanted ${n}.`, ['p:that_is', num(c), 200, 'p:we_wanted', num(n)]);
              if (!L.alive()) return; m.remove(); home(m); X('pop'); busy = false;
            })();
          } else A.say([num(c)], { remember: false });
          return true;
        },
      }));
      await L.prompt(`Make ${n}! Count on with me: ten…`, ['p:make', num(n), 400, 'p:count_on', num(10)]);
      T.idle({ text: `Make ${n}.`, items: ['p:make', num(n)], target: () => ms.find((m) => m.parentElement === row) });
    });

    // ---------- Round 3: trace it, then match it ----------
    const traceIt = (n) => L.task(async (T) => {
      T.key = 'write' + n;
      const mode = S.traceMode();
      L.prompt(`${n}. Trace it with your finger.`, [num(n), 300, 'p:write_it']);
      T.idle({ text: 'Trace it with your finger.', items: ['p:write_it'], target: () => T.box.querySelector('.trace .start') });
      const r = await S.trace(T.box, { digits: n, left: 520, top: 130, height: 330, mode });
      if (!L.alive()) return;
      S.traceResult(r.clean); if (r.fails >= 3) T.helped = true;
      await T.correct(T.box.querySelector('.trace'), [num(n)], `${n}!`); T.done();
    });
    const matchIt = (n) => L.task(async (T) => {
      T.key = 'n' + n;
      let other; do { other = S.rand(Math.max(11, n - 3), Math.min(20, n + 3)); } while (other === n);
      let finished = false; const cards = {};
      const row = h('div', { class: 'choices', style: { left: '330px', top: '190px', gap: '40px' } });
      S.shuffle([n, other]).forEach((k) => {
        const c = teenPicture(k, async (card) => {
          if (finished) return; A.stop();
          if (k === n) { finished = true; await T.correct(card, [num(n)], `${n}!`); T.done(); }
          else await T.wrong(card, { said: ['p:that_is', num(k)], saidText: `That's ${k}.`, right: cards[n], need: ['p:count_on', num(10), ...Array.from({ length: n - 10 }, (_, i) => num(11 + i))], needText: `Count on: ten… ${n}.` });
        });
        cards[k] = c; row.append(c);
      });
      const blk = S.block(String(n), { kind: 'num' }); Object.assign(blk.style, { position: 'absolute', left: '700px', top: '500px', transform: 'scale(.8)' });
      T.box.append(row, blk);
      await L.prompt(`Tap the one that shows ${n}.`, ['p:match_it', num(n)]);
      T.idle({ text: `${n}`, items: ['p:match_it', num(n)], target: () => cards[n] });
    });

    for (const k of pre) await makeTen(k);
    const ns = S.shuffle(Array.from({ length: hi - lo + 1 }, (_, i) => lo + i));
    const pickN = (i) => ns[i % ns.length];
    for (let i = 0; i < 3; i++) await someMore(pickN(i));
    const last = pickN(3);
    await traceIt(last);
    await matchIt(last);
    L.finish({ world: 'm2', key: 'n' + last, label: String(last), kind: 'number', n: last, say: [num(last)] });
  } });
})(window.SPROUT);
