# hyderabadterminal.com

Static site served by GitHub Pages.

- `/tv/` — portrait TV menu board for 1more.
  - Edit names / prices in `tv/menu.js` (`off: true` hides a discontinued item), commit and push; the TV picks it up on its next reload (daily at 4 AM, or power-cycle).
  - URL options: `?rotate=auto|0|90|-90|180` (auto = rotate when the screen is landscape), `?dwell=8` (seconds per dish), `?logoEvery=300` (seconds between logo visuals), `?nointro`.
  - TV options: `?lite=1` forces the lighter TV mode (it also turns on by itself on TVs and on screens that run below ~40 fps, and stays on), `?lite=0` turns it off and forgets it, `?debug` shows errors and photo-load problems on screen.
  - Video mode (currently off: set `MENU_VIDEO_CURRENT = true` in `tv/app.js` after re-recording; then default on TVs): the whole board plays as one looping video, `tv/video/menu.mp4` (logo visual + every dish), in an iframe; the live board is switched off underneath. Falls back to the live board if the video can't play. `?video=1` forces it on any screen, `?video=0` forces the live board.
    **After changing names, prices, photos or animations, re-record it**, or TVs keep showing the old menu: run `node tools/render-menu.mjs` from the project folder (a few minutes; it records several parts at once).
  - Logo visual: plays `tv/video/intro.mp4` (in `tv/intro.html`, an iframe over the menu) so TVs decode it in hardware; falls back to the live animation if the video can't play. `?livelogo` forces the live animation.
    After changing the animation in `tv/app.js`, re-record the video: serve the site (`python -m http.server 8000` in this folder), then run `node tools/render-intro.mjs` from the project folder (needs Chrome and ffmpeg, e.g. `pip install imageio-ffmpeg`).
  - Remote/keyboard: ←/→ dish, ↑/↓ category, OK/Enter full screen, L logo visual, R cycle rotation, Space pause.
