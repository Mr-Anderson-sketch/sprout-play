# Sprout web (HTML-first build)

Serve the `sprout` folder (so `../assets` resolves) with browser caching off:

    python3 tools/serve.py
    open http://127.0.0.1:8788/web/index.html

On a real iPad (same Wi-Fi as the Mac): run `python3 tools/serve.py --lan` and open the address it prints in Safari on the iPad.

`tools/serve.py` sends `Cache-Control: no-cache`. The plain `python3 -m http.server` sends no cache headers, and Safari on iPad then keeps old CSS/JS for days after a fix.

- 1280×800 design canvas, scaled to the window. Landscape only.
- Screens: home map → Blend Bridge (meet → missing sound → read it, 3 words) → sticker → sticker book → grown-ups (hold 2 s).
- Art: `../assets/` (clean, ✦ removed). Raw Flow downloads stay in `../assets-raw/`. Letters are drawn in code on `props/block.png`.
- Voice: `audio/` is the placeholder macOS Ava pack from `../tools/build-audio.js`; file names are the contract.
- QA: `node tools/qa/web.js` (home + meet + blend) · `node tools/qa/flow.js` (full lesson to grown-ups). Screenshots land in `review/shots/`.
- Tools: `tools/cutout` (macOS Vision background removal, `--crop` trims to the subject).
