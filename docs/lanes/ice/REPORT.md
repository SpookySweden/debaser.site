# ICE: report (2026-12-24)

**Ice lies where its own book says, and what it left is there: wide valleys, long lakes, bare peaks. It is off** (`GROWN.ice` in `terrain/grown/ice.ts`; it asks for `GROWN.rain` too). Nothing Luke sees has changed.

**For Luke, in this folder:** `film.mp4`, 40 s, BEFORE beside NEW: an ice world, then a green range. Four stills. (No clouds in them, so that the ground is seen.)

**What he will see**
- **On ice worlds** (they have grown land for the first time): white ice that evens out the hills under it, with a soft edge; tongues that run out of it between bare hills and end in a rounded snout; valleys free of snow in the world's own colour. Ice lies on 63% of the land.
- **On green worlds:** in high country tongues of ice that come down into woods and meadows, a river running from the foot; lower down lakes as long as the ice was, each with a river out of it. Ice lies on 16% of the land, once on 27%.

**My own look: which would I rather stay in?** NEW, at the snout and by the lake, without a doubt: one sees why each thing is where it is. On the ice world also NEW, by less.

## What looks wrong, or is worse than before
1. **Tongues on the plains of an ice world run straight for a way,** and bend at sharp corners: the rivers' ways under them do, and a river hides it by its bends. In the film from 7 to 12 s.
2. **Few ice worlds show a dome one would call a dome.** The land under the ice is mostly hilly, so it is a smooth white blanket and not one great round back.
3. Shade on nearly level ice makes brown-grey blots with hard edges, as on today's snow; fewer than before, not gone.
4. At two of 42 steps of a fall 7 and 8 cells turn from wood or open ground to snow at once (the aim was six; today's ground does the like with 33% of the ground, this with 18% at the most).
5. Today's lakes on ice worlds are gone; there the hollows are full of ice.
6. **Not built: frost cracks** (the brief's sixth point, if time was left). `grown/dry.ts` `layAt` has what they need.
7. With WHO LIVES WHERE on, its woods know the grown rivers but not these lakes (`banks.ts`: `HERE.lake`). All lands on together was not looked at: that is LANDS TOGETHER's.

## What I decided
- **Ice speaks on ice worlds and green ones only.** Sea and sand worlds keep today's snow line.
- **On a frozen world a tongue loses ice by its whole width,** and the wind takes a little more where it is milder. By the bench's book such a tongue ran on for ever, and three degrees changed nothing.
- **REGION lays all ice it can show,** not only the great; COUNTRY adds the small tongues. So the ice is the same at every height.
- **The world's rain is asked a little aside for snow** (a noise fixed to the place): its coarse net was what drew the dead straight edges.
- Snow goes by the height of the land at large, not of each knoll: no patch on every hill.
- A lake belongs to the piece its way out is in. A hollow no piece can see the whole of is a level meadow.
- No river is drawn where water is frozen all year; so the ice worlds' free valleys are dry.

## Proved
Base: `claude/land-by-rain-3`, then **LANDS TOGETHER BASE** merged in, then the newest `main` (4849a781). All of this ran **in a fresh clone of the pushed branch**, on my own machine:
- `node Temp/check-ice.cjs`: 14 claims, 2.5 minutes; `--plants`: 15 faults, all seen red.
- **Off:** `same-sky.cjs origin/main .`: 1604 pictures in 27 scenes, all `main`'s, STARFIELDPLUS among them. With rain on and ice off the pieces and tiles are the base's, number for number.
- The laws: 726 cells, none otherwise than listed. `npm run verify` passes. `check-land-in-the-picture` and all `check-terrain-*` pass, snow's too, LANDS TOGETHER's own, fire's and the ground words'.
- **Switch ON** (rain and ice, in a throwaway copy, `switch-on.cjs`): builds, 881 built files are good JavaScript, starts, 120 pictures drawn, no error. It opens on the map: **a world's ground was not flown over in the built site**, only in the site's own drawing in Node.

**Red, and not by ice:**
- `check-land-by-rain`, one claim of its 21: VALLEYS, 13 of 18 places (it asks for more). Before this morning's `main` came in it was 17; LANDS TOGETHER's own merge of `main` (73886d68), with no ice in it, gives the same 13, dot for dot. Something in `main`'s newest light changes how a side valley shows from the ground. All its other claims hold, with the same fingerprints.
- `check-who-lives-where`: two planted faults no longer find their text in the base's changed files (LANDS TOGETHER has mended that after BASE).

I set right two checks of the base: `check-terrain-r8-look` (a planted text's indent) and `check-land-in-the-picture` (it did not know `under.ts`). HEIGHTS goes from one level of tiles to the next, as LAND BY RAIN 3's does, not picture by picture over a fall. `checks:changed` as a whole was not run.

| | Bench | Now |
|---|---|---|
| Joints before the blend, ice worlds: mean; one in a hundred over | 0.012; 0.19 | **0.006; 0.082** |
| the same, green worlds | 0.013 to 0.017; 0.11 to 0.15 | **0.010; 0.127** |
| A valley that held ice, 0.05 over its floor | 0.017 to 0.019 radians, was 0.005 to 0.009 | **0.026, was 0.010** |
| Lakes on five green worlds | few | 38, all level, no water over lower ground |

After the blend no step across a joint is steeper than in open ground beside it (0.063 against 0.076, and 0.087 against 0.088, at one in a hundred). `Temp/check-ice.cjs --only JOINTS` takes ten worlds of each kind.

## Time
**Not on Luke's laptop.** Please, alone on it: `node Temp/ice/laptop.cjs` (his 384 x 216; under two minutes). On my cloud machine, a pointer only, milliseconds a picture, middle and one in twenty slower:

| | Orbit | Fall of 3 s | First 3 s down | Slow drag |
|---|---|---|---|---|
| Ice world, on (off: today's ground) | 1.7, 6.7 (1.6, 2.9) | 4.4, 23.4 (4.5, 25.2) | 13.2, 18.5 (12.0, 17.0) | 14.5, 16.2 (14.1, 17.5) |
| Green range, on (off: rain alone) | 2.1, 5.0 (2.3, 4.0) | 5.7, 23.2 (6.4, 30.0) | 12.2, 15.3 (13.7, 30.8) | 14.3, 16.7 (15.1, 19.2) |

A COUNTRY piece takes 28 to 32% longer than its rain alone, as allowed; **a REGION piece 32 to 40%, a little over a third,** by the lakes' flood and the rain asked aside for snow. An iced piece takes about twice the room, so half as many are kept (40 MB as before).

## For whoever goes on
- `h` of a piece is the ground **before** ice; `top` is what is seen, `ice` how thick, `bal` what the book says, `level` a lake's height. `UNDER[7..10]` in `under.ts` has them for a tile. `UNDER` is longer now: whoever keeps a copy takes `UNDER.length`.
- Stronger or gentler: `STIFF` (thickness), `WIDE` and `DEEP` (valleys), `SNOWS` and `MELTS` (how far down ice comes), all at the top of `ice.ts`.
- Tools in `Temp/ice/`: `look.cjs` (stills), `map.cjs` (from above), `numbers.cjs`, `time.cjs`, `stills.cjs`, `film.cjs`, `laptop.cjs`.
