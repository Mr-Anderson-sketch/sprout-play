// Drag engine (BUILD-SPEC §5.5). S.drag(el, { targets, onDrop, onStart, onMiss, snap })
// - pointer capture on the dragged element; a second finger is ignored; pen works like a finger
// - 1:1 movement in stage coordinates (divides by S.scale)
// - a target is hit when the item's centre is inside it, or when at least `snap` (0.7) of the smaller box overlaps
// - onDrop(target, el) returns true to accept (the lesson re-positions el); anything else springs the item back in 250 ms
window.SPROUT = window.SPROUT || {};
(function (S) {
  S.drag = function (el, o = {}) {
    el.classList.add('draggable'); el.style.touchAction = 'none';
    let st = null;
    const hit = () => {
      const r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      let best = null, bestScore = 0;
      for (const t of (o.targets ? o.targets() : [])) {
        if (!t || !t.isConnected) continue;
        const q = t.getBoundingClientRect();
        const ox = Math.max(0, Math.min(r.right, q.right) - Math.max(r.left, q.left));
        const oy = Math.max(0, Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top));
        const frac = (ox * oy) / Math.max(1, Math.min(r.width * r.height, q.width * q.height));
        const inside = cx >= q.left && cx <= q.right && cy >= q.top && cy <= q.bottom;
        const score = (inside ? 1 : 0) + frac;
        if ((inside || frac >= (o.snap || 0.7)) && score > bestScore) { best = t; bestScore = score; }
      }
      return best;
    };
    const setHover = (t) => { if (st.hover === t) return; if (st.hover) st.hover.classList.remove('hover'); if (t) t.classList.add('hover'); st.hover = t; if (o.onHover) o.onHover(t); };
    const springBack = () => {
      el.classList.add('spring'); el.style.transform = '';
      setTimeout(() => el.classList.remove('spring'), 270);
      if (o.onMiss) o.onMiss(el);
    };
    const down = (e) => {
      if (st || el.classList.contains('nodrag') || (e.button && e.button > 0)) return;
      e.preventDefault(); e.stopPropagation();
      st = { id: e.pointerId, x0: e.clientX, y0: e.clientY, hover: null, moved: 0 };
      try { el.setPointerCapture(e.pointerId); } catch (_) {}
      el.classList.add('lifted'); S.sfx.play('pop');
      if (o.onStart) o.onStart(el);
    };
    const move = (e) => {
      if (!st || e.pointerId !== st.id) return;
      const s = S.scale || 1, dx = (e.clientX - st.x0) / s, dy = (e.clientY - st.y0) / s;
      st.moved = Math.max(st.moved, Math.hypot(dx, dy));
      el.style.transform = `translate(${dx}px, ${dy}px) scale(1.06)`;
      setHover(hit());
    };
    const up = (e) => {
      if (!st || e.pointerId !== st.id) return;
      const t = st.hover, moved = st.moved; if (t) t.classList.remove('hover');
      st = null; el.classList.remove('lifted');
      let ok = false;
      if (t && o.onDrop) ok = o.onDrop(t, el) === true;
      if (ok) { el.style.transform = ''; S.tapPop(el); }
      else { springBack(); if (!t && moved < 12 && o.onTap) o.onTap(el); }
    };
    const cancel = (e) => { if (st && e.pointerId === st.id) { if (st.hover) st.hover.classList.remove('hover'); st = null; el.classList.remove('lifted'); springBack(); } };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', cancel);
    el.addEventListener('lostpointercapture', cancel);
    return { off() { el.removeEventListener('pointerdown', down); el.classList.add('nodrag'); } };
  };
})(window.SPROUT);
