// Sticker, My Book (stickers + storybook) and Grown-ups. Moved out of lesson.js and widened to every world.
window.SPROUT = window.SPROUT || {};
(function (S) {
  const h = S.h, A = S.audio, P = S.progress;
  const CAST = { pip: '../assets/pip/pip-cheer.png', neelu: '../assets/cast/bird-idle.png', kachu: '../assets/cast/tortoise-idle.png' };

  // A sticker's picture, the same on the sticker screen (big) and in the book (small).
  S.stickerFace = (st, big = false) => {
    const upper = P.state.settings.upper, up = (x) => (upper ? String(x).toUpperCase() : String(x));
    const face = h('div', { class: `face k-${st.kind}` });
    if (st.kind === 'sound') face.append(h('img', { src: st.img, alt: '', draggable: 'false' }), h('div', { class: 'cornerletter' }, up(st.letter)));
    else if (st.kind === 'number') face.append(S.numBadge(st.n));
    else if (st.kind === 'word') face.append(h('img', { class: st.tile ? 'tile' : '', src: st.img, alt: '', draggable: 'false' }));
    else if (st.kind === 'bond') {
      const t = h('div', { class: 'bondtower' }); for (let i = 0; i < st.a; i++) t.append(h('i', { class: 'cube sky' })); for (let i = 0; i < st.b; i++) t.append(h('i', { class: 'cube mango' }));
      face.append(t, S.numBadge(st.n, 'small'));
    } else if (st.kind === 'sentence' && st.scene) face.append(S.miniScene(st.scene, big ? 340 : 150));
    else if (st.kind === 'story') {
      face.style.setProperty('--u', st.color || '#3FA45A');
      face.append(h('div', { class: 'pagecast' }, (st.cover || []).map((n) => h('img', { src: CAST[n] || S.cut(n), alt: '', draggable: 'false' }))), h('div', { class: 'pagetitle' }, st.label));
    }
    return face;
  };
  const labelOf = (st) => {
    if (st.kind === 'word') return h('div', { class: 'word' }, st.word.split('').map((c) => (S.isVowel(c) ? h('b', {}, c) : c)));
    if (st.kind === 'sentence') return h('div', { class: 'word sentence' }, st.label);
    if (st.kind === 'bond') return h('div', { class: 'word' }, `${st.a} + ${st.b} = ${st.n}`);
    return null;
  };

  // ---------- Sticker ----------
  S.screens.sticker = function (root, { sticker, item, node }) {
    if (item) sticker = { world: 'e2', key: 'w:' + item.w, kind: 'word', word: item.w, img: S.objImg(item.img), tile: true, say: ['w:' + item.w] };
    P.addStickerItem(sticker); // saved now, so leaving early never loses it
    const story = sticker.kind === 'story';
    const screen = h('div', { class: 'screen sticker' + (story ? ' storypage' : '') });
    const big = h('div', { class: `big k-${sticker.kind}` }, S.stickerFace(sticker, true));
    screen.append(big);
    const label = labelOf(sticker); if (label) screen.append(label);
    const pip = S.pip({ pose: 'cheer', height: 300, left: 60, bottom: 40 });
    const bubble = S.bubble({ left: '90px', bottom: '360px', maxWidth: '300px' }); // wraps before the sticker card
    screen.append(pip, bubble, S.friend('bird', { height: 120, left: 1000, top: 560 }));
    let left = false;
    screen.append(h('button', { class: 'slab mango', style: { left: '560px', top: '650px' }, onclick: () => { if (left) return; left = true; A.stop(); S.go('home', { justDone: node }); } }, story ? 'Keep it!' : 'Stick it!'));
    big.addEventListener('pointerdown', (e) => { e.preventDefault(); A.stop(); S.tapPop(big); pip.flash('cheer'); A.say(sticker.say || []); });
    root.append(screen); S.confetti(screen); pip.hop();
    if (story) { bubble.say('A new page for your storybook!'); A.say(['p:page_added', 300, ...(sticker.say || [])]); }
    else { bubble.say('Sticker time!'); A.say(['p:sticker_time', 300, ...(sticker.say || []), 400, 'p:tap_sticker']); }
  };

  // ---------- My Book ----------
  S.screens.book = function (root) {
    const screen = h('div', { class: 'screen book' });
    screen.append(h('div', { class: 'title-sign' }, 'My book'));
    screen.append(S.rbtn('home', { onclick: () => { A.stop(); S.go('home'); }, style: { right: '40px', top: '32px' } }));
    const list = P.state.stickerList.slice();
    // Blend Bridge words collected before the sticker list existed
    Object.keys(P.state.stickers).forEach((w) => {
      const x = S.WORDS.find((y) => y.w === w);
      if (x && x.img && !list.some((s) => s.key === 'w:' + w)) list.unshift({ world: 'e2', key: 'w:' + w, kind: 'word', word: w, img: S.objImg(x.img), tile: true, say: ['w:' + w] });
    });
    const newestFirst = (arr) => { const seen = new Set(); return arr.slice().reverse().filter((s) => (seen.has(s.key) ? false : (seen.add(s.key), true))); };
    const pages = newestFirst(list.filter((s) => s.kind === 'story')), stickers = newestFirst(list.filter((s) => s.kind !== 'story'));
    const cell = (s, page) => {
      const c = h('div', { class: 'cell' + (page ? ' page' : '') }, S.stickerFace(s));
      c.addEventListener('click', () => { A.stop(); S.tapPop(c); A.say(s.say || []); });
      if (page) c.append(h('button', { class: 'readagain', html: S.ICONS.play, onclick: (e) => { e.stopPropagation(); A.stop(); S.go('story', { chapter: s.chapter }); } }));
      return c;
    };
    const scroll = h('div', { class: 'bookscroll' });
    if (pages.length) { scroll.append(h('h2', {}, 'My storybook')); const row = h('div', { class: 'pages' }); pages.forEach((s) => row.append(cell(s, true))); scroll.append(row); }
    scroll.append(h('h2', {}, 'My stickers'));
    const grid = h('div', { class: 'grid' });
    stickers.forEach((s) => grid.append(cell(s)));
    for (let i = 0; i < Math.max(4, 10 - stickers.length); i++) grid.append(h('div', { class: 'cell empty' }));
    scroll.append(grid);
    screen.append(scroll); root.append(screen);
    S.dragScroll(scroll, 'y');
    A.say(['p:my_book']);
  };

  // Mouse drag scrolls a container (touch scrolls natively). After a drag, the click that follows is ignored.
  S.dragScroll = (el, axis = 'x') => {
    let st = null;
    el.addEventListener('pointerdown', (e) => { el.dragged = false; if (e.pointerType !== 'mouse') return; st = { x: e.clientX, y: e.clientY, l: el.scrollLeft, t: el.scrollTop }; });
    window.addEventListener('pointermove', (e) => {
      if (!st) return; const s = S.scale || 1, dx = (e.clientX - st.x) / s, dy = (e.clientY - st.y) / s;
      if (Math.abs(axis === 'x' ? dx : dy) > 8) el.dragged = true;
      if (axis === 'x') el.scrollLeft = st.l - dx; else el.scrollTop = st.t - dy;
    });
    window.addEventListener('pointerup', () => { st = null; });
    el.addEventListener('click', (e) => { if (el.dragged) { e.stopPropagation(); e.preventDefault(); el.dragged = false; } }, true);
  };

  // ---------- Grown-ups ----------
  S.screens.grown = function (root) {
    const screen = h('div', { class: 'screen grown' }); const st = P.state;
    screen.append(h('div', { class: 'title-sign' }, 'Grown-ups'));
    screen.append(S.rbtn('home', { onclick: () => S.go('home'), style: { right: '40px', top: '32px' } }));
    const seg = (opts, cur, set) => { const s = h('div', { class: 'seg' }); opts.forEach(([v, label]) => s.append(h('button', { class: v === cur ? 'on' : '', onclick: () => { set(v); S.go('grown'); } }, label))); return s; };
    const onOff = (key) => seg([[false, 'Off'], [true, 'On']], !!st.settings[key], (v) => P.set(key, v));
    const lessons = Object.values(st.worlds).reduce((n, w) => n + (w.done || 0), 0);
    const nodes = S.pathNodes(), doneNodes = nodes.filter((n) => P.isNodeDone(n.id)).length;
    const steps = h('div', { class: 'steps' }, S.WORLDS.map((w) => { const ws = P.world(w.id); return h('div', {}, [h('b', {}, w.name), ` · step ${ws.stage + 1} of 5 · played ${ws.done}`]); }));
    const panel = h('div', { class: 'panel' }, [
      h('h2', {}, 'How it is going'),
      h('div', { class: 'wide' }, `${st.day.lessons} lesson${st.day.lessons === 1 ? '' : 's'} today, ${lessons} in total. ${doneNodes} of ${nodes.length} places on the path. ${st.stickerList.length} stickers and pages.`),
      steps,
      h('h2', {}, 'Settings'),
      h('div', { class: 'row' }, ['Open every level', onOff('openAll')]),
      h('div', { class: 'row' }, ['Let Pip listen (microphone)', onOff('mic')]),
      h('div', { class: 'row' }, ['Calm mode (softer sounds, no confetti)', onOff('calm')]),
      h('div', { class: 'row' }, ['Letters', seg([[false, 'abc'], [true, 'ABC']], st.settings.upper, (v) => P.set('upper', v))]),
      h('div', { class: 'row' }, ['Pip gets sleepy after', seg([[2, '2'], [3, '3'], [4, '4'], [0, 'never']], st.settings.sleepAfter, (v) => P.set('sleepAfter', v))]),
      h('div', { class: 'row' }, ['Reset today', h('button', { class: 'slab small', onclick: () => { P.resetToday(); S.go('grown'); } }, 'Reset')]),
      h('div', { class: 'row danger' }, ['Start over (double tap)', h('button', { class: 'slab small berry', ondblclick: () => { P.wipe(); S.go('grown'); } }, 'Wipe')]),
      h('div', { class: 'wide note' }, 'The microphone only measures loudness while the button is held. Nothing is recorded or kept. It needs a secure (https or localhost) page.'),
    ]);
    screen.append(panel); root.append(screen);
  };
})(window.SPROUT);
