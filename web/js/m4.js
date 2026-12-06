// M4 · Tens to a Hundred (BUILD-SPEC §4): ten ones snap into a ten; count in tens to 100.
// Meet: ten cubes line up and snap into a rod. Round 1 finish a rod (count on) · 2 stack tens to a number, then trace it · 3 fill the hundred wall.
window.SPROUT = window.SPROUT || {};
(function (S) {
  const h = S.h, A = S.audio, X = (n) => S.sfx.play(n);
  const num = (k) => 'n:' + k;
  const DEC = [[2, 4], [2, 6], [3, 9], [2, 9], [2, 9]]; // how many tens to stack, by step
  const PRE = [[7, 8], [6, 8], [5, 7], [5, 7], [4, 6]]; // cubes already on the rail, by step
  const WALL_PRE = [6, 5, 4, 2, 0];                     // rows already in the hundred wall, by step
  const C = 32;                                         // cube size inside rods

  // A rail of ten slots: cubes fill it left to right and snap into a rod at ten.
  const rail = ({ left, top, filled = 0 }) => {
    const r = h('div', { class: 'rail', style: { left: left + 'px', top: top + 'px' } });
    r.slots = Array.from({ length: 10 }, () => { const s = h('div', { class: 'rslot' }); r.append(s); return s; });
    r.count = () => r.slots.filter((s) => s.firstChild).length;
    r.add = (cube) => { const s = r.slots.find((x) => !x.firstChild); if (!s) return null; s.append(cube || h('i', { class: 'cube sky' })); return s.firstChild; };
    for (let i = 0; i < filled; i++) r.add();
    r.fuse = () => { r.classList.add('fused'); X('snap'); };
    return r;
  };
  const rod = (color = 'leaf') => { const t = h('div', { class: 'rod', style: { '--cube': C + 'px' } }); for (let i = 0; i < 10; i++) t.append(h('i', { class: 'cube ' + color })); return t; };
  const looseCube = (left, top, color = 'mango') => h('i', { class: `cube ${color} loose`, style: { left: left + 'px', top: top + 'px' } });

  // Balloons lift Pip a little (the hundred).
  const balloons = (L) => {
    const box = h('div', { class: 'balloons', style: { left: '70px', bottom: '300px' } }, ['berry', 'sky', 'sun', 'leaf', 'grape'].map((c, i) => h('i', { class: c, style: { '--i': i } })));
    L.screen.append(box); L.pip.classList.add('lifted-pip'); X('whoosh');
    setTimeout(() => { L.pip.classList.remove('lifted-pip'); box.classList.add('away'); setTimeout(() => box.remove(), 900); }, 3200);
  };

  S.screens.m4 = (root, { node } = {}) => S.lessonShell(root, { world: 'm4', node, rounds: [2, 2, 1], run: async (L) => {
    const step = L.stage;
    const [plo, phi] = PRE[step] || PRE[0], [dlo, dhi] = DEC[step] || DEC[0];

    // ---------- Meet ----------
    {
      const box = L.stageBox();
      const r = rail({ left: 440, top: 260 });
      const loose = Array.from({ length: 10 }, (_, i) => looseCube(450 + (i % 5) * 86 + S.rand(-12, 12), 470 + Math.floor(i / 5) * 86, 'sky'));
      box.append(r, ...loose);
      await L.say('Watch me!', ['p:watch_me']);
      for (let i = 0; i < 10; i++) {
        if (!L.alive()) return;
        loose[i].remove(); const c = r.add(); S.restart(c, 'dropin'); X('tick'); await A.say([num(i + 1)]);
      }
      r.fuse(); S.restart(r, 'glowpulse');
      await L.say('Ten! Ten ones snap into one ten.', ['p:ten']);
      await L.say('Your turn!', ['p:your_turn']);
      if (!L.alive()) return;
    }

    // ---------- Round 1: finish the rod (count on to ten) ----------
    const finishRod = (k) => L.task(async (T) => {
      T.key = 'rod';
      const r = rail({ left: 440, top: 230, filled: k }); T.box.append(r);
      const loose = Array.from({ length: 10 - k + 2 }, (_, i) => looseCube(450 + i * 92, 460 + (i % 2) * 34));
      T.box.append(...loose);
      let finished = false;
      loose.forEach((c) => c.addEventListener('pointerdown', (e) => {
        e.preventDefault(); if (finished || !c.isConnected) return;
        A.stop(); c.remove(); const placed = r.add(h('i', { class: 'cube mango' })); S.restart(placed, 'dropin'); X('tick');
        const n = r.count();
        if (n === 10) {
          finished = true; r.fuse(); S.restart(r, 'glowpulse'); loose.forEach((x) => x.classList.add('spent'));
          (async () => { await L.say('Ten!', [num(10), 200, 'p:ten']); await T.correct(r, [], 'Ten!'); T.done(); })();
        } else A.say([num(n)], { remember: false });
      }));
      await L.prompt(`${k}. Snap ten together!`, [num(k), 300, 'p:make_rod']);
      T.idle({ text: 'Snap ten together!', items: ['p:make_rod'], target: () => loose.find((x) => x.isConnected) });
    });

    // ---------- Round 2: stack tens to a number, then trace it ----------
    const stackTens = (d) => L.task(async (T) => {
      const target = d * 10; T.key = 'd' + target;
      const sign = S.block(String(target), { kind: 'num' }); sign.classList.add('sign');
      Object.assign(sign.style, { position: 'absolute', left: '470px', top: '110px' });
      const stack = h('div', { class: 'stack', style: { left: '420px', bottom: '150px' } });
      const tray = h('div', { class: 'tray', style: { left: '850px', bottom: '150px' } });
      const rods = Array.from({ length: Math.min(10, d + 2) }, () => { const x = rod('leaf'); tray.append(x); return x; });
      T.box.append(sign, stack, tray);
      let finished = false, busy = false;
      rods.forEach((x) => x.addEventListener('pointerdown', (e) => {
        e.preventDefault(); if (finished || busy || x.parentElement !== tray) return;
        A.stop(); stack.append(x); S.restart(x, 'dropin'); X('thud');
        const c = stack.children.length;
        if (c === d) {
          finished = true; S.restart(stack, 'glowpulse');
          (async () => { await L.say(null, [num(c * 10)]); await T.correct(stack, [num(target)], `${target}!`); T.done(); })();
        } else if (c > d) {
          busy = true; T.tries++; X('boop'); L.pip.flash('oops', 1300);
          (async () => {
            await L.say(`That's ${c * 10}! We wanted ${target}.`, [num(c * 10), 200, 'p:we_wanted', num(target)]);
            if (!L.alive()) return; tray.prepend(x); S.restart(x, 'hopback'); X('pop'); busy = false;
          })();
        } else A.say([num(c * 10)], { remember: false });
      }));
      await L.prompt(`Make ${target}! Stack the tens with me!`, ['p:make', num(target), 300, 'p:stack']);
      T.idle({ text: `Make ${target}.`, items: ['p:make', num(target)], target: () => tray.firstElementChild });
    });
    const traceIt = (n) => L.task(async (T) => {
      T.key = 'write' + n;
      L.prompt(`${n}. Trace it with your finger.`, [num(n), 300, 'p:write_it']);
      T.idle({ text: 'Trace it with your finger.', items: ['p:write_it'], target: () => T.box.querySelector('.trace .start') });
      const r = await S.trace(T.box, { digits: n, left: 520, top: 130, height: 330, mode: S.traceMode() });
      if (!L.alive()) return;
      S.traceResult(r.clean); if (r.fails >= 3) T.helped = true;
      await T.correct(T.box.querySelector('.trace'), [num(n)], `${n}!`); T.done();
    });

    // ---------- Round 3: the hundred wall ----------
    const hundredWall = () => L.task(async (T) => {
      T.key = 'hundred';
      const pre = WALL_PRE[step] ?? 0;
      const wall = h('div', { class: 'wall', style: { left: '420px', top: '120px', '--cube': C + 'px' } });
      const rows = Array.from({ length: 10 }, () => { const r = h('div', { class: 'wrow' }); wall.append(r); return r; });
      const order = rows.slice().reverse(); // fills from the bottom up
      for (let i = 0; i < pre; i++) order[i].append(rod('leaf'));
      const tray = h('div', { class: 'tray', style: { left: '850px', bottom: '150px' } });
      const rods = Array.from({ length: 10 - pre }, () => { const x = rod('sky'); tray.append(x); return x; });
      T.box.append(wall, tray);
      let n = pre, finished = false;
      rods.forEach((x) => x.addEventListener('pointerdown', (e) => {
        e.preventDefault(); if (finished || x.parentElement !== tray) return;
        A.stop(); order[n].append(x); S.restart(x, 'dropin'); X('thud'); n++;
        if (n === 10) {
          finished = true; S.restart(wall, 'glowpulse'); balloons(L); S.confetti(L.screen); X('fanfare');
          (async () => { await L.say('One hundred!', ['p:hundred']); await T.correct(wall, [], 'One hundred!'); T.done(); })();
        } else A.say([num(n * 10)], { remember: false });
      }));
      await L.prompt(pre ? `${pre * 10}. Fill the wall!` : 'Fill the wall!', [...(pre ? [num(pre * 10), 300] : []), 'p:wall']);
      T.idle({ text: 'Fill the wall!', items: ['p:wall'], target: () => tray.firstElementChild });
    });

    await finishRod(S.rand(plo, phi));
    await finishRod(S.rand(plo, phi));
    const d = S.rand(dlo, dhi);
    await stackTens(d);
    await traceIt(d * 10);
    await hundredWall();
    L.finish({ world: 'm4', key: 'd' + d * 10, label: String(d * 10), kind: 'number', n: d * 10, say: [num(d * 10)] });
  } });
})(window.SPROUT);
