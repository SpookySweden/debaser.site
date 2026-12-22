# FOUR WAYS OF SEEING: finish GASES and HEAT, then WEIGHT (stands alone; everything named is in this repository)

CYCLICAL OMEGA is a background of the site: a small universe drawn in dots, from its web of galaxies down to the ground of a world. Luke, the owner, asked for ways of looking at it. He doesn't write code: he judges by looking.

**His words (2026-12-22):** "consider truly how the images are gotten, and design multiple switchable layers to view everything through, considering that naturally it would mostly be red hued, research why this is and the scientific methods employed in getting most of these images, design 4 layers for viewing".

**The one rule: a layer changes how you look, never what is there.** Nothing moves, grows or appears because you switched.

**House rules:** `AGENTS.md`, `.claude/rules/core.md`, `.claude/rules/art.md`. No database, no accounts, no artwork, no photographs loaded or traced. Never push `main`: the coordinator lands it. Push your branch within 20 minutes and after every step.

## The four
| Layer | Its line in the corner | What it is | State |
|---|---|---|---|
| NATURAL | RED IS HYDROGEN | What a camera takes in a long exposure | On `main` (`923b8aee`) |
| GASES | GOLD HYDROGEN, TEAL OXYGEN, RED SULPHUR | Three narrow filters, one gas each | Branch 3 |
| HEAT | DUST TURNS TO MIST | Infrared: passes through dust, and warm dust glows | Branch 3 |
| WEIGHT | NO LIGHT: WHERE THE MASS IS | A chart of where the mass is, with no light at all | Branch 4 |

**What Luke has decided:**
- OMEGA opens in NATURAL: "Yes, natural first (Recommended)". COLOURS in its settings can still bring the old colours back.
- The fourth layer: "Yes, WEIGHT (Recommended)". X-RAYS may be a fifth later; don't build it.
- The web: "Filaments, map as a layer (Recommended)": "Today's moving filaments stay and get richer. The branching map becomes what you see when you switch to the WEIGHT layer, at full strength. You keep both."

He said yes to sixteen pictures: the web, a galaxy, a nebula and a star, each in all four. He has NOT seen worlds in GASES and HEAT, or WEIGHT on a system, a world or the ground. Those go to the coordinator with your report.

## Your two branches (both yours alone, both pushed)
| Branch | Tip when this was written | Holds |
|---|---|---|
| `claude/seeing-3-gases-heat` | `58c8fffb` | `main` at `48758d45`, GASES, HEAT, the switch |
| `claude/seeing-4-weight` | `c3cc5f1c` | All of branch 3, and WEIGHT |

The merge is sound on branch 4's tip: typecheck, lint, `check-omega-seeing`, `check-backdrops` and `check-cyclical-readout` all green (run 51092662044). Nothing else has run since the merge.

They land as two pushes, 3 first. Whatever you change on 3, merge into 4.

### Branch 3: what is left
It is built and reviewed twice. The second review found nothing that must change, and its three small points are mended (`a7cde0ba`).

1. **Settle the settings window drive** (`scripts/drive-settings-sheet.cjs`). On `7640e5f6` it ended 18 passed, 6 failed: in the RESET part, the window did not open within 15 s for six of the seven backgrounds. CYCLICAL passed. An earlier version of this branch (`e41ae85a`) passed it whole. Plain `main` (`48758d45`) passed it whole on the same kind of computer, all seven RESETs (run 51092311965), so treat it as this branch's fault until shown otherwise. For slowness: in the other part of the drive, first presses needed a second try after 15 s in every run (7 times on `main`, 8 in the passing run of this branch, 12 in the failing one), and the RESET part has no second try. Against it: this branch changed `store.ts`, and the fault in it (mended since, `845fc3a8`) was there in the failing run. Run it on the tip first. If it is red again, find out why the window opens late; don't just add a second press.
2. **Run `scripts/drive-seen-in.cjs` again.** It passed on `7640e5f6`, but the words changed since: SEEN IN YOUR OWN COLOURS is now SEEN IN PICKED COLOURS.
3. **The whole proof** on the tip. The last one (`7640e5f6`) was green but for two: `check-cyclical-dive` at a speed limit, and `check-backdrops`, which caught a real fault, mended in `845fc3a8` and green since.
4. **Look at one line.** Merging `main` met one conflict, in `starfieldplus/draw-last.ts`, the `drawGlow` call. It keeps both sides: `* skyShare()` (this branch) and `hour.first` (main's).

### Branch 4: what is left
It is built and its own check is green. It has had no review and no whole proof.

1. **The speed of the web, a judgement already made but not agreed.** The rule was "no dearer than today". Near a galaxy WEIGHT is far cheaper; on the web it is dearer:

   | Place | DOT SIZE 4, before and WEIGHT | DOT SIZE 6, before and WEIGHT |
   |---|---|---|
   | Web | 0.93, 2.70 ms | 0.45, 1.13 ms |
   | Galaxy | 7.44, 4.04 ms | 5.28, 1.66 ms |
   | Nebula | 7.28, 3.86 ms | 4.57, 1.44 ms |
   | Star | 5.26, 3.62 ms | 3.25, 1.68 ms |

   The extra is `SLICE.ms = 2` in `seeing/weigh-web.ts`: the map is laid 2 ms a picture and kept. A thinner slice costs less but leaves the map further behind a moving hand. I would keep it, since the web stays far under what a galaxy costs. Tell the coordinator the number and that it misses the rule.
2. **A review** in a fresh context, then the whole proof.
3. **`docs/omega-files.md`**, "What it is seen through": add `weigh.ts`, `weigh-web.ts` and `cyclical/darksheet.ts`. Also check that `switch.ts`, `seen-in.ts` and `passage.ts` (branch 3) are there; they were not when this was written.
4. **The settings row** now has four keys: run both drives on this branch too, and look at the row at 1366 x 768.
5. `cyclical/darksheet.ts` was copied from `claude/dark-web-1222-6fb210` (`cyclical/darkweb-draw.ts`). If that lane lands its own, one of the two goes: say so in your report.

`docs/STATE.md`, in each push: add its line under "FOUR WAYS OF SEEING, NATURAL".

## How it is made (`app/lib/backdrops/seeing/`)
| File | What |
|---|---|
| `matter.ts` | What a thing says about itself: its light and heat, light falling on it, dust, glow, weight. Never a colour |
| `layers.ts` | The layers looking at that, and their dyes |
| `looking.ts` | Where the drawing asks. `seeThrough(values)` sets the layer for ONE picture, in `cyclical/dive.ts`, and it is off again after |
| `passage.ts` | One layer passes into the next, dot by dot, 0.7 s |
| `switch.ts` | Names, lines, tips, which comes next |
| `seen-in.ts` | Which one is on: the reader's own, in this browser only |
| `weigh.ts`, `weigh-web.ts` | WEIGHT: a galaxy, a sun and worlds; the web (branch 4) |

The switch is the corner's last line (press it), the V key, or SEEN IN in OMEGA's settings.

## Traps, each one met
- **The layer is NOT an OMEGA setting.** It was, and a visitor to a profile then saw through the owner's layer. `store.ts` lays it over the values (`withWay`) and must never save it: not in settings, looks, PARTY, saved settings or scenes.
- **`store.ts` writes old copies back while the file is still loading**, inside a `try` that swallows errors. A `const` declared lower down broke that silently. New constants it uses go at the top.
- **Anything kept between pictures that holds a colour must know the layer it was made in.** Kept already: `around.ts`, `cyclical/sim.ts`, `darkmatter.ts`, `nebulae.ts`, `draw-gas.ts`.
- **STARFIELDPLUS, the other background, uses the same drawing code and must never change.**
- **COLOURS picked by hand (any but TRUE) with NATURAL is the old picture, cell for cell.** An older check that compares OMEGA with the plain engine needs `colours: 'mix'`; don't "mend" the picture for it.
- **The colours are the same on every theme**, or "red is hydrogen" would be a lie on a green one.
- `Temp/` is ignored by git: new files there need `git add -f`.
- A waiting `scripts/fleet.cjs` can be cut off while its run goes on. Follow the run: `gh run view <number>`.

## Proof
- Its own check: `npm run checks -- --names check-omega-seeing.cjs`. It then breaks the code on purpose, and each break must be caught. A new claim needs its own break, seen red.
- **Always `--names`**: `npm run checks -- check-x` runs everything.
- The whole proof: `npm run checks:changed`, `npm run typecheck`, `npm run lint`, `npm run build`. If you can use the fleet (GitHub's computers): `node scripts/fleet.cjs SEEING --checks changed --shards 6 -- "npm run typecheck" "npm run lint" "npm run build && node Temp/check-build-trace.cjs"`.
- Layers off is `main`'s picture, cell for cell: `node Temp/SPLIT-OMEGA/same-sky.cjs origin/main . --jobs 3`.
- Drives, in a real browser: `node Temp/run-mock-drive.cjs scripts/drive-seen-in.cjs`, and the same with `scripts/drive-settings-sheet.cjs`. They were run on the fleet with `--os windows`.

## Red on plain main, or not judged
| What | What is known |
|---|---|
| `check-cyclical-dive` | Its speed limits go red on GitHub's computers, and it STOPS at the first, so what follows is never run. Run it with `CYCLICAL_SPEED=off`: with NATURAL it then passes to the end |
| `check-starfieldplus-grand` | Red on plain `main` when last run at home |
| The fleet does not judge | `check-cyclical-dive`, `check-build-trace`, `check-cyclical-true-colour`, `check-floating-player`, `check-omega-rolls`, `check-starfieldplus-grand`, `check-starfieldplus-omega`: name them in a command of their own if you need them |
| `drive-settings-sheet` | GREEN on plain `main` (run 51092311965). Red on branch 3 is branch 3's to explain |

Anything else red is yours.

## Looking at the pictures
```
npm i --no-save sharp     # only if it is missing
node Temp/SEEING/many.cjs natural,gases,heat,weight web,galaxy,nebula,star,system,orbit,ground,giant,dwarf,heart
```
They land in `Temp/shots`, and `many.png` has them all: a row a place, a column a layer. Look at them yourself before you report. What is right:
- **GASES:** a bare world is plain grey (it has no glowing gas); a nebula has teal inside gold.
- **HEAT:** suns behind dust come out; cool worlds glow deep red by their own warmth.
- **WEIGHT:** nothing glows. The web is fine branching lines, violet to gold; a galaxy and a sun are flat steps of tone with dotted edges, nearly round and wider than their light.

Put the ones for Luke in `docs/lanes/seeing/`, as small JPGs, and name them in your report.

`node Temp/SEEING/time.cjs weight 2 4` compares the time of a picture with and without a layer, in turns on one machine (`gases`, `heat`; 4 or 6 is the DOT SIZE).

## Not yours
- **Speed on Luke's laptop**, the slowest machine it must run well on, at DOT SIZE up to 6: the coordinator times it. Nothing here has been measured on it. Never call the speed settled.
- Landing on `main`, the live site, and anything Luke is asked.

## Report
For each branch: its tip, each check and drive with its result, what is not proved, the pictures' paths, and the web's speed in WEIGHT.
