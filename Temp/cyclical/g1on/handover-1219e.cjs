// The film's red explained, the follow's results so far (exact-once; both copies).
const fs = require('fs');
const f = 'I:/DEBASER/sessions/handovers/starfield-2-handover.md';
let s = fs.readFileSync(f, 'utf8');
const rep = (a, b) => {
  if (s.split(a).length !== 2) throw new Error(`no fit: ${a.slice(0, 60)}`);
  s = s.replace(a, () => b);
};
rep('- NOT KNOWN: whether the follow turns the film green.', `- MEASURED with the follow in (g1on/film-why.log, probe-home.log): breaks 851 -> 452, the first at frame 784 instead of 290. The galaxy is 0.00 cells off in the samples up to frame 783; all 452 left come once the view is rolled all the way out and SENT HOME, where the home view draws it 30 cells off (29.92 at frame 0 too, before any roll). So TWO causes: its own motion (the follow fixes it) and home at zoom 1/k since GL6b (by design; coordinator-1218 named rolling all the way out as a release).
- So the meter's rule is restated (scripts/omega-dive-film.cjs sentHome): FOLLOW asks nothing more once the engine's own camera is sent home AND home has the galaxy over the limit off. UNCOMMITTED. Its header's rule text still needs a line saying so.`);
rep('## Running when this was written', `## Results so far (2026-12-19, follow in, uncommitted)
- GREEN: spread (claim 12 as rewritten), aim, aim-oval, map-go, depth, websky, check-cyclical, omega-rolls (seeds 1-6).
- Plants: 5 of 6 caught by claim 12 itself; "freezes every galaxy" was caught by an OLDER claim, so mutate-spread.cjs now judges it by claim 12 alone (freeze-plant2.log).
- Cost, SERVER alone, 640x360 (time-follow.log): zoom 4 median 3.50 -> 4.10 ms, 95th 5.66 -> 7.36; zoom 35 4.50 -> 4.53, 95th 5.45 -> 6.10.
- RED: check-cyclical-dive, speed only (median 16.79 / 95th 22.69 vs 17 / 22, with other work beside it); needs its --alone run.
- Waiting: film-check2.log (film + spread), freeze-plant2.log, film-nofollow.log (the new meter on 777f840f, which has no follow: MUST be red before home, else the restated rule is too lenient).

## Older list: running when this was written`);
fs.writeFileSync(f, s);
fs.copyFileSync(f, 'C:/Users/lukek/AppData/Local/Claude-Data/claude_pzs8sxrjxfjjc/side-session-notes/local_df205571-0b9a-47b8-bb05-cd17ef24939e/starfield-2-handover.md');
console.log('ok');
