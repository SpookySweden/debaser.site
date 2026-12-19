// The current page of the hand-over, rewritten in full; what is under the mark (HISTORY) is kept. Both copies.
const fs = require('fs');
const f = 'I:/DEBASER/sessions/handovers/starfield-2-handover.md';
const old = fs.readFileSync(f, 'utf8');
const MARK = '\n<!-- CURRENT PAGE ENDS -->\n';
if (old.split(MARK).length !== 2) throw new Error('no mark');
const page = `STATE: working

# CYCLICAL OMEGA (R1205-12): where it stands, 2026-12-19 (kept current by CYCLICAL, local_5fb73819-8252-4158-a459-80079c3e7dce)
Brief: I:\\DEBASER\\sessions\\briefs\\cyclical-omega-brief.md. Spec: SPEC-starfield-2.md, GALAXY-LIFE, SCALE-STRETCH 17.3, DIVE.md. Worktree: C:\\DRIVES\\G\\debaser.site\\.claude\\worktrees\\cyclical-omega, branch claude/cyclical-omega.

## Live
- d2cb2c7a (00:05Z): UV1a, galaxies on the web in their own grains; TRUE BODIES' def.ts lines.

## Half-done: ONE PUSH, all committed, NOT on main (branch at 42977c33 = origin/main 9e189817 merged in; that merge commit itself is not backed up to origin yet)
- e292c077 STARFIELD's gear-on reds (crowd dots name their system; moon-weight, true-colour, dive pins). STARFIELD's turn-on WAITS on this sha.
- 777f840f the dive meter places its pointer by S.dotAt.
- fdbb238c THE FOLLOW: sim.ts followed()/follow() round stepPane; check-cyclical-spread claim 12; 6 plants; the dive meter's sentHome rule.

## Why the dive film was red (measured; my first cause, "space stretches about the middle", was a guess and wrong)
1. The galaxy's own motion on its thread (older than GL6b, which draws it ~2.2x longer): the follow fixes it, 0.00 cells off in the samples up to frame 783.
2. Rolled all the way out the view goes home at zoom 1/k, which draws that galaxy 30 cells off (29.92 before any roll too): by design, so the meter asks nothing more from there (sentHome).

## Proven for the follow
- coordinator-1218's three, each caught by its own claim: ONE no jump on release, TWO only the one galaxy followed (plant judged by claim 12 alone), THREE two still minutes, spread on and off. 6 of 6 plants.
- Film check green with its planted faults; the new meter on 777f840f (no follow) still red from frame 290, 399 breaks.
- Green before the merge of main: aim, aim-oval, map-go, depth, websky, check-cyclical, omega-rolls, spread.
- Cost, SERVER alone, 640x360: zoom 4 median 3.50 -> 4.10 ms, 95th 5.66 -> 7.36; zoom 35 4.50 -> 4.53, 95th 5.45 -> 6.10.

## Open: the dive check's speed red is REAL alone (PC): pull-back's end median 11.38 / 95th 17.26 vs 8 / 12
Main was red on this check too, but that does not show the follow adds nothing. ab-dive decides.

## Running when this was written (Temp/cyclical/g1on/)
- ab-dive.log (task bg63sm3os, --alone): the check's own times, main, mine, mine, main ("AB" lines). Start nothing heavy until it is in. Maker: make-ab-dive.cjs (ab-dive.cjs carries main's files: do not commit it).
- vclean-follow.log (bqycaooig): verify:clean of 42977c33.
- code-reviewer agent on the diff (aim/cam/glide/drag, SANDBOX, panes, dive, new cycle, + key, hidden tab). Its report is evidence to check.

## Next
1. Read ab-dive: same on both = main's own red, both sets of numbers in the push line; mine slower = fix first.
2. Read the review; check each point in the code; fix what is real (with a claim), then verify:clean again.
3. checks:changed once (not run yet; the merge brought starfieldplus/sim.ts changes).
4. Push line to coordinator-1218, WAIT for its OK. Say in it: the two causes, the restated meter rule, the cost, the speed numbers, the review's verdict, and C: on SERVER at 11.5 GB free (heavy-step --tidy deletes files: its call, not run).
5. After the OK: mailbox last line DONE? then PUSHING (time from date -u), push, DONE, sha to STARFIELD, deploy-status, read, LIVE line for Luke in plain words, ending: "If you'd rather they drift under your pointer, say so."
6. Then: omega-rolls claim 3 with seed 6 ALONE (frame 7217, after "tab left a minute", gear on or off): unexplained; probe g1on/probe-rolls2.cjs (SPREAD=off, GEAR=off) reads Temp/omega-rolls-out, compile it fresh first.
7. check-cyclical-dive gear on once STARFIELD's 5ea3ee22 (bodyUnder) is on main; the dive speed bisect; gasdraw inkOf; GL5; M9a's bite in the stamp.

## Waiting on Luke
- Nothing asked. LUKE, 2026-12-18: "dont ask me too many questions for now"; "stop asking for permission regarding cyclical omega, i want it made at full speed autonymously".

## Decisions taken and why
- Option A. coordinator-1218, 12-19: "Build A, the follow". B (leave it) and C (slow their motion) not built.
- The meter's rule restated rather than the home view changed: the coordinator named rolling all the way out as a release.

## Proof commands
- HS = node "C:/Users/lukek/AppData/Local/Claude-Data/claude_pzs8sxrjxfjjc/side-session-notes/local_4199eda8-86da-45a4-a7de-3c7b0c1c4383/heavy-step.cjs" CYCLICAL [--alone] [--max-min N] --
- HS npm run checks -- --names check-cyclical-spread.cjs,check-omega-dive-film.cjs
- HS node Temp/cyclical/mutate-spread.cjs follow
- HS node Temp/cyclical/g1on/film-why.cjs (the film meter's full output; runs on the PC)

## Gotchas
- The gear line in starfieldplus/stretch.ts is for probing only, never committed (g1on/gear.cjs on|off; off now).
- "Passes with X off" is where, not why: split the numbers before naming a cause.
- A plant caught by another claim proves nothing of its own: read the reason.
- The wrapper's exit code 0 hides the step's: read the "exit" line.
- One real command per heavy-step call; nothing else running while a timing run measures.

## Needs from others
- coordinator-1218 (local_50475f7a-c13b-4392-b4b4-433fcaebe3d1): the OK on the push line, when sent.
- STARFIELD (local_24c2f2e4-e2ca-4879-ac34-ee967eee13f3): 5ea3ee22 on main.

## Not checked
- The follow in a browser on the page. The + key's own aim. Anything since main was merged in.

## Leftovers
- None in any database.
`;
fs.writeFileSync(f, page + MARK + old.slice(old.indexOf(MARK) + MARK.length));
fs.copyFileSync(f, 'C:/Users/lukek/AppData/Local/Claude-Data/claude_pzs8sxrjxfjjc/side-session-notes/local_df205571-0b9a-47b8-bb05-cd17ef24939e/starfield-2-handover.md');
console.log('ok');
