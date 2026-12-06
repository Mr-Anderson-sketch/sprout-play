// Router + stage scaling. Screens register on SPROUT.screens.<name>(root, params).
window.SPROUT = window.SPROUT || {};
(function (S) {
  S.screens = S.screens || {};
  const stage = document.getElementById('stage');
  function fit() {
    const s = Math.min(window.innerWidth / 1280, window.innerHeight / 800);
    // Centre on the window, then scale about the stage's own centre, so nothing is clipped below 1280×800 (iPad).
    S.scale = s; stage.style.transform = `translate(-50%, -50%) scale(${s})`;
  }
  window.addEventListener('resize', fit); fit();
  // Each screen gets a new id; a screen's async steps compare it to the id they started with and stop once she has left.
  S.screenId = 0;
  S.go = function (name, params = {}) {
    S.screenId++;
    S.audio.stop(); if (S.mic) S.mic.close(); stage.innerHTML = '';
    S.screens[name](stage, params);
    try { location.hash = name; } catch (_) {}
  };
  // First user gesture unlocks audio on iOS/Chrome; until then Pip's lines just show as text.
  const unlock = () => { try { new Audio().play().catch(() => {}); } catch (_) {} window.removeEventListener('pointerdown', unlock); };
  window.addEventListener('pointerdown', unlock);
  window.addEventListener('DOMContentLoaded', () => S.go('home'));
})(window.SPROUT);
