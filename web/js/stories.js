// The five chapters (STORY-ARC.md §3). Every line Pip narrates is in S.STORY_LINES; tools/build-audio.js voices them.
// A scene is async (k, state): build the set from `state` (so each page shows how far the story got), narrate, run its beat.
window.SPROUT = window.SPROUT || {};
(function (S) {
  const h = S.h, A = S.audio, X = (n) => S.sfx.play(n);
  S.CHAPTERS = S.CHAPTERS || {};
  S.STORY_LINES = Object.assign(S.STORY_LINES || {}, {
    // 1 · The Big Mango
    mango_title: 'The Big Mango',
    mango_1: 'Pip finds the biggest mango ever, high up in the tree.', mango_shake: 'Shake the tree!', mango_1b: 'It wobbles… but it is stuck!',
    mango_2: 'Who can help?', mango_2b: 'Neelu holds on. Pull!', mango_3: 'How many are pulling?', mango_3b: 'Still stuck!',
    mango_4: 'More friends! Call them.', mango_4b: 'Kachu holds on. Who else?',
    mango_5: 'One more. A tiny one!', mango_6: 'All together now. Tap three times!', mango_6b: 'Pull! The mango drops, and everyone tumbles!',
    mango_7: 'Five friends. Five slices of mango.', mango_7b: 'Yum!',
    // 2 · Neelu's Pebbles
    pebbles_title: "Neelu's Pebbles",
    pebbles_1: 'It is a hot, hot day. Neelu is thirsty.', pebbles_tap: 'Tap the jar!', pebbles_1b: 'The water is too low for her beak.',
    pebbles_2: 'Pip has an idea. Pebbles! Drop ten in the jar.', pebbles_2b: 'Ten! The water is going up.',
    pebbles_3: 'A little more! Count on from ten.', pebbles_3b: 'The water is at the top!',
    pebbles_4: 'How many pebbles are in the jar?', pebbles_5: 'Neelu drinks and drinks. Then she sings a word!', pebbles_5b: 'Sun! That is why it was so hot.',
    // 3 · Kachu's Picnic
    picnic_title: "Kachu's Picnic",
    picnic_1: 'Kachu has a picnic basket. Tap it!', picnic_1b: 'It is empty! Everyone will bring one thing.',
    picnic_2: 'Pip brings a pan.', picnic_3: 'Neelu brings mangoes. Which pile has more?',
    picnic_4: 'We need five mangoes. Which two baskets make five?', picnic_5: 'The cat brings a mat.', picnic_5b: 'Picnic time! How many friends?',
    // 4 · Where Is Pip's Hat?
    hat_title: "Where Is Pip's Hat?",
    hat_1: 'Pip has a new hat. Here comes the wind!', hat_tap: 'Tap the wind!', hat_1b: "Whoosh! The wind takes Pip's hat!",
    hat_2: 'Neelu sees where it went.', hat_again: 'Whoosh! The wind takes it again!',
    hat_4: 'Now the hat is up a tree! Stack the crates so Kachu can reach it.', hat_4b: 'Kachu reaches up… whoosh!',
    hat_5: 'Where is the hat now?', hat_5b: 'Found it! Pip puts on his hat.',
    // 5 · The Wobbly Bridge
    bridge_title: 'The Wobbly Bridge',
    bridge_1: 'The friends need to cross the river. The bridge has holes! Put ten planks on it.', bridge_1b: 'Ten planks. The bridge is fixed!',
    bridge_2: 'The gate shows a word.', bridge_2b: 'Map! The gate opens.',
    bridge_3: 'The smallest crosses first.', bridge_3b: 'Now the biggest!', bridge_4: 'Everyone is across! How many friends crossed?',
  });

  // where Pip's hand is (the shell's Pip stands bottom-left)
  const fadeOut = (els) => els.forEach((e) => { e.classList.add('away'); setTimeout(() => e.remove(), 400); });
  const moveTo = (el, x, y, cls = 'walk') => { el.classList.add(cls); el.style.left = x + 'px'; el.style.top = y + 'px'; };

  // ---------- 1 · The Big Mango ----------
  const ROPE_X = [300, 430, 560, 690]; // where friends stand along the rope, left to right
  const HEIGHT = { neelu: 96, kachu: 104, cat: 120, rat: 78, pig: 120, bat: 90 };
  const mangoSet = (k, st, { onTree = true } = {}) => {
    k.put(S.prop.tree(), 860, 150);
    const mango = S.mango(150); mango.classList.add('big'); k.put(mango, onTree ? 965 : 960, onTree ? 300 : 520);
    const rope = h('div', { class: 'rope' }); k.put(rope, 250, 560);
    const line = (st.line || []).map((n, i) => k.put(S.char(n, HEIGHT[n]), ROPE_X[i], 650 - HEIGHT[n]));
    return { mango, rope, line };
  };
  const joinRope = async (k, st, o) => {
    const i = st.line.length; st.line.push(o.name);
    moveTo(o.el, ROPE_X[i], 650 - HEIGHT[o.name]); o.el.style.height = HEIGHT[o.name] + 'px'; X('pop'); await k.wait(650);
  };
  const candidates = (k, names) => names.map((n, i) => ({ name: n, el: k.put(S.char(n, 110), 420 + i * 170, 190) }));
  S.CHAPTERS.mango = { title: 'The Big Mango', color: '#3FA45A', cover: ['mango', 'pip'], scenes: [
    async (k, st) => {
      st.line = []; const { mango } = mangoSet(k, st);
      const tree = k.box.querySelector('.tree');
      await k.narrate('mango_1');
      await k.tap({ el: tree, times: 3, text: 'Shake the tree!', items: ['p:mango_shake'], onTap: async () => { S.restart(tree, 'shake'); S.restart(mango, 'wobble'); X('whoosh'); await k.wait(450); } });
      await k.narrate('mango_1b');
    },
    async (k, st) => {
      mangoSet(k, st);
      await k.narrate('mango_2');
      const c = candidates(k, ['kachu', 'neelu', 'rat']);
      const o = await k.pickSound({ sound: 'n', opts: c });
      fadeOut(c.filter((x) => x !== o).map((x) => x.el)); await joinRope(k, st, o);
      await k.narrate('mango_2b'); X('tumble');
    },
    async (k, st) => {
      const { line } = mangoSet(k, st);
      await k.howMany({ n: 2, els: [k.L.pip, ...line], text: 'How many are pulling?', items: ['p:mango_3'], at: [400, 175] }); // in the open sky, clear of the tree
      line.forEach((el) => S.restart(el, 'pull')); X('tumble');
      await k.narrate('mango_3b');
    },
    async (k, st) => {
      mangoSet(k, st);
      await k.narrate('mango_4');
      let c = candidates(k, ['pig', 'kachu', 'rat']);
      let o = await k.pickSound({ sound: 'k', opts: c });
      fadeOut(c.filter((x) => x !== o).map((x) => x.el)); await joinRope(k, st, o);
      await k.narrate('mango_4b');
      c = candidates(k, ['bat', 'pig', 'cat']);
      o = await k.pickSound({ sound: 'c', opts: c });
      fadeOut(c.filter((x) => x !== o).map((x) => x.el)); await joinRope(k, st, o);
      const line = [...k.box.querySelectorAll('.char')].filter((el) => st.line.includes(el.name));
      await k.howMany({ n: 4, els: [k.L.pip, ...line], text: 'How many are pulling?', items: ['p:mango_3'], at: [400, 175] }); // in the open sky, clear of the tree
      line.forEach((el) => S.restart(el, 'pull')); X('tumble');
      await k.narrate('mango_3b');
    },
    async (k, st) => {
      mangoSet(k, st);
      await k.narrate('mango_5');
      const c = candidates(k, ['bat', 'rat', 'pig']);
      const o = await k.pickSound({ sound: 'r', opts: c });
      fadeOut(c.filter((x) => x !== o).map((x) => x.el)); await joinRope(k, st, o);
      const line = [...k.box.querySelectorAll('.char')].filter((el) => st.line.includes(el.name));
      await k.howMany({ n: 5, els: [k.L.pip, ...line], text: 'How many are pulling?', items: ['p:mango_3'], at: [400, 175] }); // in the open sky, clear of the tree
    },
    async (k, st) => {
      const { mango, rope, line } = mangoSet(k, st);
      await k.tap({ el: rope, times: 3, text: 'Tap three times!', items: ['p:mango_6'], onTap: async (n) => { line.forEach((el) => S.restart(el, 'pull')); X('tick'); await A.say([k.num(n)]); } });
      mango.classList.add('fall'); mango.style.top = '520px'; X('thud');
      line.forEach((el) => el.classList.add('tumble')); k.L.pip.flash('cheer', 2500); X('tumble');
      await k.narrate('mango_6b');
    },
    async (k, st) => {
      const { mango, rope, line } = mangoSet(k, st, { onTree: false }); rope.remove();
      await k.wait(500);
      // the big mango pops into five slices, lying in a row at the foot of the tree
      const r = S.rectIn(mango, k.L.screen); S.sparkle(k.L.screen, r.x + r.w / 2, r.y + r.h / 2); X('pop'); fadeOut([mango]);
      const slices = Array.from({ length: 5 }, (_, i) => { const m = S.mango(62); m.classList.add('slice'); S.restart(m, 'dropin'); return k.put(m, 860 + i * 68, 588); });
      await k.narrate('mango_7');
      const friends = [k.L.pip, ...line];
      await k.share({ friends, els: slices, onGive: (el, f) => {
        const r = S.rectIn(f, k.L.screen); el.style.left = r.x + r.w / 2 - 31 + 'px'; el.style.top = Math.min(700, r.y + r.h - 40) + 'px';
      } });
      await k.narrate('mango_7b');
    },
  ] };

  // ---------- 2 · Neelu's Pebbles ----------
  const JAR = { left: 560, top: 300 };
  const pebbleSpot = (p, c) => { const i = c - 1, row = Math.floor(i / 5), col = i % 5; p.style.left = 10 + col * 34 + (row % 2) * 14 + 'px'; p.style.top = 'auto'; p.style.bottom = 10 + row * 24 + 'px'; };
  const water = (j, c) => { j.water.style.height = Math.min(92, 28 + c * 5) + '%'; };
  const pebbleSet = (k, st, pile = 0, at = JAR) => {
    const jar = k.put(S.prop.jar(), at.left, at.top);
    for (let c = 1; c <= (st.pebbles || 0); c++) { const p = S.prop.pebble(); jar.stones.append(p); pebbleSpot(p, c); }
    water(jar, st.pebbles || 0);
    const pebbles = Array.from({ length: pile }, (_, i) => k.put(S.prop.pebble(), 900 + (i % 4) * 74 + (Math.floor(i / 4) % 2) * 30, 450 + Math.floor(i / 4) * 52));
    return { jar, pebbles };
  };
  const intoJar = (st, jar) => (p, c) => { p.remove(); jar.stones.append(p); st.pebbles = (st.pebbles || 0) + 1; pebbleSpot(p, st.pebbles); water(jar, st.pebbles); X('splash'); };
  S.CHAPTERS.pebbles = { title: "Neelu's Pebbles", color: '#3E8FD8', cover: ['neelu', 'pip'], scenes: [
    async (k, st) => {
      st.pebbles = 0; const { jar } = pebbleSet(k, st); k.put(S.prop.sun(), 1080, 150);
      await k.narrate('pebbles_1');
      await k.tap({ el: jar, text: 'Tap the jar!', items: ['p:pebbles_tap'], onTap: async () => { k.L.neeluTo(JAR.left + 60, JAR.top - 110); await k.wait(900); } });
      await k.narrate('pebbles_1b'); k.L.neeluHome();
    },
    async (k, st) => {
      const { jar, pebbles } = pebbleSet(k, st, 12);
      await k.narrate('pebbles_2');
      await k.dropCount({ n: 10, els: pebbles, target: jar, onDrop: intoJar(st, jar), text: 'Drop ten in the jar!', items: ['p:pebbles_2'], quiet: true });
      await k.narrate('pebbles_2b');
    },
    async (k, st) => {
      const { jar, pebbles } = pebbleSet(k, st, 5);
      await k.narrate('pebbles_3', [300, k.num(10)]);
      await k.dropCount({ n: 3, from: 10, els: pebbles, target: jar, onDrop: intoJar(st, jar), text: 'Ten… count on!', items: [k.num(10)] });
      await k.narrate('pebbles_3b');
    },
    async (k, st) => {
      const { jar } = pebbleSet(k, st);
      await k.howMany({ n: st.pebbles, els: [...jar.stones.children], choices: S.shuffle([st.pebbles - 1, st.pebbles, st.pebbles + 2]), text: 'How many pebbles are in the jar?', items: ['p:pebbles_4'], at: [830, 210] }); // beside the jar, not over it
    },
    async (k, st) => {
      // this page frames the jar on the right, to leave the middle for the word
      const at = { left: 1040, top: 300 }, { jar } = pebbleSet(k, st, 0, at);
      k.L.neeluTo(at.left + 60, at.top - 90); X('splash');
      await k.narrate('pebbles_5'); k.L.neeluFlap();
      await k.blend({ word: 'sun', at: [520, 330] });
      k.L.neeluHome(); const sun = k.put(S.prop.sun(), 640, 170); S.restart(sun, 'rise');
      await k.narrate('pebbles_5b');
      jar.classList.add('glow');
    },
  ] };

  // ---------- 3 · Kachu's Picnic ----------
  const picnicSet = (k, st) => {
    k.put(S.prop.blanket(), 330, 560);
    const basket = S.basket({ left: 400, top: 380, width: 220 }); k.box.append(basket);
    (st.inBasket || []).forEach((key) => {
      if (key === 'mango') { for (let i = 0; i < 5; i++) { const m = S.mango(54); basket.inside.append(m); S.basketSlot(m, i); } }
      else { const it = h('div', { class: 'thing inbasket' }, S.cutImg(key)); basket.inside.append(it); }
    });
    S.restart(k.L.kachu, 'nodding');
    return { basket };
  };
  const pile = (n, w = 58) => { const p = h('div', { class: 'mangopile' }); for (let i = 0; i < n; i++) { const m = S.mango(w); m.classList.add('still'); m.style.left = (i % 3) * (w * 0.8) + (Math.floor(i / 3) % 2) * (w * 0.4) + 'px'; m.style.top = 70 - Math.floor(i / 3) * (w * 0.6) + 'px'; p.append(m); } return p; };
  S.CHAPTERS.picnic = { title: "Kachu's Picnic", color: '#F5A524', cover: ['kachu', 'pip'], scenes: [
    async (k, st) => {
      st.inBasket = []; const { basket } = picnicSet(k, st);
      await k.tap({ el: basket, text: 'Kachu has a picnic basket. Tap it!', items: ['p:picnic_1'], onTap: async () => { S.restart(basket, 'wobble'); X('hmm'); await k.wait(400); } });
      await k.narrate('picnic_1b');
    },
    async (k, st) => {
      const { basket } = picnicSet(k, st);
      await k.narrate('picnic_2');
      await k.build({ word: 'pan', at: [680, 180] }); // below the caption and Neelu's perch
      const pan = h('div', { class: 'thing inbasket' }, S.cutImg('pan')); basket.inside.append(pan); S.restart(pan, 'dropin'); X('thud'); st.inBasket.push('pan');
      await k.wait(500);
    },
    async (k, st) => {
      picnicSet(k, st);
      const a = k.put(pile(3), 720, 380), b = k.put(pile(5), 960, 380);
      a.val = 3; b.val = 5;
      await k.compare({ opts: [{ el: a, val: 3, said: ['n:3', 'p:fewer_than', 'n:5'], saidText: 'Three is fewer than five.' }, { el: b, val: 5 }], want: 'max',
        text: 'Neelu brings mangoes. Which pile has more?', items: ['p:picnic_3'], fact: () => ({ items: ['n:5', 'p:more_than', 'n:3'], text: 'Five is more than three!' }) });
    },
    async (k, st) => {
      const { basket } = picnicSet(k, st);
      const vals = S.shuffle([1, 4, 3, 6]);
      const opts = vals.map((v, i) => { const card = h('div', { class: 'minibasket' }, pile(v, 34)); k.put(card, 680 + i * 140, 400); return { el: card, val: v }; });
      const pair = await k.makeN({ n: 5, opts, text: 'We need five mangoes. Which two baskets make five?', items: ['p:picnic_4'] });
      fadeOut(pair.map((p) => p.el));
      for (let i = 0; i < 5; i++) { const m = S.mango(54); m.classList.add('dropin'); basket.inside.append(m); S.basketSlot(m, i); }
      st.inBasket.push('mango'); X('thud'); await k.wait(600);
    },
    async (k, st) => {
      picnicSet(k, st);
      await k.narrate('picnic_5');
      const cat = k.put(S.char('cat', 120), 1110, 480);
      await k.build({ word: 'mat', at: [680, 180] });
      const mat = k.put(h('div', { class: 'thing wide' }, S.cutImg('mat')), 700, 520); S.restart(mat, 'dropin'); X('thud');
      moveTo(cat, 760, 430);
      await k.wait(600);
      await k.howMany({ n: 4, els: [k.L.pip, k.L.neelu, k.L.kachu, cat], text: 'Picnic time! How many friends?', items: ['p:picnic_5b'], at: [760, 170] });
    },
  ] };

  // ---------- 4 · Where Is Pip's Hat? ----------
  const PIP_HAT = { left: 64, top: 430 };
  const hatOnPip = (k) => { const hat = h('div', { class: 'thing pinhat' }, S.cutImg('hat')); k.L.screen.append(hat); Object.assign(hat.style, { left: PIP_HAT.left + 'px', top: PIP_HAT.top + 'px' }); return hat; };
  const blowAway = async (k, hat) => { hat.classList.add('blown'); X('whoosh'); await k.wait(900); hat.remove(); };
  const places = (k, keys, y = 400) => keys.map((key, i) => ({ key, el: k.put(h('div', { class: 'thing place' }, S.cutImg(key)), 420 + i * 270, y) }));
  const hatAt = (k, el, prep) => { const r = S.rectIn(el, k.box); const hat = h('div', { class: 'thing smallhat' }, S.cutImg('hat')); k.put(hat, r.x + r.w / 2 - 50, prep === 'on' ? r.y - 52 : r.y + r.h * 0.2); S.restart(hat, 'dropin'); return hat; };
  S.CHAPTERS.hat = { title: "Where Is Pip's Hat?", color: '#8A5CD1', cover: ['hat', 'pip'], scenes: [
    async (k) => {
      const hat = hatOnPip(k); const cloud = k.put(S.prop.cloud(), 900, 170);
      await k.narrate('hat_1');
      await k.tap({ el: cloud, text: 'Tap the wind!', items: ['p:hat_tap'], onTap: async () => { S.restart(cloud, 'puff'); await blowAway(k, hat); } });
      await k.narrate('hat_1b');
    },
    async (k) => {
      k.put(S.prop.cloud(), 1060, 230); // right of the sentence, above the places
      await k.narrate('hat_2');
      const opts = places(k, S.shuffle(['van', 'bus', 'bag']));
      const o = await k.readWhere({ words: ['the', 'hat', 'is', 'in', 'the', 'van'], opts, answer: 'van' });
      const hat = hatAt(k, o.el, 'in'); await k.wait(600);
      await k.narrate('hat_again'); await blowAway(k, hat);
    },
    async (k) => {
      k.put(S.prop.cloud(), 1060, 230); // right of the sentence, above the places
      const opts = places(k, S.shuffle(['bus', 'van', 'mat']));
      const o = await k.readWhere({ words: ['the', 'hat', 'is', 'on', 'the', 'bus'], opts, answer: 'bus' });
      const hat = hatAt(k, o.el, 'on'); await k.wait(600);
      await k.narrate('hat_again'); await blowAway(k, hat);
    },
    async (k) => {
      k.put(S.prop.tree(), 900, 120);
      const hat = k.put(h('div', { class: 'thing smallhat' }, S.cutImg('hat')), 1010, 230);
      await k.narrate('hat_4');
      await k.stackTens({ target: 50, trayAt: [380, 150], stackAt: [760, 150] });
      // Kachu climbs to the top of the crates, right under the hat
      const top = S.rectIn(k.box.querySelector('.stack'), k.L.screen);
      moveTo(k.L.kachu, Math.round(top.x + top.w / 2 - 75), Math.round(top.y - 226)); await k.wait(1300);
      await k.narrate('hat_4b'); await blowAway(k, hat);
      moveTo(k.L.kachu, 1112, 626);
    },
    async (k) => {
      await k.narrate('hat_5');
      const opts = S.shuffle(['cat', 'rat', 'pig']).map((key, i) => ({ key, el: k.put(S.char(key, 130), 450 + i * 250, 440) }));
      const cat = opts.find((o) => o.key === 'cat');
      const hat = h('div', { class: 'thing smallhat' }, S.cutImg('hat')); cat.el.append(hat); hat.classList.add('onhead');
      await k.readWhere({ words: ['the', 'hat', 'is', 'on', 'the', 'cat'], opts, answer: 'cat' });
      hat.remove(); const back = hatOnPip(k); S.restart(back, 'dropin'); k.L.pip.hop(); X('sparkle');
      await k.narrate('hat_5b');
    },
  ] };

  // ---------- 5 · The Wobbly Bridge ----------
  const bridgeSet = (k, st) => {
    k.put(S.prop.river(), 410, 520); // the bridge (430–1030) spans it from bank to bank
    const br = h('div', { class: 'woodbridge' }); k.put(br, 430, 488);
    br.holes = Array.from({ length: 10 }, (_, i) => { const hole = h('div', { class: 'hole' }); br.append(hole); if (i < (st.planks || 0)) hole.append(S.prop.plank()); return hole; });
    return { br };
  };
  const SIZE = { rat: 70, cat: 115, pig: 150 };
  // where each friend stands on the far bank: overlapping, smallest in front, all on screen
  const FAR = { rat: { x: 990, z: 3 }, cat: { x: 1040, z: 2 }, pig: { x: 1100, z: 1 } };
  const onFarBank = (el, name) => { el.style.zIndex = FAR[name].z; moveTo(el, FAR[name].x, 560 - SIZE[name]); };
  S.CHAPTERS.bridge = { title: 'The Wobbly Bridge', color: '#E8534A', cover: ['pig', 'cat', 'rat'], scenes: [
    async (k, st) => {
      st.planks = 0; const { br } = bridgeSet(k, st);
      const planks = Array.from({ length: 11 }, (_, i) => k.put(S.prop.plank(), 440 + (i % 6) * 96, 210 + Math.floor(i / 6) * 60));
      await k.narrate('bridge_1');
      await k.dropCount({ n: 10, els: planks, target: br, text: 'Put ten planks on the bridge!', items: ['p:bridge_1'], quiet: true, onDrop: (p) => {
        p.remove(); p.style.left = p.style.top = ''; br.holes[st.planks].append(p); st.planks++; X('thud');
      } });
      S.restart(br, 'glowpulse'); await k.narrate('bridge_1b');
    },
    async (k, st) => {
      bridgeSet(k, st);
      const gate = k.put(S.prop.gate(), 1060, 330);
      await k.narrate('bridge_2');
      await k.blend({ word: 'map', at: [500, 160] }); // below the caption
      gate.classList.add('open'); X('whoosh');
      await k.narrate('bridge_2b');
    },
    async (k, st) => {
      bridgeSet(k, st);
      await k.narrate('bridge_3');
      const xs = S.shuffle([340, 470, 600]);
      const kids = ['rat', 'cat', 'pig'].map((n, i) => ({ name: n, val: SIZE[n], el: k.put(S.char(n, SIZE[n]), xs[i], 520 - SIZE[n]) }));
      kids.forEach((o) => { o.said = ['p:that_is', 'w:' + o.name]; o.saidText = `That's the ${o.name}.`; });
      const cross = (o) => { onFarBank(o.el, o.name); X('pop'); };
      let o = await k.compare({ opts: kids, want: 'min', text: 'Who is the smallest?', items: ['p:smallest'], fact: (x) => ({ items: ['w:' + x.name], text: `The ${x.name}!` }) });
      cross(o); await k.wait(700);
      await k.narrate('bridge_3b');
      const rest = kids.filter((x) => x !== o);
      o = await k.compare({ opts: rest, want: 'max', text: 'Who is the biggest?', items: ['p:biggest'], fact: (x) => ({ items: ['w:' + x.name], text: `The ${x.name}!` }) });
      cross(o); await k.wait(500);
      cross(rest.find((x) => x !== o)); await k.wait(700);
      st.crossed = true;
    },
    async (k, st) => {
      bridgeSet(k, st);
      const friends = ['rat', 'cat', 'pig'].map((n) => { const el = k.put(S.char(n, SIZE[n]), FAR[n].x, 560 - SIZE[n]); el.style.zIndex = FAR[n].z; return el; });
      k.L.neeluTo(1060, 300);
      await k.howMany({ n: 5, els: [...friends, k.L.kachu, k.L.neelu], text: 'Everyone is across! How many friends crossed?', items: ['p:bridge_4'], at: [470, 170] });
    },
  ] };
})(window.SPROUT);
