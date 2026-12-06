// E2 Blend Bridge: for each of 3 words → Meet (tap sounds, push them together) → Missing sound → Read it. Then a sticker.
window.SPROUT = window.SPROUT || {};
(function (S) {
  const h = S.h, A = S.audio, P = S.progress;
  const CX = 770; // visual centre of the work area (Pip sits left)
  const tapPop = (el) => { el.classList.remove('tapped'); void el.offsetWidth; el.classList.add('tapped'); }; // restart the squash-pop

  S.screens.lesson = function (root, { world = 'e2', node } = {}) {
    const screen = h('div', { class: 'screen lesson' });
    screen.append(h('div', { class: 'hills' }));
    screen.append(S.rbtn('back', { onclick: () => { A.stop(); S.go('home'); }, style: { left: '40px', top: '32px' } }));
    const dots = h('div', { class: 'progress' }, [0, 1, 2].map(() => h('i')));
    screen.append(dots);
    const pip = S.pip({ height: 290, left: 40, bottom: 40 });
    const bubble = S.bubble({ left: '70px', bottom: '350px', maxWidth: '360px' });
    screen.append(pip, bubble);
    const work = h('div', { class: 'work' }); screen.append(work);
    root.append(screen);

    const upper = P.state.settings.upper;
    const stage = P.world(world).stage;
    const pool = S.wordsWithArt('a');
    const words = S.shuffle(pool).sort((a, b) => (P.stickerCount(a.w) - P.missCount(a.w)) - (P.stickerCount(b.w) - P.missCount(b.w))).slice(0, 3);
    let idx = 0, firstTry = 0;
    // This lesson is alive until the router shows another screen; every async step checks it, so Back stops the lesson.
    const myScreen = S.screenId, alive = () => S.screenId === myScreen;

    const say = (text, items) => { if (!alive()) return Promise.resolve(); bubble.say(text); return A.say(items); };
    const sounds = (w, gap = 260) => w.split('').flatMap((c) => ['s:' + c, gap]);
    const setDots = () => dots.querySelectorAll('i').forEach((d, i) => { d.className = i < idx ? 'done' : i === idx ? 'now' : ''; });
    const clear = () => { work.innerHTML = ''; };

    // ---------- Meet ----------
    async function meet(item) {
      clear(); setDots(); pip.setPose('idle');
      const card = h('div', { class: 'card', style: { left: CX - 150 + 'px', top: '90px' } }, h('div', { class: 'q' }, '?'));
      const row = h('div', { class: 'blocks', style: { left: CX - 290 + 'px', top: '385px', gap: '60px' } });
      const heard = new Set(); let pushed = false, asked = false;
      const blocks = item.w.split('').map((c, i) => S.block(c, { upper, onTap: (c, el) => {
        A.stop(); el.classList.add('lit'); setTimeout(() => el.classList.remove('lit'), 1200); heard.add(i);
        // once she has heard every block, Pip asks for the push (until he has asked once)
        A.say(heard.size === blocks.length && !asked ? ['s:' + c, 700, askPush] : ['s:' + c]);
      } }));
      blocks.forEach((b) => row.append(b));
      const bridge = h('div', { class: 'bridge', style: { left: CX - 270 + 'px', top: '600px' } }, [h('div', { class: 'track' }), h('div', { class: 'knob', html: '<svg viewBox="0 0 24 24"><path d="M5 12h14"/><path d="M13 6l6 6-6 6"/></svg>' })]);
      work.append(card, row, bridge);
      // drag the knob across to push the blocks together (wired before Pip talks so it works at once)
      const knob = bridge.querySelector('.knob'); let drag = null; const max = 540 - 76 - 16;
      // Pip asks for the push: a ghost knob slides along the track and Pip points. Used after the blocks, on a tap on the knob, and when she goes idle.
      function askPush() {
        if (pushed || !alive()) return;
        asked = true; bridge.classList.add('nudge'); pip.flash('point', 2600);
        say('Now push them together!', ['p:blend']);
      }
      // Idle 7 s and 15 s after her last touch: the knob glows and Pip asks again.
      let idle = [];
      const armIdle = () => {
        idle.forEach(clearTimeout); idle = [];
        if (pushed || drag) return;
        idle = [7000, 15000].map((ms) => setTimeout(() => { knob.classList.add('glow'); askPush(); }, ms));
      };
      screen.addEventListener('pointerdown', armIdle);
      const onMove = (e) => { if (!drag) return; const scale = S.scale || 1; const nx = Math.max(8, Math.min(8 + max, drag.left + (e.clientX - drag.x0) / scale)); knob.style.left = nx + 'px'; row.style.gap = Math.max(8, 60 - (nx - 8) / max * 52) + 'px'; };
      knob.addEventListener('pointerdown', (e) => { e.preventDefault(); drag = { x0: e.clientX, left: parseFloat(knob.style.left) || 8 }; A.stop(); bridge.classList.remove('nudge'); knob.classList.remove('glow');
        window.addEventListener('pointermove', onMove); window.addEventListener('pointerup', release); window.addEventListener('pointercancel', release); });
      async function release() {
        window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', release); window.removeEventListener('pointercancel', release);
        if (!drag) return; const nx = parseFloat(knob.style.left) || 8; drag = null;
        if ((nx - 8) / max < 0.85) {
          knob.style.left = '8px'; row.style.gap = '60px'; bridge.classList.add('nudge');
          if (nx - 8 < 24) askPush(); else armIdle(); // a tap on the knob, not a push: tell her what to do
          return;
        }
        pushed = true; idle.forEach(clearTimeout); screen.removeEventListener('pointerdown', armIdle);
        knob.style.left = 8 + max + 'px'; row.style.gap = '8px'; bridge.classList.add('done'); knob.style.pointerEvents = 'none';
        blocks.forEach((b) => b.classList.add('glow'));
        await say(`${item.w.split('').join('… ')}… ${item.w}!`, [...sounds(item.w, 420), 300, 'w:' + item.w]);
        if (!alive()) return;
        card.innerHTML = ''; card.append(h('img', { src: S.objImg(item.img), alt: item.w })); card.classList.add('pop');
        pip.hop();
        await say(`That says “${item.w}”. Your turn, say it!`, ['p:that_says', 'w:' + item.w, 500, 'p:sayit']);
        await S.wait(2200); if (alive()) missing(item);
      }
      await say('A new word! Tap the blocks, then push them together.', ['p:new_word', 400, () => bridge.classList.add('nudge'), 'p:blend']);
      armIdle();
    }

    // ---------- Missing sound ----------
    async function missing(item) {
      clear(); pip.setPose('point'); const letters = item.w.split('');
      const pos = stage <= 1 ? 0 : [0, 1, 1, 2, 2][Math.floor(Math.random() * 5)];
      const need = letters[pos];
      const card = h('div', { class: 'card', style: { left: CX - 150 + 'px', top: '90px' } }, h('img', { src: S.objImg(item.img), alt: item.w }));
      const row = h('div', { class: 'blocks', style: { left: CX - 243 + 'px', top: '385px', gap: '18px' } });
      const slot = S.slot();
      letters.forEach((c, i) => row.append(i === pos ? slot : S.block(c, { upper, onTap: (c) => { A.stop(); A.say(['s:' + c]); } })));
      // choices: the right one + 2 (easy: not confusable, not in the word)
      const others = S.shuffle(S.CONSONANTS.concat(S.isVowel(need) ? ['a', 'i', 'o', 'u', 'e'] : []))
        .filter((c) => !S.sameSound(c, need) && !letters.some((x) => S.sameSound(x, c)) && (stage >= 2 || !S.confusable(c, need)) && (S.isVowel(c) === S.isVowel(need))).slice(0, 2);
      const choices = h('div', { class: 'choices', style: { left: CX - 243 + 'px', top: '590px', gap: '18px' } });
      let tries = 0, done = false;
      const chosen = S.shuffle([need, ...others]);
      chosen.forEach((c) => choices.append(S.block(c, { upper, onTap: async (c, el) => {
        if (done) return; A.stop();
        if (c === need) {
          done = true; if (tries === 0) firstTry++;
          el.classList.add('used'); slot.replaceWith(S.block(need, { upper })); row.querySelectorAll('.block').forEach((b) => b.classList.add('glow'));
          pip.hop(); await say('Yes!', [A.praise(), 300, ...sounds(item.w, 300), 200, 'w:' + item.w]);
          await S.wait(900); if (alive()) read(item); return;
        }
        tries++; P.addMiss(item.w); el.classList.add('hint');
        setTimeout(() => el.classList.remove('hint'), 1100);
        if (tries === 1) await say('Not that one. Try again.', ['s:' + c, 250, 'p:not_that', 200, 'p:try_again']);
        else if (tries === 2) await say(`We need “${need}”.`, ['p:listen', 200, ...sounds(item.w, 500), 300, 'p:we_need', 's:' + need]);
        else { const right = [...choices.querySelectorAll('.block')].find((b) => b.dataset.label === need); right.classList.add('glow'); slot.classList.add('lit'); await say(`Tap the glowing block.`, ['p:we_need', 's:' + need]); }
      } })));
      work.append(card, row, choices);
      await say('Which sound is missing?', ['p:missing', 300, 'w:' + item.w]);
    }

    // ---------- Read it ----------
    async function read(item) {
      clear();
      const row = h('div', { class: 'blocks', style: { left: CX - 243 + 'px', top: '120px', gap: '18px' } });
      item.w.split('').forEach((c) => row.append(S.block(c, { upper, onTap: (c) => { A.stop(); A.say(['s:' + c]); } })));
      const rhyme = pool.filter((x) => x.w !== item.w && x.family === item.family);
      const sameV = pool.filter((x) => x.w !== item.w && x.family !== item.family);
      const picks = [item, ...S.shuffle(rhyme).slice(0, 1), ...S.shuffle(sameV).slice(0, 1)];
      const spare = S.shuffle(S.WORDS.filter((x) => S.hasArt(x) && !picks.includes(x)));
      while (picks.length < 3 && spare.length) picks.push(spare.pop());
      S.shuffle(picks).forEach((p, i) => { picks[i] = p; });
      const choices = h('div', { class: 'choices', style: { left: CX - 371 + 'px', top: '420px' } });
      let tries = 0, done = false;
      picks.forEach((p) => choices.append(S.picCard(p.img, async (key, el) => {
        if (done) return; A.stop();
        if (p.w === item.w) {
          done = true; if (tries === 0) firstTry++; pip.hop();
          el.style.boxShadow = '0 0 0 8px #FFCB45'; await say(`Yes, “${item.w}”!`, [A.praise(), 300, 'w:' + item.w]);
          P.addSticker(item.w); idx++; await S.wait(700);
          if (!alive()) return; if (idx < words.length) meet(words[idx]); else finish();
          return;
        }
        tries++; P.addMiss(item.w); el.classList.add('used');
        if (tries === 1) await say(`That is “${p.w}”. Try again.`, ['w:' + p.w, 250, 'p:try_again']);
        else await say('Listen…', ['p:listen', 200, ...sounds(item.w, 450), 300, 'w:' + item.w]);
      })));
      work.append(row, choices);
      await say('Read it. Tap the picture.', ['p:read']);
    }

    function finish() {
      if (!alive()) return;
      P.recordLesson(world, firstTry, words.length * 2);
      if (node) P.nodeDone(node);
      S.go('sticker', { item: words[words.length - 1], node });
    }
    meet(words[0]);
  };

})(window.SPROUT);
