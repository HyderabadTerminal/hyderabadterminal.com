# hyderabadterminal.com

Static site served by GitHub Pages.

- `/tv/` — portrait TV menu board for 1more.
  - Edit names / prices in `tv/menu.js`, commit and push; the TV picks it up on its next reload (daily at 4 AM, or power-cycle).
  - URL options: `?rotate=auto|0|90|-90|180` (auto = rotate when the screen is landscape), `?dwell=8` (seconds per dish), `?logoEvery=300` (seconds between logo visuals), `?nointro`.
  - Remote/keyboard: ←/→ dish, ↑/↓ category, OK/Enter full screen, L logo visual, R cycle rotation, Space pause.
