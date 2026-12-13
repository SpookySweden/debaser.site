// V4a follow-up for CROWD ONE: BRIEF switched per kind; slots always dealt for all three, the off kinds' given back.
const fs = require('fs');
const f = 'app/lib/backdrops/cyclical/fated.ts';
let s = fs.readFileSync(f, 'utf8');
const r = (a, b) => { if (s.split(a).length !== 2) throw new Error(a.slice(0, 70)); s = s.replace(a, b); };
r(` * V4a: off until V4b (PASS and CAUGHT played, CYCLICAL) and V4c (SPIKE played, CROWD ONE) draw them. Off, every list is the one
 * it always was, to the bit; on, the brief ones take their slots (check-omega-brief turns it on).
 */
export const BRIEF = { on: false };`,
` * V4a: each kind off until it is played: PASS and CAUGHT by V4b (CYCLICAL), SPIKE by V4c (CROWD ONE). The slots are always
 * worked out for all three, and a kind that is off gives its slots back to the old kinds, so turning one on never moves
 * another's slots (V4b and V4c land in either order). All off, every list is the one it always was, to the bit.
 */
export const BRIEF: Record<BriefKind, boolean> = { pass: false, caught: false, spike: false };`);
r(`  const brief = BRIEF.on ? briefSlots(base, count, weighed, stretches, BRIEF_PER_CYCLE[home ? 'home' : kind]) : new Map<number, BriefKind>();`,
`  const brief = BRIEF.pass || BRIEF.caught || BRIEF.spike ? briefSlots(base, count, weighed, stretches, BRIEF_PER_CYCLE[home ? 'home' : kind]) : new Map<number, BriefKind>();
  for (const [slot, which] of brief) if (!BRIEF[which]) brief.delete(slot);`);
fs.writeFileSync(f, s);
let c = fs.readFileSync('Temp/check-omega-brief.cjs', 'utf8');
const rc = (a, b) => { if (c.split(a).length < 2) throw new Error('check: ' + a); c = c.split(a).join(b); };
rc("'off-changes-list': ['const brief = BRIEF.on ?', 'const brief = true ?'],", "'off-changes-list': ['const brief = BRIEF.pass || BRIEF.caught || BRIEF.spike ?', 'const brief = true ?'],\n  // A kind that is off still dealt.\n  'off-kind-dealt': ['  for (const [slot, which] of brief) if (!BRIEF[which]) brief.delete(slot);\\n', ''],");
rc('F.BRIEF.on = false;', "Object.assign(F.BRIEF, { pass: false, caught: false, spike: false });");
rc('F.BRIEF.on = true;', "Object.assign(F.BRIEF, { pass: true, caught: true, spike: true });");
fs.writeFileSync('Temp/check-omega-brief.cjs', c);
console.log('ok');
