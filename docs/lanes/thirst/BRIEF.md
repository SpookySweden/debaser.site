# THIRST: stripes, gaps and spots where rain falls short
Branch: `claude/thirst`, cut from `claude/who-lives-where` with the newest `main` merged in (from `main` itself, if WHO LIVES WHERE has landed). Behind `GROWN.thirst` (new, in `terrain/grown/thirst.ts`), **off**; it works only where `GROWN.on` is on. Luke, 2026-12-23: "i want a way of terrain gen that accounts for natural structures and biology and ecosytems"; of the ten lands: "i like all". Standing: "artifacts detract from the gains of readability".

**What he will see:** between grass and bare desert no blurred edge but a pattern: green with holes in it, then bands that lie across the slope like the lines of a map, then lone spots, then nothing. Real ones: tiger bush in Niger and Somalia. (Drawn hundreds of times larger than life, as the mountains are, so that it can be read.)

**It waits for no grown land and no paper.** It meets DRIED SEA nowhere (that is on SALT worlds) and LEAF COLOUR nowhere.

Read first, whole: `docs/lanes/who-lives-where/REPORT.md`, `terrain/grown/life.ts`; then on `origin/claude/laughing-tesla-a81b0e`: **`Temp/living-ground/stripes.cjs`** (the law for one place) and `causes.cjs` `thirst` (the older one, in rounds). `stripes.cjs` draws both side by side: look at that picture first.

## The law
Plants help each other close by and rob each other farther off, so where rain falls short a pattern of one wavelength appears. Near its beginning that is a sum of waves. So at places fixed to the ground stand short trains of waves, all of one length (0.0065 radians), running uphill where the ground slopes, any way where it is flat. A place adds up the twenty or so near it. **Rain only moves the line above which it is green.** One place asked alone: no rounds, no margin, no joint, the same from every road.

| Bench, on made-up ground | For one place | In rounds |
|---|---|---|
| Bands across the slope within 25 degrees | 94% | 79% |
| From much rain to little | 78% green with 22 holes ... 24% green with 19 spots | the same order |
| Walked over a cube's edge | 9 quick turns in 85,000 steps, 7 in open ground (my limit was one more: just missed) | needs margins of 48 and a blend |
| Patches under a sixteenth of a wave's square | 0.13% | 0.00% |
| **To the eye, on slopes** | clean bands, as good | clean |
| **To the eye, on flat ground** | **worse: ragged mazes with sharp points and slivers** | clean mazes and round spots |

## Build
1. **The slopes first:** the law as it is, where the broad slope (at `BIOME_FOOTPRINT`, never the drawn sample's) is steep enough for bands. The belt: where GRASS and CRUST are nearly as good as each other in `lives`; its width follows the rain, so it fades out by itself on both sides. Written as kinds that are there: GRASS or SAVANNA for green, the bare kind between. A still, then push.
2. **The flat ground: judge it by eye.** It must come out as clean as the rounds do. Try in this order, a still of each: (a) the pattern read softly (each place the mean of a few within a fifth of a wave), so points and slivers round off; (b) only holes and spots there, no maze: a net of seeds a wave apart, each a round patch growing with the rain (`pan.cjs` `net` has such seeds); (c) **no pattern on flat ground at all**, only the ragged edge that is there now. (c) is a good answer: real bands need a gentle slope too. Don't fall back on the rounds: they need pieces, margins and a blend.
3. **Seen from where:** a stripe under three samples wide is not drawn: from there on the belt is one even kind, as today, by whichever has more of it. It comes in once as one falls, dissolving, and none moves. No crumbs (`tidy`).
4. **Not** on dunes, pans, rock, snow, ice, banks of rivers and lakes, or worlds without life. A river's green ribbon goes before the pattern.

## Prove (each with a planted fault, seen red; about a minute a check)
Off: `main` (or the base branch), cell for cell; STARFIELDPLUS always (`Temp/SPLIT-OMEGA/same-sky.cjs`). All 18 claims of `check-who-lives-where` with this on.
- Bands across the slope within 25 degrees at 85% of places, on real slopes of eight worlds (plant: waves run any way).
- Less rain, less green, all the way; holes on the wet side, spots on the dry (plant: rain turned round).
- Over a cube's edge no more quick turns than in open ground (plant: seeds of one face only; it gave 68 against 7).
- The same place the same, in a helper and on the page, from every road. From orbit to the ground a place outside the belt keeps its kind.
- No crumbs under four samples over what is there without it. Coming down in 4 s and a slow drag: no more ground changes a picture than on the base branch, but for the one coming in.
- `check-terrain-*`, the laws check, `npm run verify`.
- **A fresh clone of the pushed branch, your checks run THERE,** before READY (`git add -f` for new files under `Temp/`). **A build with both switches ON:** `node Temp/switch-on.cjs GROWN.thirst <file>` (on `main` with SHIPPER's next push; till then by hand), `npm run build`, a start, a look, then off again. Say so in the report.

**Time.** Luke's laptop: 16.7 ms a picture at 600 x 323, all in. Nothing is added to a picture; a tile wholly in the belt cost 0.8 ms more on the fleet, one outside it must cost nothing: ask the belt first. Leave a `laptop.cjs` that the coordinator can run there (on, off, `main`; low over a belt, a slow drag, a fall of 3 s).

**Film:** 30 s, `-crf 16`, readable ground, BEFORE beside NEW: down from orbit onto a dry belt with hills, low across it. On the readable ground all greens share one ink, but green against bare ground shows well. Look at it still by still first: slivers, blinking.

## Rules
Read `AGENTS.md`, `.claude/rules/core.md`, `frontend.md`, `art.md`, `docs/omega-files.md`, `SPEC-starfield-terrain.md` first. In what decides land only `+ - * /`, `floor`, `sqrt` and the world's own noise: the bench uses `cos`, `exp` and `atan2`; put small tables or curves in their place. No draw from a world's `random()`. Your own machine for every test, nothing on SERVER; never push `main`; no pull request; no database; no artwork by code (no bushes: only where it is green). Push early and after every step. Red twice on the same thing: stop and report. Don't end your turn while a test still runs. Read `docs/lanes/thirst/FEEDBACK.md` on `main` whenever you push, if it exists.
Report: `docs/lanes/thirst/REPORT.md`, short, with what looks wrong. Last commit's subject starts with exactly **THIRST READY**.

# From the coordinator (2026-12-23)
- `Temp/switch-on.cjs` IS on `main` now: read its head.
- Push your first film or stills as soon as they stand, before the last proofs. Look at every one yourself at full size first.
- Luke's laptop: 16.7 ms a picture for everything at 600x323, DOT SIZE 5; a busy helper slows the page by a third there. Nothing may be worked out per cell per picture that the land could have kept.
- Own machine for every test; never push `main`; no pull request; no database; no artwork by code. Red twice on one thing: last commit STOPPED. Feedback, if any, in this folder's `FEEDBACK.md` on `main`: look whenever you push.
- On flat ground: if none of the three ways out is better than today, no pattern there. Better nothing than something worse. (WHO LIVES WHERE's two missing helpers are being written again on claude/who-lives-where-2: cut from that one if it is READY.)
