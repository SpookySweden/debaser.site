# Bringing HOME back

Switched off on 22 December 2026 (Luke: "Home galaxy for now will be switched off. Will be implemented better later"). Nothing was
thrown away. **The one switch: `app/lib/backdrops/cyclical/home-switch.ts`, `'off'` to `'on'`.** To look at it as it was without
changing anything: `NEXT_PUBLIC_OMEGA_HOME=on` before the dev server, a check or a drive.

## What the switch turns off itself
| Where (`app/lib/backdrops/cyclical/` unless said) | With HOME on |
|---|---|
| `galaxies.ts` `isHomePatch` | a few patches in the universe's middle all hold the one HOME galaxy (seed 1998); off, never |
| `places.ts` `placesOf` | the same patches marked `home`: a spiral always, and no knot's giant is seated there |
| `map-marks.ts` `drawMapMarks` | its two rings, its word, the line at the screen's edge toward it (a visited galaxy's ticks go on). Off, that line is `light-way.ts`'s instead (below) |
| `sim.ts` `whereReadings` | the readings behind `HOME IN VIEW` and `HOME 12 BILLION LY` |
| `sim.ts` `openCam` | OMEGA opens, and ESC goes back to, the view resting on HOME; off, the whole web |
| `map-key.ts` | the KEY's HOME line |
| `readout.ts` `wayIn` | off only: the corner's line on how to go into a galaxy |
| `dive.ts` `sceneIn`, `SceneShelf.tsx` | off only: a scene saved inside HOME opens on the whole web, and says so |
| `CyclicalReadout.tsx` | the HOME panel (`HomeArrival.tsx`): TIMELINE, ENTROPY, LIFE, LINES, PICK ONE |

## The edge line while HOME is off: the way to the light (`light-way.ts`)
HOME's line was the only thing that told somebody lost in a void where to go, so with HOME off it points at **the nearest lit
galaxy**, with its kind and how far it is beside it in big letters (`SPIRAL GALAXY` / `2.6 BILLION LY`; 40 pixels tall at GRID 4,
never under 24 but in a window narrower than about 800). Before any galaxy is lit (to minute 15) it points at the nearest thread (`NEAREST THREAD`).
- **It stands while nothing lit is on the screen, and goes when something is.** One hidden under the corner's label, SANDBOX's strip
  or an open window doesn't count as on the screen. A thread is dim, so its line stays until the thread is well in.
- **Its words are never over** the middle of the screen, the pointer and what the hover says, a black hole, an open window, the ruler, the
  label, the bars. They keep well off where there is room and closer in a small window or a crowded sky; where there is no place at all
  the line stands alone.
- The line itself can lie under an open window: put the windows away (HIDE WINDOW) and it is there.
- Galaxies the view has already gone by on its way down (`lift.ts`) are not counted: they are not drawn, so nothing would be there.
- At POINT B every galaxy has been taken: no line.
- Pictures: `9-rolled-in-on-a-void.png`, `10-a-lit-galaxy-in-view.png`.

**When HOME comes back** (its name may now hold a full stop, which used to be a gap) the switch gives the edge to HOME's line again and this one sleeps (`map-marks.ts`, the line `if (!HOME.on)`).
Decide then whether both are wanted: HOME may be dark or far, and this one helps either way. HOME's line has no words and 1-cell dots; this
one's are easier to read. The room it leaves for the page's own label, ruler and strip is written as numbers (`CLEAR`): if one of those
grows, the drive says so. Held by `Temp/check-omega-light-way.cjs` (`--plants` breaks it twelve ways) and
`scripts/drive-omega-light-way.cjs`.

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
