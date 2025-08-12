# Simplified Warframe Star Chart v2

Features:
- 5 core planets around a central geometric image.
- Click a planet to zoom and see achievements placed on the planet surface.
- SVG curved branches with animated data pulses (SVG animateMotion).
- Node states: locked / available / completed. Click to toggle (if not locked).
- Junction icon (demo) between planets.
- Admin UI (client-side) with password 'staradmin' for editing JSON, bulk unlock, reset, and download.
- Configurable `config.json`.

How to deploy:
1. Push this repo to GitHub and enable GitHub Pages (serve `index.html`).
2. Replace assets in /assets or edit config.json to use remote files.
3. Admin UI edits are client-side and stored in localStorage; add a backend if you want persistent hosting.

Notes:
- Audio and some icons use external URLs per spec.
- animateMotion is used for pulses; it's widely supported in modern browsers but not all mobile browsers.
