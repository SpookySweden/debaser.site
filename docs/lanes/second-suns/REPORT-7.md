# SECOND SUNS, seventh session: a glow only where the air makes one (2026-12-24)
Branch `claude/second-suns-7`, cut from e6fb2f76, newest `main` merged in. `EVENING.on` stays off, so visitors see no change.

**Noon is blue again.** With the switch on, the open sky is `main`'s cell for cell while the sun is 25 degrees up or more. From 6 degrees down it is the evening you had, to the last tenth. In between, the one grows into the other.

## What isn't right yet
1. **The film's moon stands behind you.** It is up at the end (32 to 40 degrees, nearly full) and lights the land, but you don't see its disc, and that land is gentle, so its light on the slopes is faint. No place I searched had a coast, high hills and a bright moon in view at once.
   The moon's work on slopes shows in the still `7-night-slopes-no-moon-moon-right-moon-left.png` instead.
2. **The live ground brightens for a moment just as the sun sets** (0 to 3 degrees under, best seen on snow): its day colours are still being mixed in while its shade is already the night's. `main` does it too, switch or no switch. Where: `globe.ts`, the line `tv = tv * day + (0.55 + ...)` against the mixing between `NIGHT_FROM` and `NIGHT_TO`. It is no shadow, so I left it.
3. **At 12 degrees the sky is rather grey** in deep air: half blue, half gold. It lasts a few degrees. That is the evening growing evenly, as the brief asks.
4. **Two suns still show only with `READ` on** (REPORT-6, point 1). The two-sun pictures here have it on. There, a sun lower than 25 degrees colours the sky even when the other is high, as asked.

## The film and the stills
- `a-blue-noon-and-its-evening.mp4` (45 s, 15 MB): RA-89's second world, `READ` off. **BEFORE is what visitors have today (switch off)**, NEW is this. Sun from high noon to 30 degrees or so under, its hours sped up evenly. All afternoon the two are alike; then only NEW has the evening. The sky's light comes in small steps on both sides: at this pace the site's habit of redrawing a still view's sky one picture in four shows.
- `7-sixty-twentyfive-twelve-and-six-degrees.png`: `main`, the evening sky till now, and this, in deep air. The middle column is the fault.
- `7-a-red-sun-low-a-white-one-higher.png`: the same three with two suns, at 25 and 13 degrees, then 12 and 0.

## The law (`sunair.ts`, `eveningOf`)
- How much of an evening a sun has goes by the air its light crosses: none from 25 degrees up, all from 6 down, evenly between by the length of that way. Deep air begins sooner than thin.
- By day there is only a white-hot core in a narrow pale glow. The lift of the whole sky, which was the lilac, is gone.
- Each sun by its own height. The far haze takes the same number, so by day it takes nothing.
- I read "degrees up" as over level where you stand, not over the horizon you see, which from up there lies 6 degrees lower.

## Luke's shadows after sunset
**They were there on the live ground, and they came from nowhere.** After sunset it lit every slope that faced east, moon or no moon ("starlight"), so hills had a dark side with a clear edge all night. That was one place (`globe.ts`, "By starlight"), so it is mended, behind the same switch:
- **No moon:** no slope is lighter for the way it faces (at most 5% from 6 degrees under on; `main` has 16 to 18%).
- **A moon up:** the slopes that face it are lighter, 12 to 22%, wherever it stands. Two moons nearly as bright: no side, till one leads.
- Clouds throw no shadow on the live ground by night, on `main` or here.

## What it costs
Middle of three runs, against `main`, old and new picture by picture in the same run, nothing beside it:

TIMES

`node Temp/SECOND-SUNS/laptop.cjs --also was` times it on the laptop: it turns the switch on for NEW and for the old evening sky (`was`).

## Proof
PROOF

**Moved in an old check, so look at it:** `check-terrain-sun-air` LIFT asked that a sun by day lift the whole sky. That was the fault itself. It now asks for light close round the sun and none in the open sky.

## Not proved
- Speed on the laptop. A phone. A real browser: no build with the switch on was started this time.
- The whole of `checks:changed` was not run, only the checks nearest the ground and the suns. Nobody has reviewed the code but me.
