// The story engine (STORY-ARC.md §2). A chapter is: cover → scenes → The End → a storybook page.
// Each scene builds its set, Pip narrates (the caption at the top shows the words), then she does the scene's beat.
// Beats reuse the lessons' task types and the lesson shell's help ladder, so the story always reaches its end.
window.SPROUT = window.SPROUT || {};
(function (S) {
  const h = S.h, A = S.audio, P = S.progress, X = (n) => S.sfx.play(n);
  const num = (k) => 'n:' + k;
  S.CHAPTERS = S.CHAPTERS || {}; S.STORY_LINES = S.STORY_LINES || {};
  const CAST = { pip: '../assets/pip/pip-cheer.png', neelu: '../assets/cast/bird-idle.png', kachu: '../assets/cast/tortoise-idle.png' };
  const FIRST = { neelu: 'n', kachu: 'k' };
  const Cap = (w) => w[0].toUpperCase() + w.slice(1);

  // A character or object standing in a scene, sized by height.
  S.char = (name, height = 120) => {
    const el = h('div', { class: 'thing char', 'data-name': name, style: { height: height + 'px' } }, h('img', { src: CAST[name] || S.cut(name), alt: name, draggable: 'false' }));
    el.name = name; return el;
  };
  // Props drawn in code (STORY-ARC.md §5): soft gradients from the palette.
  S.prop = {
    tree: () => h('div', { class: 'tree' }, [h('i', { class: 'trunk' }), h('i', { class: 'crown' }), h('i', { class: 'crown c2' })]),
    jar: () => { const j = h('div', { class: 'jar' }, [h('div', { class: 'water' }), h('div', { class: 'stones' }), h('i', { class: 'glass' })]); j.water = j.querySelector('.water'); j.stones = j.querySelector('.stones'); return j; },
    pebble: () => h('div', { class: 'pebble' }),
    cloud: () => h('div', { class: 'cloud' }, [h('i'), h('i'), h('i'), h('b'), h('b')]),
    sun: () => h('div', { class: 'sunball' }),
    blanket: () => h('div', { class: 'blanket' }),
    river: () => h('div', { class: 'river' }, [h('i'), h('i'), h('i')]),
    plank: () => h('div', { class: 'plank' }),
    gate: () => h('div', { class: 'gate' }, [h('i'), h('i')]),
  };

  // Each beat starts clean: no tries, no help, and the last beat's glow put out (a scene keeps its set between beats).
  const fresh = (T) => { T.tries = 0; T.helped = false; T.box.querySelectorAll('.glow').forEach((e) => e.classList.remove('glow')); };
  const stopIdle = (T) => T.idle(null);

  // ---------- beats ----------
  function tapBeat(L, T, { el, times = 1, text, items, onTap }) {
    fresh(T);
    return new Promise((resolve) => {
      let n = 0, busy = false;
      el.classList.add('tappable');
      const go = async (e) => {
        e.preventDefault(); if (busy || n >= times) return; busy = true; A.stop(); S.tapPop(el); n++;
        if (onTap) await onTap(n);
        busy = false;
        if (n >= times) { el.removeEventListener('pointerdown', go); el.classList.remove('tappable'); stopIdle(T); resolve(); }
      };
      el.addEventListener('pointerdown', go);
      L.prompt(text, items); T.idle({ text, items, target: () => el });
    });
  }
  // opts: [{ name, el }] — whose name starts with the sound?
  function pickSound(L, T, { sound, opts }) {
    fresh(T);
    const first = (o) => FIRST[o.name] || o.name[0];
    const right = opts.find((o) => first(o) === sound);
    return new Promise((resolve) => {
      let done = false;
      opts.forEach((o) => {
        o.el.classList.add('tappable');
        o.el.addEventListener('pointerdown', async (e) => {
          e.preventDefault(); if (done) return; A.stop(); S.tapPop(o.el);
          if (o === right) {
            done = true; opts.forEach((x) => x.el.classList.remove('tappable')); stopIdle(T);
            await T.correct(o.el, ['w:' + o.name, 'p:starts_with', 's:' + sound], `${Cap(o.name)} starts with /${sound}/!`); resolve(o);
          } else {
            await T.wrong(o.el, { said: ['p:that_is', 'w:' + o.name, 250, 's:' + first(o), 'w:' + o.name], saidText: `That's ${Cap(o.name)}. /${first(o)}/ ${Cap(o.name)}.`, right: right.el,
              need: ['p:listen', 300, 's:' + sound, 400, 'p:we_need', 's:' + sound], needText: `We need /${sound}/.` });
          }
        });
      });
      L.prompt(`Call the friend who starts with /${sound}/.`, ['p:call_friend', 's:' + sound]);
      T.idle({ text: `/${sound}/`, items: ['s:' + sound], target: () => right.el });
    });
  }
  function howMany(L, T, { n, els, choices, at = [760, 190], text = 'How many? Tap the number.', items = ['p:how_many'] }) {
    fresh(T);
    const opts = choices || S.shuffle([n, ...S.shuffle([n - 2, n - 1, n + 1, n + 2].filter((k) => k > 0)).slice(0, 2)]);
    return new Promise((resolve) => {
      const row = h('div', { class: 'blocks small', style: { left: at[0] + 'px', top: at[1] + 'px', gap: '20px' } });
      let done = false; const blocks = {};
      opts.forEach((k) => {
        const b = S.block(String(k), { kind: 'num', onTap: async () => {
          if (done) return; A.stop();
          if (k === n) { done = true; stopIdle(T); await L.countUp(els, { gap: 40 }); await T.correct(b, [num(n)], `${n}!`); row.classList.add('away'); resolve(); }
          else await T.wrong(b, { said: ['p:that_says', num(k)], saidText: `That says ${k}.`, right: blocks[n],
            need: ['p:count_with_me', ...els.flatMap((m, i) => [() => S.restart(m, 'counted'), num(i + 1), 80])], needText: 'Count with me!' });
        } });
        blocks[k] = b; row.append(b);
      });
      T.box.append(row);
      L.prompt(text, items); T.idle({ text, items, target: () => blocks[n] });
    });
  }
  // Drag n things onto the target, counting aloud from `from` (count on from ten).
  function dropCount(L, T, { n, from = 0, els, target, onDrop, text, items }) {
    fresh(T);
    return new Promise((resolve) => {
      let c = 0, done = false;
      els.forEach((el) => S.drag(el, {
        targets: () => [target],
        onDrop: () => {
          if (done || el.classList.contains('nodrag')) return false;
          c++; el.classList.add('nodrag'); onDrop(el, c); X('tick');
          if (c === n) {
            done = true; els.forEach((x) => x.classList.add('nodrag')); stopIdle(T);
            (async () => { await A.say([num(from + c)]); await T.correct(target, [], null); resolve(); })();
          } else A.say([num(from + c)], { remember: false });
          return true;
        },
      }));
      L.prompt(text, items); T.idle({ text, items, target: () => els.find((x) => !x.classList.contains('nodrag')) });
    });
  }
  // One each: drag a thing onto every friend.
  function share(L, T, { friends, els, onGive }) {
    fresh(T);
    return new Promise((resolve) => {
      let given = 0, done = false;
      els.forEach((el) => S.drag(el, {
        targets: () => friends,
        onDrop: (f) => {
          if (done || el.classList.contains('nodrag')) return false;
          if (f.got) { T.wrong(el, { said: ['p:has_one'], saidText: 'That friend has one already!', right: friends.find((x) => !x.got), need: ['p:share'], needText: 'Give one to each friend.' }); return false; }
          f.got = el; el.classList.add('nodrag'); onGive(el, f); X('pop'); given++;
          if (given === friends.length) { done = true; stopIdle(T); (async () => { await A.say([num(given)]); await T.correct(null, [], null); resolve(); })(); }
          else A.say([num(given)], { remember: false });
          return true;
        },
      }));
      L.prompt('Give one to each friend.', ['p:share']); T.idle({ text: 'Give one to each friend.', items: ['p:share'], target: () => friends.find((x) => !x.got) });
    });
  }
  // Blend Bridge in small: tap the sounds, push the knob, hear the word.
  function blend(L, T, { word, at = [540, 220] }) {
    fresh(T);
    return new Promise((resolve) => {
      const row = h('div', { class: 'blocks small', style: { left: at[0] + 'px', top: at[1] + 'px', gap: '56px' } });
      word.split('').forEach((c) => row.append(S.block(c, { upper: L.upper, onTap: () => { A.stop(); A.say(['s:' + c], { remember: false }); } })));
      const bridge = h('div', { class: 'bridge', style: { left: at[0] - 30 + 'px', top: at[1] + 180 + 'px' } }, [h('div', { class: 'track' }), h('div', { class: 'knob', html: S.ICONS.arrow })]);
      T.box.append(row, bridge);
      const knob = bridge.querySelector('.knob'), max = 540 - 76 - 16; let drag = null, done = false;
      const setX = (x) => { knob.style.left = x + 'px'; row.style.gap = Math.max(6, 56 - ((x - 8) / max) * 50) + 'px'; };
      knob.addEventListener('pointerdown', (e) => { e.preventDefault(); if (done) return; A.stop(); drag = { x0: e.clientX, left: parseFloat(knob.style.left) || 8 }; bridge.classList.remove('nudge'); try { knob.setPointerCapture(e.pointerId); } catch (_) {} });
      knob.addEventListener('pointermove', (e) => { if (drag) setX(Math.max(8, Math.min(8 + max, drag.left + (e.clientX - drag.x0) / (S.scale || 1)))); });
      const up = async () => {
        if (!drag) return; drag = null; const x = parseFloat(knob.style.left) || 8;
        if ((x - 8) / max < 0.85) { setX(8); bridge.classList.add('nudge'); return; }
        done = true; setX(8 + max); bridge.classList.add('done'); stopIdle(T);
        row.querySelectorAll('.block').forEach((b) => b.classList.add('glow'));
        await L.say(`${word.split('').join('… ')}… ${word}!`, [...word.split('').flatMap((c) => ['s:' + c, 380]), 'w:' + word]);
        await T.correct(row, [], null); row.classList.add('away'); bridge.classList.add('away'); resolve();
      };
      knob.addEventListener('pointerup', up); knob.addEventListener('pointercancel', up);
      bridge.classList.add('nudge');
      L.prompt('Tap the sounds. Then push them together!', ['p:blend']); T.idle({ text: 'Push them together!', items: ['p:blend'], target: () => knob });
    });
  }
  // Build a word: tap its sounds in order into the slots.
  function build(L, T, { word, at = [700, 150] }) {
    fresh(T);
    return new Promise((resolve) => {
      const upper = L.upper, letters = word.split('');
      const slotRow = h('div', { class: 'blocks small', style: { left: at[0] + 'px', top: at[1] + 'px', gap: '14px' } });
      const slots = letters.map(() => { const s = S.slot(); slotRow.append(s); return s; });
      const choices = h('div', { class: 'blocks small', style: { left: at[0] - 20 + 'px', top: at[1] + 190 + 'px', gap: '24px' } });
      let i = 0, done = false;
      const next = () => [...choices.children].find((b) => b.dataset.label === letters[i] && !b.classList.contains('used'));
      S.shuffle(letters).forEach((c) => {
        const b = S.block(c, { upper, onTap: async () => {
          if (done || b.classList.contains('used')) return; A.stop();
          if (c === letters[i]) {
            b.classList.add('used'); const nb = S.block(c, { upper }); slots[i].replaceWith(nb); slots[i] = nb; S.restart(nb, 'dropin'); X('snap'); i++;
            if (i < letters.length) { A.say(['s:' + c], { remember: false }); return; }
            done = true; stopIdle(T); slotRow.style.gap = '4px';
            await L.say(`${word}!`, [...letters.flatMap((x) => ['s:' + x, 260]), 'w:' + word]);
            await T.correct(slotRow, [], null); slotRow.classList.add('away'); choices.classList.add('away'); resolve();
          } else await T.wrong(b, { said: ['p:that_says', 's:' + c], saidText: `That one says /${c}/.`, right: next(),
            need: ['p:listen', ...letters.flatMap((x) => ['s:' + x, 400]), 'p:we_need', 's:' + letters[i]], needText: `We need /${letters[i]}/.` });
        } });
        choices.append(b);
      });
      T.box.append(slotRow, choices);
      L.prompt(`Build the word ${word}.`, ['p:build_it', 'w:' + word]);
      T.idle({ text: word, items: ['w:' + word, 300, ...letters.flatMap((x) => ['s:' + x, 400])], target: next });
    });
  }
  // Tap the biggest or smallest. opts: [{ el, val, said?, saidText? }]; fact(o) → { items, text } said once she is right.
  function compare(L, T, { opts, want = 'max', text, items, fact }) {
    fresh(T);
    const best = opts.reduce((a, b) => (want === 'max' ? (b.val > a.val ? b : a) : (b.val < a.val ? b : a)));
    return new Promise((resolve) => {
      let done = false;
      opts.forEach((o) => {
        o.el.classList.add('tappable');
        o.el.addEventListener('pointerdown', async (e) => {
          e.preventDefault(); if (done) return; A.stop(); S.tapPop(o.el);
          if (o === best) { done = true; opts.forEach((x) => x.el.classList.remove('tappable')); stopIdle(T); const f = fact ? fact(o) : {}; await T.correct(o.el, f.items || [], f.text || null); resolve(o); }
          else await T.wrong(o.el, { said: o.said || [], saidText: o.saidText || '', right: best.el, need: items, needText: text });
        });
      });
      L.prompt(text, items); T.idle({ text, items, target: () => best.el });
    });
  }
  // Tap the two that make n.
  function makeN(L, T, { n, opts, text, items }) {
    fresh(T);
    const a = opts.find((o) => opts.some((p) => p !== o && p.val + o.val === n));
    return new Promise((resolve) => {
      let picked = null, done = false, busy = false;
      opts.forEach((o) => {
        o.el.classList.add('tappable');
        o.el.addEventListener('pointerdown', async (e) => {
          e.preventDefault(); if (done || busy) return; A.stop(); X('pop');
          if (picked === o) { o.el.classList.remove('picked'); picked = null; return; }
          if (!picked) { picked = o; o.el.classList.add('picked'); A.say([num(o.val)], { remember: false }); return; }
          const p = picked; picked = null; o.el.classList.add('picked');
          if (p.val + o.val === n) {
            done = true; stopIdle(T); opts.forEach((x) => x.el.classList.remove('tappable'));
            await T.correct(o.el, [num(p.val), 'p:and', num(o.val), 'p:makes', num(n)], `${p.val} and ${o.val} make ${n}!`); resolve([p, o]);
          } else {
            busy = true; await S.wait(300); p.el.classList.remove('picked'); o.el.classList.remove('picked');
            await T.wrong(o.el, { said: [num(p.val), 'p:and', num(o.val), 'p:makes', num(p.val + o.val)], saidText: `${p.val} and ${o.val} make ${p.val + o.val}.`, right: a && a.el, need: items, needText: text });
            busy = false;
          }
        });
      });
      L.prompt(text, items); T.idle({ text, items, target: () => a && a.el });
    });
  }
  // Read a sentence, then tap the place it names.
  function readWhere(L, T, { words, opts, answer, at = [250, 170] }) {
    fresh(T);
    const helpRead = P.world('e4').stage <= 1; // early readers hear it read first
    return new Promise((resolve) => {
      const row = S.sentenceRow(words, { left: at[0], top: at[1], upper: L.upper }); T.box.append(row);
      const right = opts.find((o) => o.key === answer); let done = false;
      opts.forEach((o) => {
        o.el.classList.add('tappable');
        o.el.addEventListener('pointerdown', async (e) => {
          e.preventDefault(); if (done) return; A.stop(); S.tapPop(o.el);
          if (o === right) { done = true; opts.forEach((x) => x.el.classList.remove('tappable')); stopIdle(T); await A.say(row.readItems()); await T.correct(o.el, [], null); row.classList.add('away'); resolve(o); }
          else await T.wrong(o.el, { said: ['p:that_is', 'w:' + o.key], saidText: `That's the ${o.key}.`, right: right.el, need: ['p:listen', 300, ...A.sentence(words)], needText: `Listen: "${words.join(' ')}".` });
        });
      });
      L.prompt('Read it. Then tap where it is!', ['p:tap_where', ...(helpRead ? [300, ...row.readItems()] : [])]);
      T.idle({ text: 'Tap where it is!', items: ['p:tap_where'], target: () => right.el });
    });
  }
  // Stack crates of ten, counting by tens.
  function stackTens(L, T, { target, trayAt = [420, 150], stackAt = [770, 150], onEach }) {
    fresh(T);
    return new Promise((resolve) => {
      const d = target / 10;
      const tray = h('div', { class: 'tray', style: { left: trayAt[0] + 'px', bottom: trayAt[1] + 'px' } });
      const stack = h('div', { class: 'stack', style: { left: stackAt[0] + 'px', bottom: stackAt[1] + 'px' } });
      Array.from({ length: d }, () => { const r = h('div', { class: 'rod crate', style: { '--cube': '28px' } }); for (let i = 0; i < 10; i++) r.append(h('i', { class: 'cube wood' })); tray.append(r); return r; })
        .forEach((r) => r.addEventListener('pointerdown', async (e) => {
          e.preventDefault(); if (done || r.parentElement !== tray) return; A.stop();
          stack.append(r); S.restart(r, 'dropin'); X('thud'); c++; if (onEach) onEach(c, stack);
          if (c === d) { done = true; stopIdle(T); await A.say([num(c * 10)]); await T.correct(stack, [], `${target}!`); resolve(stack); }
          else A.say([num(c * 10)], { remember: false });
        }));
      let c = 0, done = false;
      T.box.append(tray, stack);
      L.prompt(`Stack the tens with me, up to ${target}!`, ['p:stack', 300, num(target)]);
      T.idle({ text: 'Stack the tens!', items: ['p:stack'], target: () => tray.firstElementChild });
    });
  }

  // What a scene script gets: its box, narration, placing, and the beats.
  const kit = (L, T, narrate, caption) => {
    const k = {
      L, T, box: T.box, narrate, num,
      wait: (ms) => L.wait(ms),
      put: (el, x, y) => { el.style.left = x + 'px'; el.style.top = y + 'px'; T.box.append(el); return el; },
      char: S.char,
    };
    const B = { tap: tapBeat, pickSound, howMany, dropCount, share, blend, build, compare, makeN, readWhere, stackTens };
    // A beat whose prompt is a story line shows it in the caption; quiet = the narration just said it, so only remember it.
    for (const [name, fn] of Object.entries(B)) k[name] = (cfg) => {
      if (!L.alive()) return new Promise(() => {});
      const first = cfg.items && cfg.items[0];
      if (typeof first === 'string' && first.startsWith('p:') && S.STORY_LINES[first.slice(2)]) caption(first.slice(2));
      if (cfg.quiet) L.muteNextPrompt = true;
      // after the beat, helpers a hint sent over go back to their spots
      return fn(L, T, cfg).then((r) => { if (L.alive()) { L.neeluHome(); L.kachuHome(); } return r; });
    };
    return k;
  };

  // ---------- the chapter screen ----------
  S.screens.story = (root, { chapter = 'mango', node } = {}) => {
    const ch = S.CHAPTERS[chapter];
    return S.lessonShell(root, { world: 'story', node, rounds: ch.scenes.map(() => 1), roundLines: false, run: async (L) => {
      L.screen.classList.add('story', 'ch-' + chapter);
      const cap = h('div', { class: 'caption' }); L.screen.append(cap);
      let capItems = null;
      const caption = (key, extra = []) => {
        const text = S.STORY_LINES[key] || ''; L.captionText = text; if (cap.textContent !== text) { cap.textContent = text; S.restart(cap, 'show'); }
        capItems = ['p:' + key, ...extra.filter((x) => typeof x !== 'function')];
      };
      const narrate = (key, extra = []) => {
        if (!L.alive()) return Promise.resolve();
        caption(key, extra); return A.say(['p:' + key, ...extra]);
      };
      cap.addEventListener('pointerdown', (e) => { e.preventDefault(); if (capItems) { A.stop(); A.say(capItems, { remember: false }); } });
      // When a scene puts Neelu or Kachu on stage as a character, the helper of the same name steps off, so there is only one of each.
      const onStage = (n) => !!L.work.querySelector(`.task:not(.out) .char[data-name="${n}"]`);
      new MutationObserver(() => { L.neelu.classList.toggle('offstage', onStage('neelu')); L.kachu.classList.toggle('offstage', onStage('kachu')); })
        .observe(L.work, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
      const state = {};

      // Cover
      {
        const box = L.stageBox();
        const cover = h('div', { class: 'cover', style: { '--u': ch.color } }, [
          h('div', { class: 'ctitle' }, ch.title),
          h('div', { class: 'ccast' }, ch.cover.map((n) => h('img', { src: CAST[n] || S.cut(n), alt: '', draggable: 'false' }))),
        ]);
        box.append(cover); X('page');
        await L.say('Story time!', ['p:story_time']); if (!L.alive()) return;
        await narrate(chapter + '_title'); if (!(await L.wait(700))) return;
      }
      // Scenes
      for (const scene of ch.scenes) {
        if (!L.alive()) return;
        await L.task(async (T) => { X('page'); await scene(kit(L, T, narrate, caption), state); if (L.alive()) T.done(); });
      }
      if (!L.alive()) return;
      // The End: the one big celebration of the unit, then her storybook page
      cap.classList.remove('show'); L.captionText = null;
      const box = L.stageBox(true);
      box.append(h('div', { class: 'theend', style: { '--u': ch.color } }, 'The End'));
      X('fanfare'); S.confetti(L.screen); L.pip.hop(); L.neeluFlap(); S.restart(L.kachu, 'nodding');
      await L.say('The end!', ['p:the_end']);
      if (!(await L.wait(900))) return;
      if (node) P.nodeDone(node);
      S.go('sticker', { node, sticker: { world: 'story', key: 'story:' + chapter, kind: 'story', chapter, label: ch.title, color: ch.color, cover: ch.cover, say: ['p:' + chapter + '_title'] } });
    } });
  };
})(window.SPROUT);
