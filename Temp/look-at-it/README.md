# LOOK AT IT: film, photograph and measure CYCLICAL OMEGA in a real browser (nothing in the site's code is changed)
1. `node Temp/look-at-it/film.cjs --journey J2 --at 0.4 --out x.mp4` flies a journey: films `x-*.mp4`, a contact sheet `x.jpg`, the numbers `x.json`.
2. Which: J1 the turn, J2 the sky close up, J3 the ground, J4 the web's hour, J5 in and out, J6 odd galaxies, J7 SANDBOX, J8 the switches.
3. Settings: `--at` (share of the cycle), `--stage young|burning|fading|spent|unlit`, `--kind temperate|ice|...`, `--cell 4`, `--theme signal` ('' the default), `--detail high`, `--colours true`, `--still` (reduced motion), `--no-film`.
4. `node Temp/look-at-it/measure.cjs --flicker --where ground --kind ice` (also `--near --dark --speed --words`; `--where web|star|world|ground`).
5. Quicker: `node Temp/look-at-it/film.cjs --serve` keeps a mock server; give its address as `LOOK_BASE=...` to the others.
6. Before and after: the same command on both commits with the same `--cycle 2552` (the number in the corner): the same universe, the same places. `--white` shows the ground with the missing white mended.
7. `omega.cjs` holds the browser, the clock (moved, never the site's code) and the hands. It patches the script the BROWSER gets so the sky's thread can be read; if a function it looks for is renamed, it says so (`patch()`).
8. Numbers are read from the sky's own cells, every picture. Speed is only a pointer (no graphics card here).
9. Needs `ffmpeg` and Playwright's Chromium.
