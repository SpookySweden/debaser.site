/* For the largest cloud before you, picture by picture: what is shown of it, what lies ready, and what keeps that from being taken (`takeReady` in live.ts). Loaded by the film: nebula-body/film.cjs whynot=1 stills=... */
module.exports = [
  ['starfieldplus/nebula/live.ts', '  takeReady(clouds, round, now);\n', '  LAST = now;\n  takeReady(clouds, round, now);\n'],
  ['starfieldplus/nebula/live.ts', 'let restTill = 0;', `let restTill = 0;
let LAST: Now | null = null;
export const SAY = (): string => {
  if (held === null || LAST === null) return '';
  const now = LAST, q = [...held.clouds.values()].filter((c) => c.view.here && c.ahead).sort((a, b) => b.cells * (holdsGoal(b) ? 9 : 1) - a.cells * (holdsGoal(a) ? 9 : 1))[0];
  if (q === undefined) return 'no cloud';
  const v = q.view, cos = (s: Shot): string => ((s.x * q.e.x + s.y * q.e.y + s.z * q.e.z) / Math.max(1e-6, Math.hypot(s.x, s.y, s.z) * Math.hypot(q.e.x, q.e.y, q.e.z))).toFixed(2);
  const of = (s: Shot | null): string => (s === null ? 'none' : 'far' + Math.hypot(s.x, s.y, s.z).toFixed(1) + ' cos' + cos(s) + ' d' + s.dots + ' fine' + s.fine + ' word' + Number(s.word === wordOf(v, now)) + ' faces' + Number(faces(q, s)) + ' made' + Number(asMade(q, s)) + ' bent' + Number(bent(q, s)));
  return q.stood.name + ' off' + q.off.toFixed(2) + ' c' + q.cells.toFixed(0) + ' goal' + Number(holdsGoal(q)) + ' rolling' + Number(rolling(now)) + ' nears' + Number(held.nears) + ' risen' + v.risen.toFixed(2) + ' swapped' + v.swapped.toFixed(2) + ' asked' + Number(v.asked) + ' | SHOWN ' + of(v.shown?.a ?? null) + ' | OLD ' + of(v.old?.a ?? null) + ' | WAITS ' + of(v.waits) + ' | SKY here' + Number(held.round.here) + ' risen' + held.round.risen.toFixed(2) + ' swapped' + held.round.swapped.toFixed(2) + ' asked' + Number(held.round.asked) + (held.round.shown === null ? ' none' : ' made ' + (Math.hypot(held.round.shown.a.x - now.camera.x, held.round.shown.a.y - now.camera.y, held.round.shown.a.z - now.camera.z) / q.stood.size).toFixed(2) + ' away d' + held.round.shown.a.dots + ' of ' + held.round.shown.a.names.length) + ' members' + held.round.members.length + ' home' + Number(homeReady(now) !== null) + ' | READY(' + whichNow(q) + ') ' + v.ready.map(of).join(' ; ');
};`]];
