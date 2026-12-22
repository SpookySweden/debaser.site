# HOME OFF: OMEGA's home galaxy is switched off for now (stands alone; everything named is in this repository)

CYCLICAL OMEGA is a background of the site: a small universe drawn in dots, one shared hour for everyone, from its web of galaxies down to the ground of a world. One galaxy in it is HOME: OMEGA opens there, a visitor picks a home planet and names it, and HOME has exceptions of its own.

**Luke's words (2026-12-22), on hearing that a home that is born and taken like any other galaxy would shine for only a third of each hour:** "Home galaxy for now will be switched off. Will be implemented better later". So nothing is thrown away: it is put away well, so that it can come back better.

## The job, one push
1. **One switch, OFF** (for instance `HOME.on = false`, in one place), for HOME as a special place: its mark on the web, entering it, picking a home planet, the name over it, its panel (TIMELINE, LIFE, ENTROPY), its exceptions (always alive, its own dates, its decreed collision, its own list of crashes, FOLLOW HOME and the like), and anything elsewhere on the site that speaks of an OMEGA home.
2. **Off:** the galaxy that stands there is an ordinary galaxy with its own fate, like its neighbours.
3. **OMEGA opens on the whole web** at the shared hour, where it opened into HOME. SANDBOX and its speeds (REAL TIME, 1 MINUTE/S, 1 HOUR/S) work in any galaxy, and there is an easy way into one: say what a newcomer sees first and what tells them they can go in.
4. **The finished LIFE and ENTROPY keys land with it, behind the same switch:** branch `lane/home-keys` (07bdb92d, green). Merge it.
5. **Then the life dates:** commit `932644c5` (branch `claude/life-one-1222-86203c`; `app/lib/life/where.ts` and its checks): typical life from about 200 million years. It was held for this switch, because `home-arrival.ts` reads those dates. Take it in the same push if it is quiet with HOME off, and say what must move when HOME comes back.
6. **No saved home of anybody's is deleted**, in a browser or in the database: it is only not shown. No database change at all.
7. **No dead words:** no key, menu line, help text or tour step that leads to nothing. A shared or saved link to HOME lands on the web.

## Where HOME is named (`git grep`, hits)
`dive.ts` 37, `HomeArrival.tsx` 31, `home-arrival.ts` 12, `galaxies.ts` 8 (HOME_SEED, `isHomePatch`, its seed and kind), `sim.ts` 5, `home-store.ts` 5, `home-show.ts` 4, `globals.css` 4, `map-marks.ts` 3 (the web's mark), `readout.ts` 2 (`HOME <n> LY` in the corner), `CyclicalReadout.tsx` 2 (mounts HomeArrival), `home-show-sky.ts` 2, `omega-atlas.ts` 1, `starfieldplus/terrain/planet.ts` 1. Words and logic: `map-key.ts`, `map-words.ts`, `places.ts`, `fated.ts` (HOME gets "every kind"), `fated-hookup.ts`, `great.ts` (HOME's decreed meeting), `layout.ts` (320 systems), `galaxies.ts` (made ahead), `sandbox.ts` and `SandboxStrip.tsx` (HOME ARRIVAL's START), `phase-layer.ts`.
Not OMEGA, leave alone: SiteNav HOME, the phone's HOME, the push client, anchors.
Checks that pin HOME: `Temp/check-cyclical-{home-show,home-arrival,dive,g1-hooks,crowd-hookup,chart-words,map-rings,mix,true-colour}`, `check-omega-{drift,fated-same,sunrank,suns,words}`, `check-starfieldplus-portrait`, `fated-home-cycles.cjs`; drives `drive-omega-{home,home-keys,drift,fated,journey,spike}`, `drive-crash-marks`.

## Others in the same files today
RED GLOW (branch `claude/red-glow-2-1222`: galaxies grow old and red instead of going out) also takes HOME's exceptions out of `phase-layer.ts` and `dive.ts`: keep your lines few there and merge `main` before your last proof. The viewing layers, the storms and a key that shows the whole universe (WHOLE) are landing too.
STARFIELDPLUS, the other background, uses the same drawing code and must stay cell for cell as it is.

## Traps
- One check: `npm run checks -- --names x.cjs`. Without `--names` the whole suite runs.
- `check-cyclical-dive`'s time limits are red on plain `main`: run it with `CYCLICAL_SPEED=off` and say so.
- A drive's wheel misses if the place it rolls at lies under the DESK's or the dock's window: choose a moment with it mid-screen.
- Pictures taken at two moments of the clock can't be compared: the sky keeps fading trails. Take both at the same moment.
- Empty sky cells are 0 in the engine (the worker paints the ground after).

## Proof
The checks that pin HOME run with the switch ON and pass as they do today. A new check says that nothing of HOME shows with it OFF, seen red. A real-browser drive with it off: what a visitor sees on opening, rolling into an ordinary galaxy, SANDBOX there, an old link to HOME, a browser that has a saved home; pictures looked at by you, in `docs/lanes/home-off/`. Then `npm run checks:changed`, typecheck, lint, tokens, build, and a fresh review by somebody who hasn't seen your reasoning, 0 must-fix left.

## Report
The sha; what a visitor sees now on opening OMEGA; every place that was switched off, in a list for whoever brings HOME back (`docs/lanes/home-off/BACK.md`); what isn't proved.
