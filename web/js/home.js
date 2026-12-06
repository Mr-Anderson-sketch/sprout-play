// Home v2 · the Path (STORY-ARC.md §1): one winding path across the hills, scrolled sideways.
// Every circle is a level (one lesson); each unit of four ends with a story book. Pip stands by the level to play next.
// Coming back from a lesson: that node turns gold, a star pops, and Pip hops to the next one, which wakes up.
window.SPROUT = window.SPROUT || {};
(function (S) {
  const h = S.h, A = S.audio, P = S.progress, X = (n) => S.sfx.play(n);
  const GAP = 200, X0 = 330;
  const pos = (i) => [X0 + i * GAP, Math.round(450 + 115 * Math.sin(i * 0.95))];
  // a smooth line through the points (Catmull-Rom as Bézier curves)
  const smooth = (p) => {
    if (!p.length) return '';
    let d = `M${p[0][0]} ${p[0][1]}`;
    for (let i = 0; i < p.length - 1; i++) {
      const p0 = p[i - 1] || p[i], p1 = p[i], p2 = p[i + 1], p3 = p[i + 2] || p2;
      d += ` C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)} ${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)} ${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)} ${p2[0]} ${p2[1]}`;
    }
    return d;
  };
  const face = (n) => {
    if (n.story) return h('div', { class: 'icon', html: S.ICONS.book });
    const ic = S.worldById(n.world).icon;
    if (ic.img) return h('img', { class: 'icon', src: S.cut(ic.img), alt: '', draggable: 'false' });
    if (ic.num) return h('div', { class: 'icon num' }, ic.num);
    return h('div', { class: 'icon letter' + (ic.letter.length > 1 ? ' long' : '') }, P.state.settings.upper ? ic.letter.toUpperCase() : ic.letter);
  };

  S.screens.home = function (root, { justDone } = {}) {
    const nodes = S.pathNodes(), openAll = P.state.settings.openAll, sleepy = P.isSleepy, me = S.screenId;
    const firstOpen = () => { const i = nodes.findIndex((n) => !P.isNodeDone(n.id)); return i < 0 ? nodes.length - 1 : i; };
    let cur = firstOpen();
    const animFrom = justDone ? nodes.findIndex((n) => n.id === justDone) : -1;
    // after a replay of an old node there is nothing to animate
    const animate = animFrom >= 0 && animFrom < cur && !nodes.slice(animFrom + 1, cur).some((n) => !P.isNodeDone(n.id)) && animFrom === cur - 1;
    const shownCur = animate ? animFrom : cur;

    const screen = h('div', { class: 'screen path' + (sleepy ? ' night' : '') });
    const width = X0 + nodes.length * GAP + 260;
    const scroller = h('div', { class: 'scroller' });
    const strip = h('div', { class: 'strip', style: { width: width + 'px' } });
    scroller.append(strip); screen.append(scroller);

    // the trail: all of it faint, the walked part in Sun gold
    const pts = nodes.map((_, i) => pos(i));
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'trail'); svg.setAttribute('width', width); svg.setAttribute('height', 800); svg.setAttribute('viewBox', `0 0 ${width} 800`);
    const base = document.createElementNS(NS, 'path'); base.setAttribute('class', 'base'); base.setAttribute('d', smooth(pts));
    const walked = document.createElementNS(NS, 'path'); walked.setAttribute('class', 'walked');
    const setWalked = (k) => walked.setAttribute('d', smooth(pts.slice(0, k + 1)));
    setWalked(shownCur); svg.append(base, walked); strip.append(svg);

    // unit signs over each unit
    S.PATH.forEach((u, ui) => {
      const i0 = nodes.findIndex((n) => n.unit === u), i1 = i0 + u.levels.length;
      const x = (pos(i0)[0] + pos(i1)[0]) / 2;
      const done = P.isNodeDone(`${u.id}.s`) && !(animate && nodes[animFrom].id === `${u.id}.s`);
      strip.append(h('div', { class: 'unitsign' + (done ? ' gold' : ''), 'data-unit': u.id, style: { left: x + 'px', '--u': u.color } }, [h('b', {}, String(ui + 1)), h('span', {}, u.name)]));
    });

    // the nodes
    const els = nodes.map((n, i) => {
      const [x, y] = pos(i);
      const done = P.isNodeDone(n.id) && !(animate && i === animFrom);
      const el = h('div', { class: `node ${n.story ? 'story' : 'level'}${done ? ' done' : ''}${i === shownCur ? ' current' : ''}${!done && i !== shownCur && !openAll ? ' locked' : ''}`,
        style: { left: x + 'px', top: y + 'px', '--u': n.unit.color } }, [h('div', { class: 'disc' }, face(n)), h('i', { class: 'star', html: S.ICONS.star })]);
      el.addEventListener('click', () => tap(n, i, el));
      strip.append(el); return el;
    });

    // Pip beside the node to play, with his bubble
    const pipAt = (i) => { const [x, y] = pos(i); return { left: x - 165, bottom: 800 - y - 78 }; };
    const pip = S.pip({ pose: sleepy && !animate ? 'sleepy' : 'wave', height: 178, ...pipAt(shownCur) });
    pip.classList.add('onpath');
    const bubble = S.bubble({ maxWidth: '330px' }); bubble.classList.add('pathbubble');
    const placeBubble = (i) => { const [x, y] = pos(i); bubble.style.left = Math.max(20, x - 200) + 'px'; bubble.style.bottom = 800 - y + 150 + 'px'; };
    placeBubble(shownCur);
    strip.append(pip, bubble);
    const say = (text, items) => { if (S.screenId !== me) return Promise.resolve(); A.stop(); bubble.say(text); return A.say(items); };
    pip.addEventListener('pointerdown', () => { pip.flash('cheer'); say(sleepy ? "Let's play again tomorrow." : 'Tap the bouncing one!', [sleepy ? 'p:sleepy3' : 'p:tap_bounce']); });

    screen.append(h('div', { class: 'title-sign' }, 'Sprout'));
    screen.append(S.rbtn('book', { onclick: () => { A.stop(); S.go('book'); } }, 'stickerbtn'));
    screen.append(S.holdButton('grown', 'grownbtn', () => { A.stop(); S.go('grown'); }, () => say('Grown-ups: press and hold.', ['p:grownups'])));
    root.append(screen);
    S.dragScroll(scroller, 'x');
    const centre = (i, smoothly) => { const left = Math.max(0, pos(i)[0] - 640); if (smoothly && scroller.scrollTo) scroller.scrollTo({ left, behavior: 'smooth' }); else scroller.scrollLeft = left; };
    centre(shownCur, false);

    function tap(n, i, el) {
      if (scroller.dragged) return;
      if (sleepy) { pip.flash('sleepy', 2000); say("Let's play again tomorrow.", ['p:sleepy3']); return; }
      const open = openAll || P.isNodeDone(n.id) || i === cur;
      if (!open) { pip.flash('point', 2200); say("Let's play the bouncing one first!", ['p:first_this']); S.restart(els[cur], 'nudge'); centre(cur, true); return; }
      A.stop(); X('pop'); S.tapPop(el);
      if (n.story) S.go('story', { chapter: n.story, node: n.id });
      else S.go(S.worldById(n.world).screen, { node: n.id, world: n.world });
    }

    // The satisfaction loop: gold, star, hop, wake. It plays even after the day's last lesson; then Pip gets sleepy.
    setTimeout(async () => {
      if (S.screenId !== me) return;
      if (animate) {
        const el = els[animFrom];
        el.classList.remove('current'); el.classList.add('done', 'turning'); X('star');
        const r = S.rectIn(el, screen); S.sparkle(screen, r.x + r.w / 2, r.y + r.h / 2);
        if (nodes[animFrom].story) {
          const sign = strip.querySelector(`.unitsign[data-unit="${nodes[animFrom].unit.id}"]`);
          if (sign) { sign.classList.add('gold'); S.restart(sign, 'turning'); }
          X('fanfare'); S.confetti(screen);
        }
        await S.wait(800); if (S.screenId !== me) return;
        const to = pipAt(cur); pip.classList.add('hopping'); pip.style.left = to.left + 'px'; pip.style.bottom = to.bottom + 'px';
        setWalked(cur); centre(cur, true); placeBubble(cur);
        await S.wait(950); if (S.screenId !== me) return;
        pip.classList.remove('hopping'); els[cur].classList.remove('locked'); els[cur].classList.add('current', 'waking'); X('chime_small');
        if (!sleepy) { say(nodes[cur].story ? 'Story time!' : 'Tap the bouncing one!', [nodes[cur].story ? 'p:story_time' : 'p:tap_bounce']); return; }
        await S.wait(600); if (S.screenId !== me) return;
      }
      if (sleepy) {
        pip.setPose('sleepy');
        await say('Pip is sleepy. Great playing today!', ['p:' + S.SLEEPY[0], 200, 'p:' + S.SLEEPY[1]]);
        if (S.screenId === me) { pip.setPose('asleep'); bubble.say("Let's play again tomorrow."); A.say(['p:sleepy3']); }
        return;
      }
      if (!S.greeted) { S.greeted = true; say("Hi! I'm Pip. Tap the bouncing one!", ['p:hello', 250, 'p:tap_bounce']); }
      else say(nodes[cur].story ? 'Story time!' : 'Tap the bouncing one!', [nodes[cur].story ? 'p:story_time' : 'p:tap_bounce']);
    }, 450);
  };
})(window.SPROUT);
