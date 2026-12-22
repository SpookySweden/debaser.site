# Lost pieces: work on old branches that main doesn't have

STATE: done for every branch on origin. The branches that were never pushed are not covered (see "Not on origin").
Compared against `main` at 9526502e (2026-12-22 09:32Z). By reading only: no code changed, no check or page run.

## The short answer
- **Old branches on origin hold almost nothing lost.** 31 branches in scope: 1 small visible fix is missing (row 1), 3 hold
  maths main could still use (rows 6, 7, 9), the rest is landed, overtaken, or whole inside a lane being built today.
- **More is waiting inside `main` itself**, written and checked but not wired or switched off (rows 2 to 5 and 8). Those are
  on no branch, so a branch search alone would miss them.
- **About half the branches named in the brief are not on origin.** If a finished piece is still lost, it is most likely there.

## LOST or waiting, best value for the least work first
Sizes are my estimates for one lane, its proof included. "Proved" is what the piece's own report or check says; I ran none.

| # | What Luke would see | Where it is | Size | Proved? |
|---|---|---|---|---|
| 1 | Opening the profile of someone you blocked never starts their song, not even for a moment | branch `claude/cloud-quick-pilot` | minutes | partly |
| 2 | In a galaxy, a click marks a sun; each roll of the wheel turns you to it, then takes you there, and rolling back retraces the way | main, unwired | hours | maths only |
| 3 | Map lines between a galaxy's suns, and words such as `2 LANES AWAY` | main, `CHART.on` false | hours, then his look | words and planner yes, picture no |
| 4 | A wandering sun passes a system, or is caught and held for a while | main, `BRIEF.pass` and `.caught` false | hours to a day | the dealing yes, the playing isn't built |
| 5 | THROW A GALAXY: a second galaxy's stars thrown into this one | main, unwired | a day or more | maths only |
| 6 | Grey veils of rain under a planet's storms | branch `claude/omega-api-clouds` | hours | maths only |
| 7 | The small time line (`1 S = ...`) slides from the universe's rate to the galaxy's as you dive, instead of switching | branch `claude/omega-api-rate` | under an hour | maths only |
| 8 | At the cycle's opening, the borders between colours scatter into dots instead of running straight | main, `SEAMS.blur` false | minutes, then his look | not found |
| 9 | More loose bodies at once in a galaxy, on a fast graphics card | branch `claude/omega-api-scale` | hours | yes, and ruled out for now |

### 1. A blocked person's song (LOST)
- Main holds back a blocked owner's LOOK until the block list is read (`app/components/PublicProfileWindow.tsx:186-190`,
  `waiting`), but not the SONG: line 195 asks only `read && !blockedHere`, and `blockedHere` is false until the list arrives.
- The branch (f4dc0b3e, line 189) also asks for the list first. Everything else on it was rebuilt on main on 2026-12-16
  (c875870d, 215ada4d), so take the one condition, not the branch.
- Seen in the code, not reproduced. It needs a browser that already allows sound and a profile read that beats the block list,
  so it is rare. The branch's report ran the song drive (39 of 39) but names no test of this exact case.
- Files: `PublicProfileWindow.tsx`, one new case in `scripts/drive-profile-blocks.cjs`.

### 2. MARK AND GO (its blocker has gone)
- Luke, quoted in `app/lib/backdrops/cyclical/mark-go.ts:4` (no date there): "click to engage, makes it marked, then wheel to
  centre and go towards".
- `docs/STATE.md:307` says it is "on main unwired, waiting for G1". G1, the true distances between stars, is on:
  `starfieldplus/stretch.ts:50` calls `gearStars(true)`, live 2026-12-19 in f3dbc642. Nothing imports `mark-go.ts`, and no open
  lane touches it.
- To settle first: a click on a sun already follows it and opens its card, so the mark must fit beside that.
- Files: `cyclical/dive.ts`, `starfieldplus/sim.ts`, the readout. Proof so far: 7 claims, 25 plants (`Temp/check-cyclical-markgo.cjs`).

### 3. THE CHART (documented, off)
- The chart is made for every galaxy, its words are wired (`dive.ts:1470`, `:1513`) and its line planner is written
  (`starfieldplus/lanes.ts`). Missing: "M5a part 2", the one call in `starfieldplus/sim.ts` that draws the lines, then `CHART.on`
  (`cyclical/chart.ts:24`).
- `docs/STATE.md:582-583` explains it. I found no words of Luke's about it in the repo. `claude/api1218-m4b` is all landed.

### 4. PASS and CAUGHT
- Luke, 2026-12-12, quoted in `cyclical/fated.ts:19`: "these things may also happen only briefly in the simulation as things
  continue to occur, but i want these things to happen".
- Three were planned. The SPIKE is live; `BRIEF` (`fated.ts:85`) keeps `pass` and `caught` off until "V4b" plays them
  (`docs/STATE.md:610`). `cyclical/spike-play.ts` is the pattern to follow.

### 5. THROW A GALAXY
- Planned in `SPEC-starfield-3.md:286` (push 6). `cyclical/throw.ts` came with `claude/omega-api-gravity2`, which is landed file
  for file; `throwGalaxy` has no caller. (Imports named `throw` elsewhere are the companion's, another file.)
- It works on `nbody.ts`'s own bodies, while a galaxy has room for about 100 to 300 live ones, so it needs a design first. THE
  FOLD (`cyclical/fold.ts`, landed 2026-12-22, dark) now does galaxy meetings another way: decide whether this is still wanted.

### 6. Rain veils (MATHS ONLY, and wanted by the SPEC)
- `SPEC-starfield-terrain.md:131` promises "rain as dithered grey veils under storms"; line 395 still lists it as left to do. No
  file in `starfieldplus/terrain/` draws rain, and neither does `swarm/weather-2`'s diff.
- The branch's `clouds.ts` has `rainAt`. Its clouds were turned down on purpose ("1.7 us a read was too dear for every sample",
  the SPEC's T7 CLOUDS OVERHEAD): main draws clouds its own way (`globe.ts:3115` `cloudAt`, `:3155` `deckAt`). Take the
  rule for where it rains, read through main's cheaper clouds. `lane/eye-worlds` is in `globe.ts` now, so this waits for it.

### 7. The time line's slide (MATHS ONLY)
- `app/components/backdrops/CyclicalReadout.tsx:123` shows `inside.rate ??` the universe's own rate: one or the other. The
  branch's `rate-ladder.ts` (`rateAcross`) blends the two. No words of Luke's asking for it found: a polish.

### 8. The opening's borders (a choice he may never have been given)
- `cyclical/darkmatter.ts:1614`: "Luke chooses (coordinator, 2026-12-12: "a dithered blend across the borders between close
  places")". No doc mentions the switch or an answer. The opening was reworked on 2026-12-18, so look at it before asking.

### 9. Gravity on the graphics card (parked by a ruling)
- `card-forces.ts` is only on `claude/omega-api-scale`. `SPEC-starfield-3.md:781`: wired only if a galaxy's room reaches 400
  bodies on the gaming PC; it stops at about 300, where the card costs 2 to 3 ms more than it saves. **Keep this branch**: the
  SPEC points at it by name.

## Every branch on origin
"Same" is byte for byte; "x of y" counts the branch's added lines found unchanged in main's file of that name.

| Branch | Verdict | Evidence |
|---|---|---|
| `claude/cloud-quick-pilot` | OVERTAKEN, but for row 1 | c875870d, 215ada4d; `lib/moderation/blocked-cache.ts` replaces its `blocked-memory.ts` |
| `claude/omega-api-clouds` | MATHS ONLY (row 6) | `clouds.ts` absent; SPEC says why |
| `claude/omega-api-rate` | MATHS ONLY (row 7) | `rate-ladder.ts` absent, nothing blends the rate |
| `claude/omega-api-scale` | LANDED, but for the card (row 9) | the grid (`live-step.ts`, 193 of 194) and `live-cap.ts`, used by `dive.ts:631` |
| `claude/omega-api-lod` | OVERTAKEN | `lod.ts` absent; `dive.ts:124` keeps its own rungs, `cyclical/prefetch.ts` makes the next galaxy ahead |
| `claude/omega-api-recipe` | OVERTAKEN | `recipe.ts` absent; a galaxy's suns come from its kind (`cyclical/layout.ts:35`: 96, 224, 320), not its dot's mass |
| `claude/omega-api` | LANDED | `governor.ts`, `keep.ts` same, in use |
| `claude/omega-api-prefetch`, `-rewind` | LANDED | same, wired in `dive.ts` |
| `claude/omega-api-gravity2` | LANDED, two pieces unwired | all same; `debris.ts` in use, `throw.ts` is row 5, `sandbox-tools.ts` below |
| `claude/omega-api-aim` | LANDED | `aim-ahead.ts` 180 of 183, used by `aim-path.ts` |
| `claude/omega-api-fate` | LANDED | `fate.ts` 108 of 111, in use |
| `claude/omega-api-livestep` | LANDED | `live-step.ts` 221 of 237, changed since by the grid |
| `claude/omega-api-phase` | LANDED, reworked | `phase-layer.ts` 90 of 113, wired at `dive.ts:387` |
| `claude/omega-api-scenes` | LANDED | `scenes.ts` 234 of 245; the SCENES key (SPEC-starfield-3, push 7) |
| `claude/omega-api-edit`, `claude/cloud-omega-edit` | LANDED | `edit-model.ts` 759 of 782; the card's step keys now move by a tenth |
| `claude/omega-api-rivers` | LANDED | `terrain/rivers.ts` 442 of 455, used by `tiles.ts` |
| `claude/omega-api-subrivers` | LANDED, read another way | `terrain/subrivers.ts` 310 of 438, used by `tiles.ts`; the SPEC's T7 SMALL STREAMS |
| `claude/omega-api-rayspeed` | LANDED | `terrain/raycast.ts` 410 of 411, used by `globe.ts` |
| `claude/omega-api-raycast` | OVERTAKEN | by `rayspeed`, the same file made faster |
| `claude/api1218-m4b` | LANDED | `chart.ts` 18 of 18, `structure.ts` 2 of 2 |
| `backup/starfield-g0-wip` | LANDED, finished | `stretch.ts` 65 of 69; G0 is live |
| `claude/true-sizes-on` | IN WORK | every commit is in `lane/planets` and `lane/split-omega` |
| `swarm/home-keys` | IN WORK | every commit is in `lane/home-keys` |
| `swarm/shelves-2` | IN WORK | every commit is in `lane/shelves` |
| `feature/tag-station`, `-v2` | LANDED | now DISCOVER, `app/discover/page.tsx`; `/tag-station` redirects there |
| `feature/discover-recommending` | LANDED, part retired | presets, `WebPickedList.tsx`; its RECOMMEND key retired on purpose (48520237) |
| `docs/music-window-address` | OVERTAKEN | shares no history with main; its one own change fixes a `/music` line both READMEs have since lost |
| `engine-builds` | not work | the built engine file only; its source d5788da8 is in main |

Already ancestors of main, so nothing to find: `claude/api1213-*` (9), `api1218-bake2`, `cloud-room`, `cyclical-omega`, `sky-flight`,
`sunshine-research-8a2591`, `l1-beacons`.

## Not on origin: these need a session on SERVER
`omega-galaxy-view`, `grand-*`, `api1213-warmth`, `api1213-hush`, `l2-drives-1`, `character-push2-wip`, dark-matter, speed,
`remote-anywhere`, the LEAGUEBOT duo, mount and runes branches, and `kiss-wip`. GitHub's log of the repo lists none of them ever
being pushed, and no deleted branch but `fleet/*`. What main shows from here:
- The kiss is in main (0889b6fa, 2026-11-23). Whether `kiss-wip`'s landing beside the friend is in can only be told from the branch.
- REMOTE from any Wi-Fi: the first two ways are on main; the third, through the site, is documented as half built (`docs/STATE.md`).
- Rune pages are built on main (SPEC-leaguebot-20.md, R1201-36: "Left: nothing").
- Warmth: `skyWarmth` in `app/lib/life/where.ts` has no caller; it may or may not be the same maths.

On SERVER, `git branch --no-merged main` lists them. Pushing them to origin would let a cloud lane finish this list.

## In main, off or uncalled
**Explained by no doc:**
- `SEAMS.blur` (row 8).
- `WELLS.on` (`cyclical/darkmatter.ts:282`): black holes' old rings. Its comment explains it (Luke's "Follow the model", 2026-12-12).
- `GRAIN.on` (`darkmatter.ts:933`): the other look for the dark matter. The comment says decision D11 kept the swirls.
- `unlitOff` (`starfieldplus/sim.ts:3206`): turns the unlit look off; only `Temp/check-omega-unlit-gas.cjs` sets it, a tool for the check.
- `cyclical/sandbox-tools.ts` (on the waiting list "for push 5"): push 5 shipped without it, and STARFIELDPLUS's POWERS
  (`starfieldplus/def.ts`, PRESS) do STAR, PLANET, HOLE, WELL, NOVA and MOVE. OVERTAKEN: its waiting reason is out of date.

**On the waiting list and explained:** `mark-go.ts` (reason out of date, row 2), `lanes.ts` (row 3), `throw.ts` (row 5),
`great-stages.ts` (waits for the drawing of galaxy meetings), `gasdraw.ts` (measured, left out on purpose, STATE:477),
`gpu-gravity.ts`, `octree.ts`, `bake-client.ts` (STATE:481), `visitor-mode.ts` (`lane/visitor-mode` now).

**Off and explained:** `TERRAIN.on` (STARFIELDPLUS stays as it is), `FATE.splitOn` (withdrawn), `ARCADE_KEY_SHOWN` (Luke, 2026-11-14:
"remove the arcade button but dont delete the code"), `fold.ts` and `tide.ts` (dark until his look).

**Uncalled exports:** a rough word search finds 308 in `app/` that no other app file names and their own file doesn't use. I looked into
the ones that read like features, and those were replaced: `seeing/eye-choice.ts` `chooseEye` (by WAY, 5516c1df),
`web/recommendations.ts` (retired), `aquarium/settings-slot.ts` (by the shared background store), `runes/rune-store.ts` `renamePage`
(OPEN a page, change its name, SAVE). `seeing/doors.ts` `mediaOnPage` waits for a later stage and is in STATE. The rest, mostly
small helpers, I did not check one by one.

## Method and limits
- Full history fetched first: the cloud clone is shallow, which makes "is it merged" wrong.
- For each branch: every file it changed since it left main, compared with main's file of that name; then the leftover lines and
  missing files read, and main searched for the same job under other names.
- Left out as asked: `lane/*`, `cloud/*`, `fleet/*`, `swarm/weather-2`.
- "LANDED" means the code is in main and, where I name a caller, used. It does not say the feature works: nothing was run.
- Where a file landed and was reworked later, I read a sample of the lines that differ, not each one.
