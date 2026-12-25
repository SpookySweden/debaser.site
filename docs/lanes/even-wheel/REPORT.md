# EVEN WHEEL: report

**Many rolls are one glide: one law for the web, the door, the suns, the worlds and the ground, in `app/lib/backdrops/even-wheel.ts`. Off in every push; `?wheel=1` opens it for one tab.**

## Not right, the worst first
1. **The stop is firm for a slow hand.** At two rolls a second the brief asks for an even pace up to the next roll (0.5 s) and for rest 0.6 s after the last one. That leaves an eighth of a second to come to rest. It is soft in itself (no jerk in the curve), but short. A quicker hand gets up to 0.35 s. If the owner finds the end too firm, `LAW.over` is the number: 0.7 gives a slow hand twice as long an end, and the bar of 0.6 s goes.
2. **A hand that waits longer than 0.59 s between two rolls still sees the eye come to rest between them.** That follows from the same bar. In the uneven hand (0.2 to 0.7 s) it happens three times in ten rolls. Within the gaps shorter than that the pace carries on.
3. **At the seam to the ground the picture slows in one step.** A roll is a shorter way for the eye over the ground than above it (1.6 times). So either the rolls' pace or the picture's own must change there. It now stays inside the bar for rolls (81 to 123 of 100), and the picture's own pace changes there by up to half in one picture. Really cured it is only by making the rolls equally long on both sides, which is how far a roll goes, and so not this lane's.
4. **The stops of today are still stops.** Without the near ways, rolling out from a world stands at the world's far zoom and at its sun's until the hand has rolled on for a moment; those rolls move nothing, as on `main`. With the near ways (and so with `?journey=1`) there is no stop.
5. **A galaxy that isn't made yet still stops the eye at the door** on `main`, from full pace. The sky's own door cures that; the call for it is below.
6. **The walk** (arrow keys over the ground) keeps its own spring and its pulse of 5 to 1. It is a key and no wheel, and its aim is also moved by the hand that drags the land.
7. **Not run:** the whole ride with `?journey=1` in a browser, the land page with a real card, and the web's cloth and rope, which are other hands' (the call for them is below). Of the site's 255 checks this change could touch, 29 were run, those that steer the eye by the wheel, and ten more; the rest would have taken this machine four hours.
8. **Two of those are red, on `main` in the same words:** `check-starfieldplus-descent` (the groundwork's pinned print) and `check-cyclical-dive` (its 12 ms bar, on this slow machine: 13.5 there, 13.7 here). `check-omega-gas-way` and `check-fly-the-land` were red beside the others and are green alone.

## What it does now
| Stage, ten even rolls in | Two a second, today | With the glide | Four a second, today | With the glide, once the beat is known |
|---|---|---|---|---|
| The web | 176 to 1 | 1.2 | 12 | 1.05 |
| The door | 211 | 1.2 | 14 | 1.05 |
| Among suns | 176 | 1.2 | 12 | 1.05 |
| To a world, near ways | 64 | 1.2 | 3.6 | 1.05 |
| To the ground | 2.5 | 1.2 | 2.0 | 1.05 |

- The first roll moves the eye in the next picture (16 ms). The last glide is over 0.53 s after the last roll everywhere; the ground needed 1.03 s.
- Curves, today and with the glide over each other: `pages/glide.png`; on the ride's own code: `pages/journey.png`.
- Films, 12 s each, today on the left: `films/web.mp4`, `films/fall.mp4`. In the second, today's eye stands still for half a second where the ground takes over, because what was left of that roll is lost there. With the glide every roll counts, so the last picture of that film is one roll lower than today's. That is the only place where an end is another than today's.

## How it goes
A roll makes a new plan from where the eye is and the pace it has: over to a pace, on, and to rest where the rolls end. The pace is one roll in the time between two of the hand's rolls (the mean of its last three gaps). A plan is a function of the clock. The page tells each picture's own time and each roll's, so 30, 60 and 144 pictures a second are the same way.

| Its own place | Why |
|---|---|
| The door | nothing of its own any more: the galaxy goes on at the web's pace |
| Close over a gas world's clouds | the view sets off 0.1 s later as on `main` (`HEARD`), and `gas/live.ts` `zoomLater` foretells it by the law |
| From orbit to the ground and back | what is left of the rolls, and the pace, are handed on (`handOver`, `terrainStep`, `handedPace`) |
| Past a galaxy's heart, and at its far end | a top pace, for flung rolls only |
| MARK AND GO's way to a star | the same law; its caps on turning stand |

A click's flight stays as it is. A roll in the middle of it goes on from its pace.

## The proof
`node Temp/check-even-wheel.cjs` (nine claims, some three minutes, four side by side): all nine hold. `--plants`: twenty faults planted, each seen by its own claim. (It is not yet in the suite's list, `scripts/run-checks.cjs`: five branches change that file now.)

| Claim | Bar | Measured |
|---|---|---|
| 1 Even rolls, two to four a second, every stage and over the seam to the ground, in and out | 80 to 125 of 100 of the mean | 87 to 117; the door 83 to 118; the seam 81 to 123 |
| 2 The end after n rolls is today's | a thousandth of a roll | 0 to 0.0006; the door 0.0034 (which star is meant, and how long a roll to it is, is read where the eye is just then, today too) |
| 3 Sets off; is over | 40 ms; 0.6 s | 16 ms; 0.53 s |
| 4 At 30, 60, 144 pictures a second | a hundredth of a roll | 0.0001 |
| 5 Turned round | no jump | the pace changes by 1.5 rolls a second in a picture at the most (today some 10) |
| 6 A picture 200 ms late | two usual ones | 1.7, nothing lost |
| 7 A roll in a click's flight | no jerk | 2.00 before, 1.96 after |
| 8 The end foretold; rolls owed carried out | | told to the millionth; all of them, at the hand's pace |
| 9 Off is `main` | cell for cell | ten ways, 1770 pictures |

Also held with the glide **on**: the site's own thousands of random rolls and fixed rules (`Temp/even-wheel/rolls.cjs`, 23 pieces of `check-omega-rolls.cjs`). They caught two faults, both mended: flung out of a galaxy too fast, and past a heart in one picture. One road needs 90 rolls, not 60, on the check's slowest machine, because the galaxy is still being made.

In a real browser, on the built page, by real wheel events (`Temp/even-wheel/page.cjs --built`): six rolls of a mouse are 6.000 rolls of way, a touchpad's 48 small pushes make 14 rolls and 14.000 of way, with the key and without. With it every picture and every roll is told with its time; without it the page tells its thread nothing new. No page error. How it feels there nobody has judged: this machine has no graphics card and draws slowly.

## For the web's keeper: the call
The law is a function anybody can call; the switch, the clock and the hand are already told by the page and by `actOmega` and `stepOmega`. An engine laid over OMEGA that steps without it calls `wheelStep()` once a step and `wheelHeard(action)` for every action, before anything else, and never in the same step as OMEGA.

In `out-journey.ts`, in place of the spring (`out.goes`):

```ts
// k and out.to are logarithms of how far out one is: nearer is less, so they go in with the sign turned.
const by = EVEN_WHEEL.on ? glide(out, 'near', -k, -goal, ROLLS.most * 60) : null;
if (by !== null) k = -by;
else { /* the spring, as it is */ if (EVEN_WHEEL.on) glideSeen(out, 'near', -was, -k, -goal); }
```

`glide` takes who is moved (any object that lasts), where it is, where it is sent, and the fastest it may go a second. It gives back where to be now, or null when no roll sent it there. `'near'` numbers go on into each other: the next stage that asks within a tenth of a second takes the pace over by itself.

## For the sky's keeper: the door
`state.owed` holds `{ rolls }`; in `owedStep`, in place of the counting of eight steps:

```ts
if (EVEN_WHEEL.on) { while (owedNow(owed)) actOmega(state, 'wheel-in', values, env); if (owed.rolls === 0) state.owed = null; return; }
```

`owedNow` says when the next is due at the hand's own beat. Every roll is carried out, and at that pace (claim 8).

## For whoever makes pictures ahead
`glideEnds(visit)`: where the glide ends and in how many seconds. `glideAt(visit, seconds)`: where it will be. Both in the number `-Math.log(visit.shown)`; null when nothing glides.

## Joining
Tried over `claude/journey-4` (3b1f75b49) with this last code: types clean at the first try, the curves in `pages/journey.png` at the last. Three files clash, all of them additions side by side: `CanvasBackdrop.tsx`, `backdrop.worker.ts`, and the import lines of `step-visit.ts`. `dive.ts` has three lines of this lane, `road.ts` none.
