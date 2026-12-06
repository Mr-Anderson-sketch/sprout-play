// The lesson shell (BUILD-SPEC §2.4 and §3). Every lesson except Blend Bridge plays inside it.
// It owns the top bar (back → leave dialog, a progress bar in one segment per round, hear-again), the cast and their
// reactions, task transitions (SLIDE), idle hints (7 s, 15 s) and the three-step help ladder. A lesson only builds tasks.
window.SPROUT = window.SPROUT || {};
(function (S) {
  const h = S.h, A = S.audio, P = S.progress, X = (n) => S.sfx.play(n);
  const PERCH = { left: 1010, top: 24 };       // Neelu sits on the top bar
  const KACHU_HOME = { left: 1112, top: 626 };   // Kachu rests bottom-right, half in the hills

  S.lessonShell = function (root, { world, node, rounds = [3, 3, 3], run, roundLines = true }) {
    const myScreen = S.screenId, alive = () => S.screenId === myScreen;
    const screen = h('div', { class: `screen lesson shell L-${world}` });
    screen.append(h('div', { class: 'hills' }));
    const work = h('div', { class: 'work' });
    const segs = rounds.map(() => h('div', { class: 'seg' }, h('i')));
    const bar = h('div', { class: 'pbar' }, segs);
    const pip = S.pip({ height: 290, left: 24, bottom: 36 });
    const bubble = S.bubble({ left: '56px', bottom: '346px', maxWidth: '360px' });
    const neelu = h('div', { class: 'neelu', style: { left: PERCH.left + 'px', top: PERCH.top + 'px' } }, h('img', { src: '../assets/cast/bird-idle.png', alt: 'Neelu', draggable: 'false' }));
    const kachu = h('div', { class: 'kachu', style: { left: KACHU_HOME.left + 'px', top: KACHU_HOME.top + 'px' } }, h('img', { src: '../assets/cast/tortoise-idle.png', alt: 'Kachu', draggable: 'false' }));
    const back = S.rbtn('back', { style: { left: '40px', top: '32px' } });
    const again = S.rbtn('again', { style: { right: '40px', top: '32px' } }, 'againbtn');
    screen.append(work, kachu, pip, bubble, bar, neelu, back, again);
    root.append(screen);

    const totalTasks = rounds.reduce((a, b) => a + b, 0);
    let doneTasks = 0, firstTry = 0, paused = false, cur = null, promptLine = null, kachuAway = false;
    const L = { world, node, screen, work, pip, bubble, neelu, kachu, alive,
      stage: P.world(world).stage, upper: P.state.settings.upper, get firstTry() { return firstTry; } };

    // ---------- voice ----------
    // In a story the caption at the top already shows the line, so Pip's bubble stays empty for it.
    const talk = (text) => { if (text) bubble.say(text === L.captionText ? '' : text); };
    L.say = (text, items = []) => { if (!alive()) return Promise.resolve(); talk(text); return A.say(items); };
    // muteNextPrompt: remember the line for hear-again and hints, but don't say it now (a story's narration just did).
    L.prompt = (text, items) => {
      promptLine = { text, items: items.filter((i) => typeof i !== 'function') };
      if (L.muteNextPrompt) { L.muteNextPrompt = false; talk(text); return Promise.resolve(); }
      return L.say(text, items);
    };
    L.again = () => { if (!promptLine || paused || !alive()) return; A.stop(); talk(promptLine.text); A.say(promptLine.items, { remember: false }); };
    L.wait = async (ms) => { await S.wait(ms); return alive(); };
    again.addEventListener('pointerdown', (e) => { e.preventDefault(); X('pop'); L.again(); });
    pip.addEventListener('pointerdown', () => { pip.flash('cheer'); L.again(); });

    // ---------- the cast ----------
    const neeluTo = (x, y, hover) => {
      neelu.classList.toggle('hover', !!hover); S.restart(neelu, 'flying');
      neelu.style.left = Math.max(300, Math.min(1180, x)) + 'px'; neelu.style.top = Math.max(10, y) + 'px';
    };
    // A helper who has stepped off (a story has them on stage as a character) hints with a glow instead.
    L.neeluHover = (el) => {
      if (!el || !el.isConnected) return;
      if (neelu.classList.contains('offstage')) { el.classList.add('glow'); X('chirp'); return; }
      const r = S.rectIn(el, screen); neeluTo(r.x + r.w / 2 - 38, r.y - 104, true); X('chirp');
    };
    L.neeluTo = (x, y) => neeluTo(x, y, false);
    L.neeluHome = () => { if (neelu.style.left === PERCH.left + 'px' && neelu.style.top === PERCH.top + 'px') return; neeluTo(PERCH.left, PERCH.top, false); };
    L.neeluFlap = () => { S.restart(neelu, 'flap'); X('chirp'); };
    L.kachuShow = async (el) => {
      if (!el || !el.isConnected || !alive()) return;
      const r = S.rectIn(el, screen);
      if (kachu.classList.contains('offstage')) { el.classList.add('glow'); S.sparkle(screen, r.x + r.w / 2, r.y + r.h / 2); X('pop'); return; }
      kachuAway = true;
      kachu.classList.add('walking'); X('hmm');
      kachu.style.left = Math.max(300, Math.min(1150, r.x - 70)) + 'px';
      kachu.style.top = Math.max(120, Math.min(640, r.y + r.h - 110)) + 'px';
      await S.wait(1250); if (!alive()) return;
      kachu.classList.remove('walking'); S.restart(kachu, 'tapping'); X('pop');
      el.classList.add('glow'); S.sparkle(screen, r.x + r.w / 2, r.y + r.h / 2);
      await S.wait(350);
    };
    L.kachuHome = () => { if (!kachuAway) return; kachuAway = false; kachu.classList.add('walking'); kachu.style.left = KACHU_HOME.left + 'px'; kachu.style.top = KACHU_HOME.top + 'px'; setTimeout(() => kachu.classList.remove('walking'), 1300); };

    // Count elements one by one: each lights up, ticks and is spoken ("one, two, three…").
    L.countUp = async (els, { from = 1, gap = 120, voice = true } = {}) => {
      for (let i = 0; i < els.length; i++) {
        if (!alive()) return;
        S.restart(els[i], 'counted'); X('tick');
        if (voice) await A.say(['n:' + (from + i)], { remember: false }); else await S.wait(320);
        await S.wait(gap);
      }
    };

    // ---------- progress bar ----------
    const roundOf = (k) => { let acc = 0; for (let r = 0; r < rounds.length; r++) { acc += rounds[r]; if (k < acc) return [r, k - (acc - rounds[r])]; } return [rounds.length - 1, rounds[rounds.length - 1] - 1]; };
    const advanceBar = () => {
      const [r, inRound] = roundOf(doneTasks); doneTasks++;
      const fill = segs[r].querySelector('i'); fill.style.width = ((inRound + 1) / rounds[r]) * 100 + '%';
      S.restart(segs[r], 'bump');
      return inRound + 1 === rounds[r] ? r : -1; // the round that just finished, if any
    };

    // ---------- tasks ----------
    L.task = (build) => new Promise((resolve) => {
      if (!alive()) return;
      const old = work.querySelector('.task:not(.out)');
      if (old) { old.classList.add('out'); setTimeout(() => old.remove(), 260); }
      const box = h('div', { class: 'task in' }); work.append(box);
      const T = { box, tries: 0, helped: false, ended: false, key: null };
      let timers = [], idle = null;
      const clear = () => { timers.forEach(clearTimeout); timers = []; };
      const arm = () => { clear(); if (!idle || T.ended || paused || !alive()) return; timers = [setTimeout(hint1, 7000), setTimeout(hint2, 15000)]; };
      // 7 s: Pip repeats a short prompt and Neelu comes to look. 15 s: Pip points, Neelu hovers the answer, it glows: "Here."
      const hint1 = () => {
        if (T.ended || paused || !alive()) return;
        L.say(idle.text, idle.short || idle.items);
        const t = idle.target && idle.target(); if (t) { const r = S.rectIn(t, screen); neeluTo(r.x + r.w / 2 - 38, Math.max(130, r.y - 190), true); }
      };
      const hint2 = () => {
        if (T.ended || paused || !alive()) return;
        const t = idle.target && idle.target(); T.helped = true; pip.flash('point', 2600);
        if (t) { L.neeluHover(t); t.classList.add('glow'); const r = S.rectIn(t, screen); S.sparkle(screen, r.x + r.w / 2, r.y + r.h / 2); X('sparkle'); }
        L.say('Here.', ['p:here']);
      };
      const onAny = () => arm();
      screen.addEventListener('pointerdown', onAny);
      T.idle = (cfg) => { idle = cfg; arm(); };
      T.pause = clear; T.resume = arm;
      // Correct: chime + Pip. First try gets a hop and rotating praise; after help, a nod and "Yes!".
      T.correct = async (el, items = [], text) => {
        if (T.ended) return; clear();
        const first = T.tries === 0 && !T.helped;
        X(first ? 'chime' : 'chime_small');
        if (el) { el.classList.add('glow'); S.tapPop(el); }
        if (first) { pip.hop(); L.neeluFlap(); } else { pip.nod(); S.restart(kachu, 'nodding'); }
        await L.say(text || (first ? null : 'Yes!'), [first ? A.praise() : 'p:yes1', ...(items.length ? [250, ...items] : [])]);
      };
      // Wrong: 1 = say what she chose, try again · 2 = Neelu hovers the answer, Pip models it · 3 = Kachu walks over and shows it.
      T.wrong = async (el, { said = [], saidText = '', right = null, need = [], needText = '' } = {}) => {
        if (T.ended) return 0; T.tries++; clear(); X('boop');
        if (el) S.restart(el, 'wobble');
        if (T.tries === 1) {
          pip.flash('think', 1500);
          await L.say(saidText ? `${saidText} Try again.` : 'Try again!', [...said, ...(said.length ? [250] : []), 'p:try_again']);
        } else if (T.tries === 2) {
          pip.flash('point', 2600);
          if (right) { L.neeluHover(right); S.restart(right, 'pulse'); }
          await L.say(needText || 'Listen.', need.length ? need : ['p:listen']);
        } else {
          pip.flash('point', 2600); T.helped = true;
          if (right) await L.kachuShow(right);
          await L.say('Here it is.', ['p:here_it_is']);
        }
        arm(); return T.tries;
      };
      T.done = async () => {
        if (T.ended) return; T.ended = true; clear(); screen.removeEventListener('pointerdown', onAny);
        const first = T.tries === 0 && !T.helped; if (first) firstTry++;
        if (T.key != null) P.note(world, T.key, first);
        L.neeluHome(); L.kachuHome();
        const finishedRound = advanceBar();
        await S.wait(650); if (!alive()) return;
        if (roundLines && finishedRound >= 0 && finishedRound < rounds.length - 1) {
          pip.nod(); L.neeluFlap();
          const last = finishedRound === rounds.length - 2;
          await L.say(last ? 'Last one!' : 'One more!', [last ? 'p:last_one' : 'p:one_more']);
        }
        cur = null; resolve();
      };
      cur = T;
      Promise.resolve().then(() => build(T)).catch((e) => console.error(e));
    });

    // A Meet/demo area that is not a task (no score); cleared by the first task's slide.
    // clear = slide the current task box out first (a story's last page).
    L.stageBox = (clear) => {
      if (clear) { const old = work.querySelector('.task:not(.out)'); if (old) { old.classList.add('out'); setTimeout(() => old.remove(), 260); } }
      const box = h('div', { class: 'task in' }); work.append(box); return box;
    };

    // ---------- leave dialog ----------
    const openLeave = () => {
      if (paused || !alive()) return; paused = true; A.stop(); if (cur) cur.pause();
      const close = () => { dim.classList.add('out'); setTimeout(() => dim.remove(), 180); paused = false; if (cur) cur.resume(); L.again(); };
      const dim = h('div', { class: 'leave' }, h('div', { class: 'leavecard' }, [
        h('button', { class: 'leave-home', html: S.ICONS.home, onpointerdown: (e) => { e.preventDefault(); S.go('home'); } }),
        h('button', { class: 'leave-stay', html: S.ICONS.play, onpointerdown: (e) => { e.preventDefault(); close(); } }),
      ]));
      screen.append(dim); bubble.say('Go home, or keep playing?'); A.say(['p:go_or_stay'], { remember: false });
    };
    back.addEventListener('pointerdown', (e) => { e.preventDefault(); openLeave(); });

    // ---------- the end ----------
    L.finish = async (sticker) => {
      if (!alive()) return;
      P.recordLesson(world, firstTry, totalTasks);
      if (node) P.nodeDone(node);
      pip.hop(); L.neeluFlap(); X('whoosh');
      await S.wait(900);
      if (alive()) S.go('sticker', { sticker, node });
    };

    S.debug = S.debug || {}; S.debug.lesson = L;
    S.debug.skip = () => { if (cur && !cur.ended) cur.done(); }; // testing: finish the current task as if answered
    Promise.resolve().then(() => run(L)).catch((e) => console.error(e));
    return L;
  };
})(window.SPROUT);
