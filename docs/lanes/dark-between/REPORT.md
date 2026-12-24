# THE DARK BETWEEN GALAXIES: report

Built whole, one switch, **off**: `BETWEEN.on` in `app/lib/backdrops/cyclical/dark-between.ts`. Off it is `main`, cell for cell. Nothing goes live until Luke has chosen from the film.

**Films** (`docs/lanes/dark-between/film/`): `three-ways-brown.mp4` (what a visitor sees), `three-ways-black.mp4` (near-black). The same galaxy three ways, one roll each beat, 20 s in and 20 s out, 4 MB each, and four stills of each.

## What is not right, or not as the brief had it
1. **It is 25 rolls, not 33.** The brief's 1.7 billion was measured on a box three times too wide; by the corner's own words the web's deepest view is 570 million light-years and the galaxy's first 1.2 to 1.5 million. So the leap was about 390 to 940 times (by kind and screen), and the third way is every one of its rolls: 25 on the film's screen, some 24 to 28 elsewhere.
2. **"12 rolls more" cannot keep "no roll over 1.25".** I spread the way evenly, so each roll in the dark narrows about 1.49 times. The other choice was to keep a hidden leap of about 20 at the end: I thought that the worse lie.
3. **A crowd of small galaxies was added** (the coordinator's 07:09 note). 27 about each great galaxy, 170,000 to 24 million light-years off, dealt by its own seed, the same for everybody. Their distances are true to life; the galaxies themselves are not on the map and cannot be gone to.
4. **The ruler's marker** at the side stands about a third lower on the whole map when the switch is on, because it now measures as the corner does. The map's cells do not change.
5. Two random flings in some 28,000 rolls were not clean: one coming out moved the galaxy 3.3 cells in a picture (the rule allows 2.7); one roll over a true void, with no galaxy on the screen, stopped at the map's old deepest zoom. The second is the map's own way today.
6. `claude/no-hitch` was not READY, so it is **not merged in**. Both change `dive.ts`, `sim.ts`, `pair-map.ts` and `websky.ts`: whoever is second has a merge to do.
7. **Not looked at in a real browser**, on the page or on Luke's laptop. Everything here is the engine in plain node.

## How it feels
Rolling in, the neighbours go out over the edges in about eight rolls and the threads go with them. Then it is one mark with a glow coming up, and small ones parting from it and sliding away. It no longer reads as a dead wheel, but the middle is quiet: only small things move. In the last eight rolls the mark grows, takes its shape and arm, and opens as today.
**My eye: 12 already feels like a crossing and does not tire; all 25 is the true one, and long** (42 rolls from the map to inside, against 17). A click on it flies the whole way in 2 seconds.

## What is new, roll by roll (all of them)
| Rolls | View, light-years | New in each |
|---|---|---|
| 1 to 8 | 2.8 billion to 590 million | neighbours slide out over the edge, threads thin, far galaxies go out one by one |
| 9 to 20 | 470 to 41 million | the glow comes up; about one small galaxy a roll parts from it, others leave over the edge |
| 21 to 26 | 33 to 11 million | the small ones only: **the quietest stretch** |
| 27 to 35 | 8.5 to 1.5 million | the mark grows at its true width, its shape, its core, its arm, the colour of its middle |

Six galaxies counted, of some 36 rolls each: 1, 1, 0, 1, 0 and 0 rolls with nothing new, never two together.

## Proof
(The check and its planted faults run again in a fresh clone.)
- `node Temp/check-omega-dark-between.cjs` (a minute), 6 of 6; `--plants`: 6 of 6 planted faults caught. No roll over 1.251 for dwarfs, spirals and giants on two screens (off: 935 at the worst); the galaxy never over 1.25 cells from its place; in, then out, 0 cells other; the map at zoom 8 and under the same on and off; clicks, + and -, ESC, a galaxy taken by its hole on the way, a new universe, two galaxies that meet, still circling, and their marks, the ways of seeing.
- Off against `main` (`same-sky.cjs`): 1,116 pictures in 22 scenes, all the same, STARFIELDPLUS among them.
- `check-omega-rolls` off: 15 of 15. On, with longer loops for the longer way: its random rolls (above) and its fixed journeys, motion off among them.
- **Cost** (`node Temp/dark-between/laptop.cjs`, 384 x 216, one minute, all in its own folder): the dark 4.4 ms at its dearest, the web today 8.1. Worst single picture on the way in: 52 ms on, 33 on `main`, 43 off, one run on this machine: the galaxy being made, which is NO HITCH's work.
- `checks:changed`: 151 could be touched; 144 green in the side-by-side run. `check-omega-seeing`: its planted fault looked for a line changed here; mended, green. `check-floating-player`: green once the newest `main` was merged. `check-starfieldplus` (a timing) and `check-cyclical-prefetch` (memory counted; it was red again once beside other work): green run alone. **`check-starfieldplus-descent` and `check-starfieldplus-grand` are red on `main` too.** `check-build-trace` wants a build first: not judged.
- `npm run verify`: ran to the end of the build, no errors (37 lint warnings, none from here).

## For whoever turns it on
`BETWEEN.on = true`; `BETWEEN.rolls`: `12` or `Infinity`. By eye, in the same place: `kin` (the small ones), `glow`, `threads` (where they are gone), `left` and `dim` (the far ones). The map of files: `docs/omega-files.md`.
