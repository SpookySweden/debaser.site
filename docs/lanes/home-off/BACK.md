# Bringing HOME back

Switched off on 22 December 2026 (Luke: "Home galaxy for now will be switched off. Will be implemented better later"). Nothing was
thrown away. **The one switch: `app/lib/backdrops/cyclical/home-switch.ts`, `'off'` to `'on'`.** To look at it as it was without
changing anything: `NEXT_PUBLIC_OMEGA_HOME=on` before the dev server, a check or a drive.

## What the switch turns off itself
| Where (`app/lib/backdrops/cyclical/` unless said) | With HOME on |
|---|---|
| `galaxies.ts` `isHomePatch` | a few patches in the universe's middle all hold the one HOME galaxy (seed 1998); off, never |
| `places.ts` `placesOf` | the same patches marked `home`: a spiral always, and no knot's giant is seated there |
| `map-marks.ts` `drawMapMarks` | its two rings, its word, the line at the screen's edge toward it (a visited galaxy's ticks go on) |
| `sim.ts` `whereReadings` | the readings behind `HOME IN VIEW` and `HOME 12 BILLION LY` |
| `sim.ts` `openCam` | OMEGA opens, and ESC goes back to, the view resting on HOME; off, the whole web |
| `map-key.ts` | the KEY's HOME line |
| `readout.ts` `wayIn` | off only: the corner's line on how to go into a galaxy |
| `dive.ts` `sceneIn`, `SceneShelf.tsx` | off only: a scene saved inside HOME opens on the whole web, and says so |
| `CyclicalReadout.tsx` | the HOME panel (`HomeArrival.tsx`): TIMELINE, ENTROPY, LIFE, LINES, PICK ONE |

## What sleeps because no galaxy has HOME's seed (nothing to switch)
- `dive.ts`: its one age, its own dot's (`lifeDotOf`, `sim.ts`; until RED GLOW, the same day, it was always alive), its five odd suns
  always out (`HOME_FIVE`), the home's name over its planet, the breathing worlds and orbit dots, the slow drift, the hover's line about a world,
  LIFE's and ENTROPY's lights (`home-show*.ts`), HOME's readings.
- `sim.ts` `galaxyLine`, `heartSunsOf`, `traitsOf`: `HOME` first in the hover, its 4-million-sun heart (its decreed collision was only
  ever a comment: never built).
- `fated.ts` / `fated-hookup.ts`: its own list of crashes ("every kind").
- `structure.ts`: its 320 systems, STARFIELDPLUS's own. **It is still made ahead** (`workAhead`): `dive.ts`'s `warming` practises its
  first pictures on it, out of sight, so the first galaxy opens smoothly.

## Kept, unread
A home somebody picked stays in their browser (`home-store.ts`, IndexedDB `debaser-cyclical`, key `home-pick`): not read, not written.
Nothing was ever in the database. HOME's finds stay under the atlas key `home`.

## What to look at first when it comes back
1. **Life's new dates** (`life/where.ts`, 932644c5: typical life from about 200 million years, not 50). `home-arrival.ts`'s marks and
   words, and LIFE's four marks, follow by themselves. Moved by hand with it: LIFE's scale now ends at 470 million years, not 320
   (`home-show.ts`), and the ages the HOME checks and drives ask at.
2. **The drift** turns to another system under the new dates, the other way round, and the sun it circles slides 3.8 cells of the
   screen in 34 seconds (0.6 before). `check-omega-drift` allows 4, where it was 2. Tighten the drift, or say it is fine.
3. **It is born and taken like any other galaxy now** (RED GLOW; Luke, the same day: "It goes like any other"), so it shines for only
   about a third of the hour. That is why it was switched off: settle what a home is while it is dark.
   LIFE and ENTROPY meet it first: they light HOME's suns from their own dates, and at 1 billion years HOME is unlit in most hours, so
   the lights lie over an empty sky and the hover finds no sun. `check-cyclical-home-show` asks in an hour when HOME is lit by then;
   `drive-omega-home-keys` has one red claim for this reason ("its light with it"): left red, for whoever settles it.
4. **Opening.** With HOME on OMEGA rests on HOME at zoom 1, which shows only a third of the web by minute 36. With HOME off it opens
   on the whole web, and left alone it then shows less of it as the web spreads (Luke's "you see it spread"); ESC shows it all again.
   Decide whether that stays.
5. `wayIn` goes quiet with HOME on. It helps a newcomer either way: consider keeping it.

## The checks
Those that hold HOME set the switch on in their first lines (`git grep "NEXT_PUBLIC_OMEGA_HOME = 'on'"`), and so do HOME's drives
(`run-mock-drive.cjs` reads that line and starts the page with it on). `check-omega-home-off` holds that nothing of HOME shows, and
asks every claim again with the switch on, where each must fail; `scripts/drive-omega-home-off.cjs` is the same in a real browser.
When HOME is back, those two go, or are run with the switch off.
