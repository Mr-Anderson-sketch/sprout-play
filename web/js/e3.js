// E3 · Say it, Build it (BUILD-SPEC §4): say a whole word, then build it sound by sound. Every built word is a brick.
// Meet: Pip says a word, its sounds drop in as blocks, it becomes a brick. Round 1 say it (star, or the mic if a grown-up allowed it)
// · 2 build it (tap the sounds in order) · 3 tap the tower and it tumbles.
window.SPROUT = window.SPROUT || {};
(function (S) {
  const h = S.h, A = S.audio, P = S.progress, X = (n) => S.sfx.play(n);
  const sounds = (w, gap = 300) => w.split('').flatMap((c, i) => (i ? [gap, 's:' + c] : ['s:' + c]));
  const LOUD = 0.035; // RMS a spoken word easily passes; room noise does not

  S.screens.e3 = (root, { node } = {}) => S.lessonShell(root, { world: 'e3', node, rounds: [3, 3, 1], run: async (L) => {
    const upper = L.upper, step = L.stage;
    const pool = S.shuffle(S.TILES.filter((w) => w.length === 3)).sort((a, b) => P.weakness('e3', 'w:' + b) - P.weakness('e3', 'w:' + a));
    const words = pool.slice(0, 3), demo = pool[3] || pool[0];

    // The brick tower lives outside the tasks, so it grows through the lesson.
    const tower = h('div', { class: 'bricks', style: { left: '945px', bottom: '150px' } }); // between the letters and Kachu's spot
    L.work.append(tower);
    const addBrick = (w) => { const b = h('div', { class: 'brick' }, upper ? w.toUpperCase() : w); tower.append(b); S.restart(b, 'dropin'); X('thud'); return b; };
    const stars = h('div', { class: 'starrow' }); L.work.append(stars);
    const addStar = () => { const s = h('i', { html: S.ICONS.star }); stars.append(s); S.restart(s, 'dropin'); };

    // ---------- Meet ----------
    {
      const box = L.stageBox();
      const pic = h('div', { class: 'thing big', style: { left: '500px', top: '110px' } }, S.cutImg(demo));
      const row = h('div', { class: 'blocks small', style: { left: '470px', top: '400px', gap: '22px' } });
      box.append(pic, row);
      await L.say(`${demo}!`, ['w:' + demo]);
      for (const c of demo) {
        if (!L.alive()) return;
        const b = S.block(c, { upper }); row.append(b); S.restart(b, 'dropin'); await A.say(['s:' + c]); await S.wait(200);
      }
      row.style.gap = '4px'; await L.say(`${demo}!`, ['w:' + demo]);
      if (!L.alive()) return;
      addBrick(demo); await S.wait(400);
      await L.say('Your turn!', ['p:your_turn']);
      if (!L.alive()) return;
    }

    // ---------- Round 1: say it ----------
    let askedMic = false;
    const sayIt = (w) => L.task(async (T) => {
      T.key = 'say:' + w;
      const pic = h('div', { class: 'thing big', style: { left: '500px', top: '100px' } }, S.cutImg(w));
      const btn = h('button', { class: 'starbtn', html: S.ICONS.star, style: { left: '598px', top: '440px' } });
      T.box.append(pic, btn);
      pic.addEventListener('pointerdown', (e) => { e.preventDefault(); A.stop(); S.tapPop(pic); A.say(['w:' + w], { remember: false }); });
      let finished = false, quiet = 0;
      const win = async () => {
        if (finished) return; finished = true; X('star'); btn.classList.add('won'); addStar();
        await T.correct(btn, ['p:star'], 'A star for saying it!'); T.done();
      };
      const starMode = () => { btn.innerHTML = S.ICONS.star; btn.classList.remove('mic', 'listening'); btn.onpointerdown = (e) => { e.preventDefault(); win(); }; };
      if (S.mic && S.mic.on && quiet < 2) {
        btn.innerHTML = S.ICONS.mic; btn.classList.add('mic');
        btn.onpointerdown = async (e) => {
          e.preventDefault(); if (finished || btn.classList.contains('listening')) return; A.stop();
          const ok = await S.mic.open(); if (!ok) { starMode(); L.prompt('Say it after me. Then tap the star!', ['p:after_me']); return; }
          btn.classList.add('listening');
          const peak = await S.mic.listen(4000);
          btn.classList.remove('listening');
          if (!L.alive() || finished) return;
          if (peak >= LOUD) win();
          else if (++quiet >= 2) { starMode(); L.prompt('Say it after me. Then tap the star!', ['w:' + w, 300, 'p:after_me']); }
          else L.say('Try again!', ['p:try_again']);
        };
        const up = () => S.mic.stop();
        btn.addEventListener('pointerup', up); btn.addEventListener('pointercancel', up); btn.addEventListener('pointerleave', up);
        if (!askedMic) { askedMic = true; await L.say("Can I listen? I won't remember it.", ['p:can_listen']); }
        await L.prompt(`${w}. Hold the button and say it!`, ['w:' + w, 400, 'p:hold_mic']);
      } else {
        starMode();
        await L.prompt(`${w}. Say it after me. Then tap the star!`, ['w:' + w, 400, 'p:after_me']);
      }
      T.idle({ text: `${w}!`, items: ['w:' + w, 300, 'p:after_me'], target: () => btn });
    });

    // ---------- Round 2: build it ----------
    let lastWord = words[0];
    const buildIt = (w) => L.task(async (T) => {
      T.key = 'w:' + w; lastWord = w;
      const letters = w.split('');
      const pic = h('div', { class: 'thing mid', style: { left: '400px', top: '110px' } }, S.cutImg(w));
      const slotRow = h('div', { class: 'blocks small', style: { left: '620px', top: '130px', gap: '14px' } });
      const slots = letters.map(() => { const s = S.slot(); slotRow.append(s); return s; });
      const spare = S.shuffle(S.CONSONANTS.concat(['a', 'e', 'i', 'o', 'u']))
        .filter((c) => !letters.some((x) => S.sameSound(x, c)) && (step >= 2 || !letters.some((x) => S.confusable(x, c))) && S.isVowel(c) === S.isVowel(letters[0]));
      const extra = step === 0 ? [] : spare.slice(0, 1);
      const choices = h('div', { class: 'blocks small', style: { left: '370px', top: '440px', gap: '20px' } }); // ends before the brick tower
      T.box.append(pic, slotRow, choices);
      let at = 0, finished = false;
      const nextBlock = () => [...choices.children].find((b) => b.dataset.label === letters[at] && !b.classList.contains('used'));
      S.shuffle([...letters, ...extra]).forEach((c) => {
        const b = S.block(c, { upper, onTap: async () => {
          if (finished || b.classList.contains('used')) return; A.stop();
          const need = letters[at];
          if (c === need) {
            b.classList.add('used'); const nb = S.block(need, { upper }); slots[at].replaceWith(nb); slots[at] = nb; S.restart(nb, 'dropin'); X('snap'); at++;
            if (at < letters.length) { A.say(['s:' + need], { remember: false }); return; }
            finished = true; slotRow.style.gap = '4px';
            await L.say(`${w}!`, [...sounds(w, 280), 300, 'w:' + w]);
            if (!L.alive()) return;
            addBrick(w); await T.correct(slotRow, [], `${w}!`); T.done();
          } else {
            await T.wrong(b, { said: ['p:that_says', 's:' + c], saidText: `That one says /${c}/.`, right: nextBlock(),
              need: ['p:listen', ...sounds(w, 420), 300, 'p:we_need', 's:' + need], needText: `We need /${need}/.` });
          }
        } });
        choices.append(b);
      });
      await L.prompt(`Build the word ${w}.`, ['p:build_it', 'w:' + w, ...(step <= 1 ? [400, ...sounds(w, 450)] : [])]);
      T.idle({ text: `${w}`, items: ['w:' + w, 300, ...sounds(w, 450)], target: nextBlock });
    });

    // ---------- Round 3: tap the tower ----------
    const tumble = () => L.task(async (T) => {
      tower.classList.add('ready');
      tower.addEventListener('pointerdown', async (e) => {
        e.preventDefault(); if (T.ended || tower.classList.contains('down')) return;
        A.stop(); tower.classList.remove('ready'); tower.classList.add('down'); X('tumble');
        [...tower.children].forEach((b, i) => b.style.setProperty('--i', i));
        S.confetti(L.screen); await S.wait(1100);
        await T.correct(null, [], null); T.done();
      });
      await L.prompt('Tap the tower!', ['p:tap_tower']);
      T.idle({ text: 'Tap the tower!', items: ['p:tap_tower'], target: () => tower });
    });

    for (const w of words) await sayIt(w);
    for (const w of words) await buildIt(w);
    await tumble();
    L.finish({ world: 'e3', key: 'w:' + lastWord, label: lastWord, kind: 'word', word: lastWord, img: S.cut(lastWord), say: ['w:' + lastWord] });
  } });
})(window.SPROUT);
