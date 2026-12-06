// M3 · Number Builders (BUILD-SPEC §4): two parts make a whole (bonds to 10), and which is more or fewer.
// Meet: a tower of 2 and a tower of 3 snap into 5. Round 1 make a tower of N (drag the part that fits) · 2 which two make N? · 3 taller / fewer.
window.SPROUT = window.SPROUT || {};
(function (S) {
  const h = S.h, A = S.audio, X = (n) => S.sfx.play(n);
  const RANGE = [[5, 5], [6, 7], [8, 10], [5, 10], [5, 10]];
  const num = (k) => 'n:' + k;
  const CUBE = 44, GAP = 3, FLOOR = 150; // FLOOR: the floor line, measured up from the bottom of the stage
  const H = (n) => n * (CUBE + GAP);
  const COLORS = ['sky', 'mango', 'leaf', 'berry', 'grape'];

  // A tower of cubes standing on the floor. t.add(k, colour) puts k more on top.
  S.tower = (n, { color = 'sky', cube = CUBE, left = 0, bottom = FLOOR } = {}) => {
    const t = h('div', { class: 'tower', style: { '--cube': cube + 'px', left: left + 'px', bottom: bottom + 'px' } });
    t.n = 0; t.color = color;
    t.add = (k, c = color) => { for (let i = 0; i < k; i++) t.append(h('i', { class: 'cube ' + c })); t.n += k; return t; };
    t.add(n); return t;
  };
  const bond = (a, b, n) => [num(a), 'p:and', num(b), 'p:makes', num(n)];
  const bondText = (a, b, n) => `${a} and ${b} make ${n}.`;

  S.screens.m3 = (root, { node } = {}) => S.lessonShell(root, { world: 'm3', node, rounds: [3, 3, 3], run: async (L) => {
    const [lo, hi] = RANGE[L.stage] || RANGE[0];
    const pickN = () => S.rand(lo, hi);

    // ---------- Meet ----------
    {
      const box = L.stageBox();
      const t1 = S.tower(2, { color: 'sky', left: 560 }), t2 = S.tower(3, { color: 'mango', left: 760 });
      box.append(t1, t2);
      await L.say('Watch me!', ['p:watch_me']);
      S.restart(t1, 'lit'); await L.say('Two…', [num(2)]);
      S.restart(t2, 'lit'); await L.say('…and three…', ['p:and', num(3)]);
      if (!L.alive()) return;
      t2.classList.add('sliding'); t2.style.left = '560px'; t2.style.bottom = FLOOR + H(2) + 'px';
      await S.wait(650); if (!L.alive()) return;
      t2.remove(); t1.add(3, 'mango'); X('snap'); S.restart(t1, 'glowpulse');
      await L.say('Two and three make five!', ['p:makes', num(5)]);
      await L.say('Your turn!', ['p:your_turn']);
      if (!L.alive()) return;
    }

    // ---------- Round 1: make a tower of N (drag the part that fits) ----------
    let lastBond = null;
    const makeTower = (N) => L.task(async (T) => {
      const a = S.rand(1, N - 1), b = N - a; T.key = `${Math.min(a, b)}+${Math.max(a, b)}`;
      const zone = h('div', { class: 'dropzone', style: { left: '400px', bottom: FLOOR - 16 + 'px', width: '214px', height: H(N) + 56 + 'px' } });
      const ghost = h('div', { class: 'ghost', style: { left: '483px', bottom: FLOOR + 'px', width: CUBE + 'px', height: H(N) - GAP + 'px' } });
      const base = S.tower(a, { color: 'sky', left: 483 });
      const sign = S.block(String(N), { kind: 'num' }); sign.classList.add('sign');
      Object.assign(sign.style, { position: 'absolute', left: '640px', top: '120px' });
      const opts = S.shuffle([b, ...S.shuffle([b - 2, b - 1, b + 1, b + 2].filter((k) => k >= 1 && k <= 9)).slice(0, 2)]);
      const cands = opts.map((k, i) => { const t = S.tower(k, { color: COLORS[1 + i], left: 820 + i * 140 }); t.val = k; return t; });
      T.box.append(zone, ghost, base, sign, ...cands);
      const right = cands.find((t) => t.val === b);
      let finished = false;
      cands.forEach((t) => S.drag(t, {
        targets: () => [zone],
        onTap: () => { A.stop(); A.say([num(t.val)], { remember: false }); },
        onDrop: () => {
          if (finished) return false;
          if (a + t.val === N) {
            finished = true; t.remove(); base.add(t.val, t.color); ghost.classList.add('full'); X('snap'); S.restart(base, 'glowpulse');
            cands.forEach((x) => x.classList.add('nodrag')); lastBond = { a, b, N };
            (async () => { await T.correct(base, bond(a, b, N), bondText(a, b, N)); T.done(); })();
            return true;
          }
          T.wrong(t, { said: bond(a, t.val, a + t.val), saidText: bondText(a, t.val, a + t.val), right,
            need: ['p:make_tower', num(N)], needText: `Make a tower of ${N}.` });
          return false;
        },
      }));
      await L.prompt(`Make a tower of ${N}.`, ['p:make_tower', num(N)]);
      T.idle({ text: `Make a tower of ${N}.`, items: ['p:make_tower', num(N)], target: () => right });
    });

    // ---------- Round 2: which two make N? (tap two towers) ----------
    const whichTwo = (N) => L.task(async (T) => {
      const a = S.rand(1, N - 1), b = N - a; T.key = `${Math.min(a, b)}+${Math.max(a, b)}`;
      // two more towers that make no pair to N; parts smaller than N first, so the towers stay short
      const vals = [a, b];
      const fill = (lo2, hi2) => { for (let g = 0; vals.length < 4 && hi2 >= lo2 && g < 100; g++) { const x = S.rand(lo2, hi2); if (!vals.includes(x) && !vals.some((v) => v + x === N)) vals.push(x); } };
      fill(1, N - 1); fill(N + 1, Math.min(N + 3, 10));
      const sign = S.block(String(N), { kind: 'num' }); sign.classList.add('sign');
      Object.assign(sign.style, { position: 'absolute', left: '360px', top: '110px' });
      T.box.append(sign);
      const cols = S.shuffle(vals).map((v, i) => {
        const t = S.tower(v, { color: COLORS[i % COLORS.length], left: 53, bottom: 10 });
        const col = h('div', { class: 'towercol', style: { left: 470 + i * 175 + 'px', bottom: FLOOR - 10 + 'px' } }, t);
        col.val = v; col.t = t; T.box.append(col); return col;
      });
      let picked = null, finished = false, busy = false;
      cols.forEach((col) => col.addEventListener('pointerdown', async (e) => {
        e.preventDefault(); if (finished || busy) return; A.stop(); X('pop');
        if (picked === col) { col.classList.remove('picked'); picked = null; return; }
        if (!picked) { picked = col; col.classList.add('picked'); A.say([num(col.val)], { remember: false }); return; }
        const p = picked; picked = null; col.classList.add('picked');
        if (p.val + col.val === N) {
          finished = true; await S.wait(250); if (!L.alive()) return;
          col.t.remove(); p.t.add(col.val, col.t.color); p.classList.remove('picked'); col.classList.remove('picked');
          X('snap'); S.restart(p.t, 'glowpulse');
          await T.correct(p.t, bond(p.val, col.val, N), bondText(p.val, col.val, N)); T.done();
        } else {
          busy = true; await S.wait(300);
          p.classList.remove('picked'); col.classList.remove('picked');
          await T.wrong(col, { said: bond(p.val, col.val, p.val + col.val), saidText: bondText(p.val, col.val, p.val + col.val),
            right: cols.find((c) => c.val === a), need: ['p:which_two', num(N)], needText: `Which two make ${N}?` });
          busy = false;
        }
      }));
      await L.prompt(`Which two make ${N}?`, ['p:which_two', num(N)]);
      T.idle({ text: `Which two make ${N}?`, items: ['p:which_two', num(N)], target: () => cols.find((c) => c.val === a) });
    });

    // ---------- Round 3: taller / fewer ----------
    const compare = (kind) => L.task(async (T) => {
      T.key = kind;
      let x, y; do { x = S.rand(1, 10); y = S.rand(1, 10); } while (Math.abs(x - y) < (L.stage < 2 ? 3 : 1));
      const want = kind === 'taller' ? Math.max(x, y) : Math.min(x, y);
      const fact = (v, o) => (v > o ? [num(v), 'p:more_than', num(o)] : [num(v), 'p:fewer_than', num(o)]);
      const factText = (v, o) => (v > o ? `${v} is more than ${o}.` : `${v} is fewer than ${o}.`);
      let finished = false;
      const cols = [x, y].map((v, i) => {
        const t = S.tower(v, { color: i ? 'mango' : 'sky', left: 53, bottom: 10 });
        const col = h('div', { class: 'towercol', style: { left: 560 + i * 280 + 'px', bottom: FLOOR - 10 + 'px' } }, t);
        col.val = v; T.box.append(col);
        col.addEventListener('pointerdown', async (e) => {
          e.preventDefault(); if (finished) return; A.stop();
          const o = v === x ? y : x;
          if (v === want) {
            finished = true;
            cols.forEach((c) => c.append(h('div', { class: 'towerlabel' }, String(c.val))));
            await T.correct(t, fact(v, o), factText(v, o)); T.done();
          } else {
            await T.wrong(col, { said: fact(v, o), saidText: factText(v, o), right: cols.find((c) => c.val === want), need: [`p:${kind}`], needText: kind === 'taller' ? 'Which tower is taller?' : 'Which tower has fewer?' });
          }
        });
        return col;
      });
      const text = kind === 'taller' ? 'Which tower is taller?' : 'Which tower has fewer?';
      await L.prompt(text, [`p:${kind}`]);
      T.idle({ text, items: [`p:${kind}`], target: () => cols.find((c) => c.val === want) });
    });

    for (let i = 0; i < 3; i++) await makeTower(pickN());
    for (let i = 0; i < 3; i++) await whichTwo(pickN());
    for (const k of ['taller', 'fewer', S.pick(['taller', 'fewer'])]) await compare(k);
    const lb = lastBond || { a: 2, b: 3, N: 5 };
    L.finish({ world: 'm3', key: 'b' + lb.N, label: `${lb.a} + ${lb.b}`, kind: 'bond', a: lb.a, b: lb.b, n: lb.N, say: bond(lb.a, lb.b, lb.N) });
  } });
})(window.SPROUT);
