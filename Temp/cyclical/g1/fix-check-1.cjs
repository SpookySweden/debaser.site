const fs = require('fs');
const f = require('path').join(__dirname, '..', '..', 'check-cyclical-g1-hooks.cjs');
let s = fs.readFileSync(f, 'utf8');
const rep = (a, b) => { if (s.split(a).length !== 2) throw new Error(a.slice(0, 70)); s = s.replace(a, () => b); };
rep("/** Into the spiral with the gear as given, visiting sun `k`, arrived, then out at `p` of the roll (0: arrived, 1: the far end). */\nfunction visitAt(gear, k, p) {",
  "/**\n * Into the spiral with the gear as given, visiting sun `k`, arrived, then out at `p` of the gear off's roll (0: arrived, 1: the far\n * end): `same` 'galaxy', as far from the sun in the galaxy as the gear off is (STARS times the zoom in its ruler, as\n * check-omega-stretch claim 16); 'system', the same zoom, the system as it looks with the gear off.\n */\nfunction visitAt(gear, k, p, same = 'galaxy') {");
rep("  const most = ST.zoomMost(galaxy, galaxy.visit, gv());\n  const z = ST.ZOOM_SYSTEM * (most / ST.ZOOM_SYSTEM) ** p;",
  "  const by = gear ? G : 1;\n  const most = ST.zoomMost(galaxy, galaxy.visit, gv()) / by;\n  const z = ST.ZOOM_SYSTEM * (most / ST.ZOOM_SYSTEM) ** p * (same === 'galaxy' ? by : 1);");
rep("  const before = galaxy.outer.p;\n", "  const before = galaxy.outer.p;\n  const where = { x: to.x, y: to.y };\n");
rep("  const jump = Math.abs(galaxy.outer.p - before);\n", "  const after = galaxy.outer.p;\n");
rep("  return { gear, ruled, took, j: to.k, followed, jump, drift,", "  return { gear, ruled, took, j: to.k, where, followed, before, after, drift,");
rep("ok(p0.jump < 0.02 && p1.jump < 0.02, `1. the roll does not jump at the pick (off ${p0.jump.toFixed(4)}, on ${p1.jump.toFixed(4)})`);",
  "ok(p0.before > 0.05 && Math.abs(p1.before - p0.before) < 0.01 && Math.abs(p1.after - p0.after) < 0.01, `1. the roll before the pick and just after it is the gear off's (off ${p0.before.toFixed(4)} then ${p0.after.toFixed(4)}, on ${p1.before.toFixed(4)} then ${p1.after.toFixed(4)})`);");
rep("  const galaxy = visitAt(gear, K0, 0.02);", "  const galaxy = visitAt(gear, K0, 0.02, 'system');");
rep("function ruler(gear, p) {\n  visitAt(gear, K0, p);", "function ruler(gear, p) {\n  visitAt(gear, K0, p, p === 0 ? 'system' : 'galaxy');");
fs.writeFileSync(f, s);
console.log('ok');
