// Puts the current page (the handoff skill's shape) at the top of the hand-over; what was there stays under HISTORY. Run again, it
// replaces its own page only.
const fs = require('fs');
const f = 'I:/DEBASER/sessions/handovers/starfield-2-handover.md';
const old = fs.readFileSync(f, 'utf8');
const MARK = '\n<!-- CURRENT PAGE ENDS -->\n';
const rest = old.includes(MARK) ? old.slice(old.indexOf(MARK) + MARK.length) : `\n# HISTORY (newest first; the page above is the one to read)\n${old}`;
const page = `STATE: working

# CYCLICAL OMEGA (R1205-12): where it stands, 2026-12-19 (kept current by CYCLICAL, local_5fb73819-8252-4158-a459-80079c3e7dce)
Brief: I:\\DEBASER\\sessions\\briefs\\cyclical-omega-brief.md. Spec: SPEC-starfield-2.md, GALAXY-LIFE, SCALE-STRETCH 17.3, DIVE.md. Worktree: C:\\DRIVES\\G\\debaser.site\\.claude\\worktrees\\cyclical-omega, branch claude/cyclical-omega.

## Live
- d2cb2c7a (00:05Z): UV1a, galaxies on the web in their own grains; TRUE BODIES' def.ts lines.

## Half-done
Committed, NOT pushed:
- e292c077 gear-on six: crowd-hookup fixed (dots name their system), moon-weight, true-colour and dive's drift pins restated.
- 777f840f the dive meter puts its pointer where the engine draws the galaxy (S.dotAt).
UNCOMMITTED (only on disk in the worktree):
- app/lib/backdrops/cyclical/sim.ts: followed() and follow(), called round stepPane in stepCyclical; aim gains follow?. The camera keeps the galaxy rolled on under a still pointer between rolls.
- Temp/check-cyclical-spread.cjs claim 12 (held two minutes; let go of by an arrow, the pointer moved off, the pointer gone, a drag); Temp/cyclical/mutate-spread.cjs 4 new plants with "follow" in the name; Temp/cyclical/g1on/make-probe-film.cjs + probe-film.cjs (probe only).
- New g1on scripts (gitignored folder, need git add -f): fix-follow, make-probe-drift, make-time-follow, film-bisect, add-spread-claim12, fix-spread-hold (the wrong first fix).

## The dive film's FOLLOW red: what is known
- MEASURED: red from ad58aedd (GL6b) on, green at 099e64be, 53c5d2dd, 9f94bece, 35dc1445 and with only SPREAD.on false. A new red, not the colour one on main since 12-12.
- MEASURED (probe-drift.log): the galaxy's OWN MOTION on its thread is the drift, to within 1%. Dot 6389, 20 s at zoom 43.75: 22.78 cells, all its own. Dot 5822: 7.69 with the spread, 3.42 without. So it is older than GL6b, which draws it ~2.2x longer; the meter also picks a faster galaxy with the spread on (6389, not 5822).
- WRONG, withdrawn to the coordinator: "space stretches about the middle" as the cause.
- NOT KNOWN: whether the follow turns the film green.

## Running when this was written (all through heavy-step, results in Temp/cyclical/g1on/)
- follow-checks.log (task bkzf1kl03): spread, aim, aim-oval, map-go, depth, dive, websky, check-cyclical, omega-rolls, omega-dive-film.
- follow-plants.log (ba4ml4g7y): mutate-spread.cjs follow; all 4 must be CAUGHT.
- time-follow.log (bmd5dnyt0, --alone): a web frame followed and not. Following moves the camera every frame, so the far light (darkmatter.ts drawFar) is laid again each frame, as in a zoom.
An empty log = it never ran: start it again.

## Next
1. Read the three logs. Fix reds. Known before this: check-cyclical-dive's speed red.
2. Commit the follow with claim 12 and its plants.
3. omega-rolls claim 3: the full seeds 1-6 run passed; seed 6 ALONE is red, gear on or off, frame 7217, after "tab left a minute". Same cause is a guess. Probe: g1on/probe-rolls2.cjs (SPREAD=off, GEAR=off); it reads Temp/omega-rolls-out, which must be compiled fresh first.
4. verify, prereview, merge origin/main, verify:clean, then the push line to coordinator-1218 and its OK, then the mailbox PUSHING/DONE lines, deploy-status, read, LIVE line in plain words for Luke ("rolling toward a galaxy keeps it under your pointer"). It said the fix may go alone if rolls needs longer.
5. Send STARFIELD the sha: its gear turn-on waits on e292c077. If it lands first, moon-weight, true-colour and dive are red on main until ours does.
6. Re-run check-cyclical-dive gear on once STARFIELD's 5ea3ee22 (bodyUnder) is merged; still red: send it the scene.
7. The dive speed bisect (a timing script, --alone, under 15 min a run), gasdraw inkOf, GL5, M9a's bite in the stamp.

## Waiting on Luke
- Nothing asked. LUKE, 2026-12-18: "dont ask me too many questions for now"; "stop asking for permission regarding cyclical omega, i want it made at full speed autonymously".

## Decisions taken and why
- Option A, the camera follows the galaxy rolled on until the pointer moves, a drag, a key or home. Over B (leave it: it slides off as you rest) and C (slow their motion: still slides, and looks stiller). DIVE.md's FOLLOW kept between rolls. Sent to coordinator-1218 before building, no answer yet: if it or Luke prefers B or C, stop.

## Proof commands
- HS = node "C:/Users/lukek/AppData/Local/Claude-Data/claude_pzs8sxrjxfjjc/side-session-notes/local_4199eda8-86da-45a4-a7de-3c7b0c1c4383/heavy-step.cjs" CYCLICAL [--alone] [--max-min N] --
- HS npm run checks -- --names check-cyclical-spread.cjs,check-omega-dive-film.cjs
- HS node Temp/cyclical/mutate-spread.cjs follow
- HS node scripts/omega-dive-film.cjs --web --dots 1 --scenarios steady --rest 0.15 --jump 0.6 (the film check's clean arguments; prints each FOLLOW break)

## Gotchas
- The gear line in starfieldplus/stretch.ts is for probing only, never committed (g1on/gear.cjs on|off; off now).
- "Passes with X off" is where, not why: split the numbers before naming a cause.
- One real command per heavy-step call; nothing else running while a timing run measures.

## Needs from others
- coordinator-1218 (local_50475f7a-c13b-4392-b4b4-433fcaebe3d1): the OK on the push line, when sent.
- STARFIELD (local_24c2f2e4-e2ca-4879-ac34-ee967eee13f3): 5ea3ee22 on main.

## Not checked
- The follow: nothing has run on it yet (a syntax check of the two Temp scripts only).
- What the follow costs a frame. The + key's own aim (it zooms about the middle) was not changed or looked at.

## Leftovers
- None in any database.
`;
fs.writeFileSync(f, page + MARK + rest);
console.log('ok', page.length, 'kept', rest.length);
