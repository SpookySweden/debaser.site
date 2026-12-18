// The review (code-reviewer, 2026-12-18): a crash flight must not take or let go an attend someone else set (edit-live holds
// a system through the same ruler.attend). goAttend claims the ruler only when no one holds it; the comet with the gear on and
// not drawn reads null (its projected place would mix the ruler's numbers with the galaxy's). The check gains the cases.
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..', '..');
const edit = (file, pairs) => {
  const f = path.join(ROOT, file);
  const raw = fs.readFileSync(f, 'utf8');
  const crlf = raw.includes('\r\n');
  let s = raw.replace(/\r\n/g, '\n');
  for (const [a, b] of pairs) {
    if (s.split(a).length !== 2) throw new Error(`${file}: ${a.slice(0, 80)}`);
    s = s.replace(a, () => b);
  }
  fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
};
edit('app/lib/backdrops/cyclical/dive.ts', [
  ["  const k = c.who.some((w) => w[0] === 'f') ? c.system : -1;\n  GO_RULER.set(galaxy, k);\n  attendTo(galaxy, k);\n}",
    "  GO_RULER.delete(galaxy);\n  const k = c.who.some((w) => w[0] === 'f') ? c.system : -1;\n  // (Only when no one else holds the ruler: EDIT's held system attends through the same slot, and keeps it.)\n  if (k < 0 || galaxy.ruler.attend >= 0) return;\n  GO_RULER.set(galaxy, k);\n  attendTo(galaxy, k);\n}"],
]);
edit('app/lib/backdrops/cyclical/fated-live.ts', [
  ["at: sky.geared?.() === true && !Number.isNaN(g.body.sx) ? { x: g.body.sx, y: g.body.sy } : seenOf(g.body, camera, w, h)",
    "at: sky.geared?.() === true ? (Number.isNaN(g.body.sx) ? null : { x: g.body.sx, y: g.body.sy }) : seenOf(g.body, camera, w, h)"],
]);
edit('Temp/check-cyclical-g1-hooks.cjs', [
  ['function crash(gear, free) {\n  SR.gearStars(gear);\n  O.dive(state, dot, v, env);\n  const galaxy = state.galaxy;\n  // (A dive arrives following the middle: out in the drift is with no visit.)\n  ST.leaveVisit(galaxy);\n  step(10);\n  const k = K0;',
    "/** `held`: a system someone else (EDIT) attends to before the flight. */\nfunction crash(gear, free, held = -1) {\n  SR.gearStars(gear);\n  O.dive(state, dot, v, env);\n  const galaxy = state.galaxy;\n  // (A dive arrives following the middle: out in the drift is with no visit.)\n  ST.leaveVisit(galaxy);\n  step(10);\n  if (held >= 0) ST.attendTo(galaxy, held);\n  const k = K0;"],
  ["  return { gear, free, ruledBefore, going, during, after: { attend: galaxy.ruler.attend, of: galaxy.ruler.of, go: state.go !== undefined }, visit: galaxy.visit !== null };\n}",
    "  const out = { gear, free, held, ruledBefore, going, during, after: { attend: galaxy.ruler.attend, of: galaxy.ruler.of, go: state.go !== undefined }, visit: galaxy.visit !== null };\n  if (held >= 0) ST.attendTo(galaxy, -1);\n  return out;\n}"],
  ["ok(cs.going && cs.during.attend === -1 && cs.during.of === -1, `5. a crash of two suns stays in the galaxy's numbers (attended ${cs.during.attend}, ruler ${cs.during.of})`);\n",
    "ok(cs.going && cs.during.attend === -1 && cs.during.of === -1, `5. a crash of two suns stays in the galaxy's numbers (attended ${cs.during.attend}, ruler ${cs.during.of})`);\n" +
    "// Someone else's attend (EDIT holding a system) is neither taken nor let go by a flight.\n" +
    "const OTHER = (K0 + 7) % 40;\n" +
    "const hs = crash(true, false, OTHER);\n" +
    "const ho = crash(true, true, OTHER);\n" +
    "const hk = crash(true, true, K0);\n" +
    "say(`crash with an attend held: suns ${JSON.stringify(hs)}; free elsewhere ${JSON.stringify(ho)}; free in it ${JSON.stringify(hk)}`);\n" +
    "ok(hs.going && hs.during.attend === OTHER && hs.after.attend === OTHER, `5. EDIT's attend: a crash of suns leaves it as it is (${hs.during.attend}, ${hs.after.attend} of ${OTHER})`);\n" +
    "ok(ho.going && ho.during.attend === OTHER && ho.after.attend === OTHER, `5. and a crash of free bodies in another system does not take it (${ho.during.attend}, ${ho.after.attend} of ${OTHER})`);\n" +
    "ok(hk.going && hk.during.attend === K0 && hk.after.attend === K0 && hk.after.of === K0, `5. and one in the very system it holds does not let it go when it ends (${hk.during.attend}, ${hk.after.attend}, ruler ${hk.after.of})`);\n"],
]);
edit('Temp/check-cyclical-g1-fated.cjs', [
  ["  if (how === 'on') ok(comet !== null && near(comet.at, { x: 41, y: 23 }), `6. THE COMET with the gear on: where the galaxy draws it (${JSON.stringify(comet?.at)})`);",
    "  if (how === 'on') {\n    ok(comet !== null && near(comet.at, { x: 41, y: 23 }), `6. THE COMET with the gear on: where the galaxy draws it (${JSON.stringify(comet?.at)})`);\n    body.sx = Number.NaN;\n    const hidden = L.fatedSeen(w.live, w.sky, camera, W, H).comet;\n    ok(hidden !== null && hidden.at === null && hidden.drawn === null, `6. and not drawn: nowhere on the screen (${JSON.stringify(hidden?.at)})`);\n  }"],
]);
// The plants: an attend taken from EDIT, and one let go that was EDIT's.
edit('Temp/cyclical/g1/mutate-g1.cjs', [
  ["const only = process.argv[2];",
    "PLANTS['a flight takes the held attend'] = [D, '  if (k < 0 || galaxy.ruler.attend >= 0) return;', '  if (k < 0) return;'];\nPLANTS['a crash of suns clears the attend'] = [D, '  if (k < 0 || galaxy.ruler.attend >= 0) return;', '  if (k < 0) { attendTo(galaxy, -1); return; }\\n  if (galaxy.ruler.attend >= 0) return;'];\nPLANTS['a flight lets go an attend it never took'] = [D, '  if (k < 0 || galaxy.ruler.attend >= 0) return;\\n  GO_RULER.set(galaxy, k);', '  GO_RULER.set(galaxy, k);\\n  if (k < 0 || galaxy.ruler.attend >= 0) return;'];\nconst only = process.argv[2];"],
]);
console.log('ok');
