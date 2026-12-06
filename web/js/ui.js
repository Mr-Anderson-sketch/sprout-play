// Small DOM helpers and the shared widgets (Pip, friends, bubble, blocks, round buttons, sparkles).
window.SPROUT = window.SPROUT || {};
(function (S) {
  S.screens = S.screens || {};
  S.h = function (tag, attrs = {}, children = []) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'class') el.className = v;
      else if (k === 'style') for (const [p, x] of Object.entries(v)) { if (p.startsWith('--')) el.style.setProperty(p, x); else el.style[p] = x; } // custom properties need setProperty
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k === 'html') el.innerHTML = v;
      else el.setAttribute(k, v);
    }
    for (const c of [].concat(children)) if (c != null) el.append(c.nodeType ? c : document.createTextNode(String(c)));
    return el;
  };
  const h = S.h;
  S.wait = (ms) => new Promise((r) => setTimeout(r, ms));
  S.shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  S.objImg = (key) => `../assets/objects/${key}.jpg`;
  S.cut = (key) => `../assets/cutouts/${key}.png`; // transparent cut-out of the same object
  S.cutImg = (key, extra = {}) => h('img', Object.assign({ src: S.cut(key), alt: key, draggable: 'false' }, extra));
  // restart a squash-pop on an element
  S.tapPop = (el) => { el.classList.remove('tapped'); void el.offsetWidth; el.classList.add('tapped'); };
  S.restart = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
  // An element's box in the coordinates of `inside` (a full-stage screen), undoing the stage scale.
  S.rectIn = (el, inside) => {
    const r = el.getBoundingClientRect(), c = inside.getBoundingClientRect(), s = S.scale || 1;
    return { x: (r.left - c.left) / s, y: (r.top - c.top) / s, w: r.width / s, h: r.height / s };
  };
  // Six small Sun dots rising from a point (the "sparkle" in the motion vocabulary).
  S.sparkle = (parent, x, y) => {
    const box = h('div', { class: 'sparkle', style: { left: x + 'px', top: y + 'px' } });
    for (let i = 0; i < 6; i++) box.append(h('i', { style: { '--a': (i * 60 + Math.random() * 30) + 'deg', animationDelay: i * 40 + 'ms' } }));
    parent.append(box); setTimeout(() => box.remove(), 1000);
  };

  const ICONS = {
    back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
    book: '<svg viewBox="0 0 24 24"><path d="M4 5h6a3 3 0 0 1 3 3v12a2 2 0 0 0-2-2H4z"/><path d="M20 5h-6a3 3 0 0 0-3 3v12a2 2 0 0 1 2-2h7z"/></svg>',
    grown: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>',
    home: '<svg viewBox="0 0 24 24"><path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/></svg>',
    arrow: '<svg viewBox="0 0 24 24"><path d="M5 12h14"/><path d="M13 6l6 6-6 6"/></svg>',
    again: '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/><path d="M19 6a8.5 8.5 0 0 1 0 12"/></svg>',
    play: '<svg viewBox="0 0 24 24"><path d="M8 5l11 7-11 7z"/></svg>',
    star: '<svg viewBox="0 0 24 24"><path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/></svg>',
    mic: '<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0"/><path d="M12 18v3"/></svg>',
    lock: '<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
  };
  S.ICONS = ICONS;
  S.rbtn = (icon, extra = {}, cls = '') => h('button', Object.assign({ class: `rbtn ${cls}`, html: ICONS[icon] + '<i class="ring"></i>' }, extra));

  // Hold-to-open (grown-ups gate): 2 seconds of continuous press. A short tap gets Pip's "press and hold".
  S.holdButton = (icon, cls, onOpen, onShort) => {
    const b = S.rbtn(icon, {}, cls); let t = null, t0 = 0;
    const start = (e) => { e.preventDefault(); t0 = Date.now(); b.classList.add('holding'); t = setTimeout(() => { b.classList.remove('holding'); t = null; onOpen(); }, 2000); };
    const stop = () => { b.classList.remove('holding'); if (t) { clearTimeout(t); t = null; if (onShort && Date.now() - t0 < 600) onShort(); } };
    b.addEventListener('pointerdown', start); b.addEventListener('pointerup', stop); b.addEventListener('pointerleave', stop); b.addEventListener('pointercancel', stop);
    return b;
  };

  // Pip: full-body cut-out, breathing; .talking bounce tied to the audio queue. Two-frame life (BUILD-SPEC §2.3): on the
  // idle frame he flaps his mouth (idle/talk) while audio plays and blinks every 3–6 s; each runs only when its art exists.
  // Poses that have no art yet fall back to the nearest one plus a CSS accent (BUILD-SPEC §2.2); new art drops in by file name.
  const HAS_POSE = new Set(['idle', 'wave', 'point', 'cheer', 'sit', 'talk', 'blink', 'think', 'oops', 'sleepy', 'asleep', 'hold']);
  const FALLBACK = {}; // pose: [file, css accent] for a pose without art (art batch 1 filled the last ones, 2026-12-05)
  S.HAS_POSE = HAS_POSE;
  const pipSrc = (f) => `../assets/pip/pip-${f}.png`;
  for (const f of ['talk', 'blink']) if (HAS_POSE.has(f)) new Image().src = pipSrc(f); // warm the cache: swaps last 110–170 ms
  S.pip = ({ pose = 'idle', height = 300, left = 40, bottom = 40, onTap } = {}) => {
    const el = h('div', { class: 'pip', style: { height: height + 'px', left: left + 'px', bottom: bottom + 'px' } },
      h('img', { src: pipSrc('idle'), alt: 'Pip the fox', draggable: 'false' }));
    if (onTap) el.addEventListener('pointerdown', onTap);
    const img = el.querySelector('img'); let base = pose, timer = null, accent = '', file = 'idle', shown = 'idle';
    let talking = false, mouth = false, flapT = null;
    const frame = (f) => { if (shown !== f) { shown = f; img.src = pipSrc(f); } };
    // mouth flap: idle and talk frames swap every 110–170 ms while the audio queue talks
    const flap = () => {
      clearTimeout(flapT);
      if (!talking || file !== 'idle' || !HAS_POSE.has('talk')) { mouth = false; if (file === 'idle') frame('idle'); return; }
      mouth = !mouth; frame(mouth ? 'talk' : 'idle');
      flapT = setTimeout(flap, 110 + Math.random() * 60);
    };
    S.audio.onTalking((v) => { el.classList.toggle('talking', v); talking = v; flap(); });
    const show = (p) => {
      const [f, cls] = HAS_POSE.has(p) ? [p, ''] : (FALLBACK[p] || ['idle', '']);
      file = f; frame(f);
      if (accent) el.classList.remove('pose-' + accent);
      accent = cls; if (cls) el.classList.add('pose-' + cls);
      if (talking) flap();
    };
    // blink: 120 ms on the blink frame, never mid-word; the loop ends once this Pip has left the page
    let seen = false, misses = 0;
    const blink = () => {
      if (el.isConnected) seen = true; else if (seen || ++misses > 3) return;
      if (HAS_POSE.has('blink') && file === 'idle' && !talking) { frame('blink'); setTimeout(() => { if (file === 'idle' && !talking) frame('idle'); }, 120); }
      setTimeout(blink, 3000 + Math.random() * 3000);
    };
    setTimeout(blink, 3000 + Math.random() * 3000);
    show(pose);
    el.setPose = (p) => { base = p; clearTimeout(timer); show(p); };
    el.flash = (p, ms = 1800) => { show(p); clearTimeout(timer); timer = setTimeout(() => show(base), ms); };
    el.hop = () => { S.restart(el, 'happy'); el.flash('cheer', 2200); };
    el.nod = () => S.restart(el, 'nodding');
    return el;
  };
  // A friend (bluebird / tortoise): small cut-out that bobs when tapped.
  S.friend = (name, { height = 120, left = 0, top = 0 } = {}) => {
    const el = h('div', { class: 'friend', style: { height: height + 'px', left: left + 'px', top: top + 'px' } }, h('img', { src: `../assets/cast/${name}-idle.png`, alt: name, draggable: 'false' }));
    el.addEventListener('pointerdown', () => { S.restart(el, 'bob'); if (name === 'bird') S.sfx.play('chirp'); else S.sfx.play('hmm'); });
    return el;
  };
  S.bubble = (style = {}) => {
    const el = h('div', { class: 'bubble', style });
    el.say = (text) => { if (text == null) return; el.textContent = text; el.classList.toggle('show', !!text); };
    return el;
  };
  // Letter or number block. kind: vowel | cons | num
  S.block = (label, { kind, onTap, upper = false } = {}) => {
    label = String(label);
    kind = kind || (/^\d/.test(label) ? 'num' : S.isVowel(label) ? 'vowel' : 'cons');
    const el = h('div', { class: `block ${kind} ${label.length > 2 ? 'long' : label.length === 2 ? 'two' : ''}`, 'data-label': label }, h('span', {}, upper ? label.toUpperCase() : label));
    if (onTap) el.addEventListener('pointerdown', (e) => { e.preventDefault(); el.classList.add('pressed'); setTimeout(() => el.classList.remove('pressed'), 180); onTap(label, el); });
    return el;
  };
  S.slot = () => h('div', { class: 'slot' });
  S.picCard = (key, onTap) => {
    const el = h('div', { class: 'pic' }, h('img', { src: S.objImg(key), alt: key, draggable: 'false' }));
    if (onTap) el.addEventListener('pointerdown', (e) => { e.preventDefault(); el.classList.add('pressed'); setTimeout(() => el.classList.remove('pressed'), 180); onTap(key, el); });
    return el;
  };
  // A big round number badge (stickers, story pages).
  S.numBadge = (n, cls = '') => h('div', { class: `numbadge ${cls}` }, String(n));
  // The basket, drawn twice: the back, the contents, then the front half in front of them, so things sit inside it.
  S.basket = ({ left, top, width = 260 } = {}) => {
    const el = h('div', { class: 'basket', style: { left: left + 'px', top: top + 'px', width: width + 'px', height: width * 1.157 + 'px' } }, [
      h('img', { class: 'back', src: '../assets/props/basket.png', alt: '', draggable: 'false' }),
      h('div', { class: 'inside' }),
      h('img', { class: 'front', src: '../assets/props/basket.png', alt: '', draggable: 'false' }),
    ]);
    el.inside = el.querySelector('.inside');
    return el;
  };
  S.confetti = (parent) => {
    if (S.progress.state.settings.calm) return;
    const c = h('div', { class: 'confetti' }); const cols = ['#3FA45A', '#3E8FD8', '#F5A524', '#E8534A', '#8A5CD1', '#FFCB45'];
    for (let i = 0; i < 60; i++) c.append(h('i', { style: { left: Math.random() * 100 + '%', background: cols[i % cols.length], animationDelay: Math.random() * 1.2 + 's', animationDuration: 2 + Math.random() * 1.5 + 's' } }));
    parent.append(c); setTimeout(() => c.remove(), 4500);
  };
})(window.SPROUT);
