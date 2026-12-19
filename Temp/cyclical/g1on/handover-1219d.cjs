// The coordinator's answer on option A, in the hand-over's current page (exact-once; both copies).
const fs = require('fs');
const f = 'I:/DEBASER/sessions/handovers/starfield-2-handover.md';
let s = fs.readFileSync(f, 'utf8');
const rep = (a, b) => {
  if (s.split(a).length !== 2) throw new Error(`no fit: ${a.slice(0, 60)}`);
  s = s.replace(a, () => b);
};
rep('Sent to coordinator-1218 before building, no answer yet: if it or Luke prefers B or C, stop.', `coordinator-1218, 12-19: "Build A, the follow", with three things each claimed with a plant: (1) RELEASE WITHOUT A JUMP (pointer moves, drag, key, rolled all the way out: no snap back), (2) ONLY THE ONE GALAXY (the others keep their own motion), (3) two still minutes, the galaxy within a cell or two, spread on AND off. Push line to it first. The LIVE line for Luke ends with: "If you'd rather they drift under your pointer, say so."`);
rep('claim 12 (held two minutes; let go of by an arrow, the pointer moved off, the pointer gone, a drag); Temp/cyclical/mutate-spread.cjs 4 new plants', 'claim 12, rewritten for those three (ONE, TWO, THREE in its messages; run spread on and off); Temp/cyclical/mutate-spread.cjs 6 new plants');
rep('- follow-plants.log (ba4ml4g7y): mutate-spread.cjs follow; all 4 must be CAUGHT.', '- claim12.log (bcrqv3fgg): the spread check with the rewritten claim 12 (follow-checks.log ran the older claim 12).\n- follow-plants.log (bkojqzc74): mutate-spread.cjs follow; all 6 must be CAUGHT, each for its own claim (read the reason).');
fs.writeFileSync(f, s);
fs.copyFileSync(f, 'C:/Users/lukek/AppData/Local/Claude-Data/claude_pzs8sxrjxfjjc/side-session-notes/local_df205571-0b9a-47b8-bb05-cd17ef24939e/starfield-2-handover.md');
console.log('ok');
