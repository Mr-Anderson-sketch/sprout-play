// Numeral tracing (BUILD-SPEC §5.6). S.trace(parent, { digits: '13', left, top, height, mode }) → Promise<{ clean }>.
// Strokes live in a 300 × 400 box per digit (closed 4, plain 7, plain 1; §8 decision 4).
// Guided: a dotted trail, a start dot and an arrow. Freehand: a faint outline and the start dot only.
// Her finger must stay inside a band (36 units; 24 for a pen) and keep moving forward; ≥ 92% of a stroke completes it.
// Lifting early keeps her progress; the next point pulses and she can carry on from there.
window.SPROUT = window.SPROUT || {};
(function (S) {
  const NS = 'http://www.w3.org/2000/svg', X = (n) => S.sfx.play(n);
  S.STROKES = {
    0: [[[150, 40], [100, 55], [68, 120], [60, 200], [68, 282], [100, 348], [150, 368], [200, 348], [232, 282], [240, 200], [232, 120], [200, 55], [150, 40]]],
    1: [[[150, 40], [150, 368]]],
    2: [[[68, 115], [90, 66], [150, 42], [208, 62], [234, 112], [222, 168], [62, 362], [248, 362]]],
    3: [[[70, 80], [118, 46], [182, 46], [224, 84], [222, 140], [186, 180], [140, 192], [192, 204], [234, 252], [230, 318], [186, 360], [120, 368], [66, 334]]],
    4: [[[200, 40], [48, 268], [262, 268]], [[200, 40], [200, 368]]],
    5: [[[86, 44], [78, 190], [140, 166], [204, 180], [240, 238], [236, 306], [196, 354], [130, 368], [70, 342]], [[86, 44], [232, 44]]],
    6: [[[222, 62], [168, 42], [112, 66], [76, 136], [64, 226], [80, 306], [128, 360], [190, 362], [232, 316], [236, 256], [200, 214], [146, 204], [96, 228], [68, 276]]],
    7: [[[58, 48], [242, 48], [118, 368]]],
    8: [[[222, 92], [188, 52], [150, 42], [108, 52], [82, 92], [96, 140], [150, 182], [208, 216], [232, 276], [214, 340], [160, 370], [100, 360], [70, 310], [86, 250], [150, 186], [204, 148], [222, 92]]],
    9: [[[226, 108], [200, 60], [150, 44], [100, 60], [76, 110], [90, 164], [140, 190], [196, 174], [226, 120], [226, 368]]],
  };
  const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  const prep = (pts) => { const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + dist(pts[i - 1], pts[i])); return { pts, cum, total: cum[cum.length - 1] }; };
  // nearest point on the stroke, looking only a little behind and ahead of her progress (so loops cannot jump)
  function project(st, p, at, ahead = 170) {
    let best = null;
    for (let i = 1; i < st.pts.length; i++) {
      if (st.cum[i] < at - 40 || st.cum[i - 1] > at + ahead) continue;
      const a = st.pts[i - 1], b = st.pts[i], seg = st.cum[i] - st.cum[i - 1] || 1;
      let t = ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / (seg * seg); t = Math.max(0, Math.min(1, t));
      const q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], d = dist(p, q), along = st.cum[i - 1] + seg * t;
      if (along < at - 40) continue;
      if (!best || d < best.d) best = { d, along };
    }
    return best;
  }
  const pointAt = (st, along) => { for (let i = 1; i < st.pts.length; i++) if (st.cum[i] >= along) { const a = st.pts[i - 1], b = st.pts[i], t = (along - st.cum[i - 1]) / ((st.cum[i] - st.cum[i - 1]) || 1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; } return st.pts[st.pts.length - 1]; };
  const upTo = (st, along) => { const out = [st.pts[0]]; for (let i = 1; i < st.pts.length; i++) { if (st.cum[i] <= along) out.push(st.pts[i]); else { out.push(pointAt(st, along)); break; } } return out; };
  const d = (pts) => 'M' + pts.map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L');
  const el = (tag, attrs) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };

  S.trace = function (parent, { digits, left = 500, top = 150, height = 320, mode = 'guided' }) {
    const chars = String(digits).split(''), W = 260; // digits sit 260 units apart (they overlap their 300 boxes a little)
    const svg = el('svg', { viewBox: `-20 0 ${W * chars.length + 60} 400`, class: `trace ${mode}` });
    Object.assign(svg.style, { left: left + 'px', top: top + 'px', height: height + 'px', width: (height / 400) * (W * chars.length + 60) + 'px' });
    parent.append(svg);
    // all strokes in order, shifted into place
    const strokes = [];
    chars.forEach((c, k) => (S.STROKES[c] || []).forEach((pts) => strokes.push(prep(pts.map(([x, y]) => [x + k * W, y])))));
    const layer = { guide: el('g', { class: 'guide' }), ink: el('g', { class: 'ink' }), marks: el('g', { class: 'marks' }) };
    svg.append(layer.guide, layer.ink, layer.marks);
    strokes.forEach((st) => {
      layer.guide.append(el('path', { d: d(st.pts), class: 'lane' }));
      if (mode === 'guided') layer.guide.append(el('path', { d: d(st.pts), class: 'dots' }));
    });
    let i = 0, at = 0, tracing = false, fails = 0, inkPath = null, dot = null, arrow = null;
    const band = (e) => (e.pointerType === 'pen' ? 30 : 48); // generous for a 4-year-old's finger; the pen gets the tighter band
    const local = (e) => { const m = svg.getScreenCTM(); if (!m) return [0, 0]; const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()); return [p.x, p.y]; };
    const showStart = () => {
      if (dot) dot.remove(); if (arrow) arrow.remove();
      const st = strokes[i], p = pointAt(st, at), q = pointAt(st, Math.min(st.total, at + 40));
      dot = el('circle', { cx: p[0], cy: p[1], r: 24, class: 'start' }); layer.marks.append(dot);
      if (mode === 'guided') {
        const ang = Math.atan2(q[1] - p[1], q[0] - p[0]) * 180 / Math.PI;
        arrow = el('path', { d: 'M -10 -12 L 8 0 L -10 12', class: 'arrow', transform: `translate(${p[0] + Math.cos(ang * Math.PI / 180) * 42} ${p[1] + Math.sin(ang * Math.PI / 180) * 42}) rotate(${ang})` });
        layer.marks.append(arrow);
      }
    };
    const newInk = () => { inkPath = el('path', { d: '', class: 'stroke' }); layer.ink.append(inkPath); };
    newInk(); showStart();
    return new Promise((resolve) => {
      const fail = () => {
        tracing = false; fails++; X('boop');
        inkPath.classList.add('fade'); const old = inkPath; setTimeout(() => old.remove(), 400); newInk();
        at = 0; showStart(); dot.classList.add('pulse');
      };
      const finishStroke = () => {
        tracing = false; inkPath.setAttribute('d', d(strokes[i].pts)); inkPath.classList.add('doneink'); X('snap');
        i++; at = 0;
        if (i >= strokes.length) { if (dot) dot.remove(); if (arrow) arrow.remove(); svg.classList.add('complete'); resolve({ clean: fails === 0, fails }); return; }
        newInk(); showStart();
      };
      svg.addEventListener('pointerdown', (e) => {
        if (i >= strokes.length) return; e.preventDefault();
        const p = local(e), st = strokes[i], start = pointAt(st, at);
        if (dist(p, start) > band(e) * 1.8) { dot.classList.remove('pulse'); void dot.getBBox(); dot.classList.add('pulse'); return; }
        tracing = true; try { svg.setPointerCapture(e.pointerId); } catch (_) {}
        dot.classList.remove('pulse');
      });
      svg.addEventListener('pointermove', (e) => {
        if (!tracing) return;
        const st = strokes[i], pr = project(st, local(e), at);
        if (!pr || pr.d > band(e)) { fail(); return; }
        if (pr.along > at) { at = pr.along; inkPath.setAttribute('d', d(upTo(st, at))); if (dot) { const p = pointAt(st, at); dot.setAttribute('cx', p[0]); dot.setAttribute('cy', p[1]); } if (arrow) { arrow.remove(); arrow = null; } }
        if (at >= st.total * 0.92) finishStroke();
      });
      const lift = () => { if (!tracing) return; tracing = false; if (at >= strokes[i].total * 0.92) finishStroke(); else { showStart(); dot.classList.add('pulse'); } };
      svg.addEventListener('pointerup', lift); svg.addEventListener('pointercancel', lift);
    });
  };
  // The guided → freehand → guided-again rule (Duolingo ABC's pattern), remembered across lessons.
  S.traceMode = () => S.progress.state.trace.mode;
  S.traceResult = (clean) => {
    const t = S.progress.state.trace;
    if (t.mode === 'guided') { t.clean = clean ? t.clean + 1 : 0; if (t.clean >= 2) { t.mode = 'free'; t.clean = 0; t.fails = 0; } }
    else { t.fails = clean ? 0 : t.fails + 1; if (t.fails >= 2) { t.mode = 'guided'; t.fails = 0; t.clean = 0; } }
    S.progress.save();
  };
})(window.SPROUT);
