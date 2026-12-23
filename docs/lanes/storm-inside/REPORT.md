# INSIDE A STORM: report (branch `claude/storm-inside`, 2026-12-23)

**It is switched off.** Nothing changes on the site until `INSIDE.on` in `app/lib/backdrops/starfieldplus/inside.ts` is made `true`. Luke looks first.

## To look at
| | |
|---|---|
| `water-world.mp4` (40 s) | down into a strong storm on a water world, its eye as the sun comes up, the eye closing, the storm over land, and out into clear air |
| `gas-giant.mp4` (20 s) | down into a storm on a gas giant, and in it |
| `1-` to `4-*.png` | the eye; in the storm over land; a flash in the giant's cloud; coming out |

They are made by the sky's own code, without the page round it (no windows, no names of storms): `node Temp/storm-inside/film.cjs water|gas <file.mp4>`.

## What a person sees
- **The light goes.** Greenish grey on a water world, brown under dust and ash, a giant's own colour on a giant. By day never black.
- **It closes in.** The far land goes first, then the middle; right under you, you can still tell sea from land. Torn cloud goes past at three heights, each at its own speed, the way the weather's wind blows.
- **Rain; hail on ice worlds; dust on dry, metal and volcanic ones; ammonia on giants.** A few clear strokes, slanting with the wind.
- **Lightning lights the cloud from inside.** Near, it lights the ground too, with hard shadows, and now and then there is a bolt. One flash at a time, at least 2.6 seconds apart (about four in ten seconds at the most) at any speed of TIME. The thunder is the flash you see.
- **The eye.** In the strongest storms you come out into still, clear air, open sky above and a wall of cloud all round.
- **From orbit** nothing changes, but by night you see the storms flash.
- **It comes and goes by itself,** by how much of the storm's cloud you look through. Riding switches nothing. From outside, a storm is a dark bank of cloud on the horizon.
- **Paused,** all of it stands still. With motion reduced there is a slow glow instead of flashes.

## Worth knowing
- Most storms on worlds with ground are middling ones. They go grey and close, but only the strongest have an eye, and those often last less than half a minute.
- A ride follows the storm's middle, so in a strong giant's storm you end up in the eye. That is the ride as it was; I left it.
- At REAL TIME and 1 MINUTE/S the rain and cloud all but stand, as the rest of the weather does. A flash is as short as ever.
- With it on, the giants' old lightning (many small sparks a second near the horizon) gives way to this.

## How steady it is
Rain and flashes aside, the share of the picture that changes from one to the next, riding. The amount I allow is **5 points more than today** on average, and 20 more in any one picture.

| view | today | inside |
|---|---|---|
| a water world | 4.0% (the most 11.3%) | 2.8% (the most 7.9%) |
| in an eye | 15.2% (the most 19.0%) | 12.4% (the most 15.3%) |
| a giant | 0.1% (the most 1.5%) | 0.4% (the most 1.6%) |

## Proof
- `Temp/check-omega-inside-storm.cjs`: 83 claims, green on `main`'s new ground both switched off (as it landed) and on.
- `node Temp/storm-inside/prove.cjs`: 21 faults put in on purpose, each seen red.
- A fresh review found four faults that had to be mended. All four are. Three have a claim in the check; the fourth (the slow glow, seen from orbit) was mended and has none. The mended code was not reviewed a second time.
- `npm run verify`: green. `same-sky.cjs` against `main`: 1,604 pictures in 27 scenes, all the same (STARFIELDPLUS, and OMEGA with the switch off).
- `check-cyclical-storms.cjs` with the switch **on** (in a copy): all 113 green, so ESC, TIME, BACKWARDS, EDIT, rings and names hold inside a storm too.
- `npm run checks:changed`: 125 of 130 green, on the commit before the last merge of `main`. After it: `verify`, `same-sky`, the storms checks and this lane's own again, all green; the other checks not again.
  The five red ones are red on plain `main` too, run on the same machine with the same words: `check-floating-player`, `check-owed-renders`, `check-starfieldplus-descent`, `check-starfieldplus-grand`, and the time limit of `check-starfieldplus`.

## Not proved, and small things left
- **Speed is not judged here.** To time on the laptop, 600 x 323, switch on against off: (1) galaxy 23, sun 1, planet 4 (ocean), its strongest storm ridden from 15 seconds in, once down low; the pictures of a near flash over land are the dearest; (2) galaxy 3, sun 0, planet 1 (giant), the same.
- **Not seen in a real browser,** nor on the page with its windows.
- `claude/second-suns-3` was not tried together with this. It changes `globe.ts`, which this doesn't touch.
- Coming down to a world for the first time, the hills under the storm are read from a picture or two before, for a second or so. It should not be seen.
- A moon nearer than the planet's middle is drawn after the storm, so it could shine through the cloud.
- The odd worlds (one a galaxy) keep their old lightning and have no storm to be inside of.
