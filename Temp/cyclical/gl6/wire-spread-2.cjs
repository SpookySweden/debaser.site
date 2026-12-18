const fs = require('fs');
const f = 'app/lib/backdrops/cyclical/sim.ts';
const raw = fs.readFileSync(f, 'utf8'); const crlf = raw.includes('\r\n'); let s = raw.replace(/\r\n/g, '\n');
let n = 0;
function one(a, b) { const c = s.split(a).length - 1; if (c !== 1) throw new Error(`x${c}: ${a.slice(0, 90)}`); s = s.replace(a, () => b); n++; }
function all(a, b, want) { const c = s.split(a).length - 1; if (c !== want) throw new Error(`want ${want} got ${c}: ${a.slice(0, 90)}`); s = s.split(a).join(b); n++; }
one("import { heartBornOf, seedStage, seedSuns, shownSuns } from './cosmology';", "import { heartBornOf, seedStage, seedSuns, shownSuns, spreadAt } from './cosmology';");
one("bx: number; by: number; lift: number };\n\nexport function viewAt(w: number, h: number, cam: Cam): View {\n  const base = Math.max(w / W, h / H);\n  const s = base * cam.z;",
 "bx: number; by: number; lift: number; k: number };\n\n/** GL6b: the camera's zoom `cam.z` is the size zoom; times `k` (`spreadAt`, the galaxies drawn further apart) it is the place zoom. */\nexport function viewAt(w: number, h: number, cam: Cam, k = 1): View {\n  const base = Math.max(w / W, h / H);\n  // (Zoomed all the way out, 1/k by k is the whole universe: 1, as at POINT B.)\n  const zk = Math.abs(cam.z * k - 1) < 1e-9 ? 1 : cam.z * k;\n  const s = base * zk;");
one("  const free = cam.z !== 1 || cam.x !== HOME_CAM.x", "  const free = zk !== 1 || cam.x !== HOME_CAM.x");
one("  const whole = free && cam.z === 1;", "  const whole = free && zk === 1;");
one("  const g = free ? Math.max(1, Math.round(cam.z)) : 1;", "  const g = free ? Math.max(1, Math.round(zk)) : 1;");
one("bx: px & 3, by: py & 3, lift: cam.lift ?? 0 };\n}", "bx: px & 3, by: py & 3, lift: cam.lift ?? 0, k };\n}\n\n/** GL6b: how much further apart the galaxies are drawn now (`spreadAt`); 1 outside OUT AND BACK. */\nconst spreadOf = (state: CyclicalState): number => spreadAt(state.rails.f);");
one("viewAt(w, h, { x: view.cx, y: view.cy, z });", "viewAt(w, h, { x: view.cx, y: view.cy, z }, view.k);");
one("lowView(env.w, env.h, viewAt(env.w, env.h, camOf(state, 1))));", "lowView(env.w, env.h, viewAt(env.w, env.h, camOf(state, 1), spreadOf(state))));");
one("renderPane(state, pixels, palette, env, pulse, viewAt(env.w, env.h, camOf(state, 1)), true);", "renderPane(state, pixels, palette, env, pulse, viewAt(env.w, env.h, camOf(state, 1), spreadOf(state)), true);");
one("drawMatter(state, pixels, env.w, env.h, viewAt(env.w, env.h, cam), null, skip, cam.z);", "drawMatter(state, pixels, env.w, env.h, viewAt(env.w, env.h, cam, spreadOf(state)), null, skip, cam.z);");
all("viewAt(env.w, env.h, state.root.cam)", "viewAt(env.w, env.h, state.root.cam, spreadOf(state))", 5);
all("viewAt(env.w, env.h, root.cam)", "viewAt(env.w, env.h, root.cam, spreadOf(state))", 3);
one("viewAt(env.w, env.h, state.root.camTo)", "viewAt(env.w, env.h, state.root.camTo, spreadOf(state))");
one("cellToUniverse(viewAt(env.w, env.h, t), px, py);\n  let best = -1;", "cellToUniverse(viewAt(env.w, env.h, t, spreadOf(state)), px, py);\n  let best = -1;");
one("H)) * base * t.z;", "H)) * base * t.z * spreadOf(state);");
// Hole discs keep their size: drawn from the size zoom.
one("  const unvFrame: UniverseFrame = { cycle, rails, s, ox, oy, ws, hs, free, discOf, copiesOf };",
 "  // (GL6b: a hole keeps its size while space spreads, its disc from the size zoom; the frame's callers hand it `s`.)\n  const unvFrame: UniverseFrame = { cycle, rails, s, ox, oy, ws, hs, free, discOf: (mass, at, hh) => discOf(mass, at / low.k, hh), copiesOf };");
all("discOf(rails.holeMass[k], s, h)", "discOf(rails.holeMass[k], s / low.k, h)", 3);
one("      const r = discOf(mass, s, h);", "      const r = discOf(mass, s / low.k, h);");
one("discOf(rails.holeMass[k], low.s, env.h)) return true;", "discOf(rails.holeMass[k], low.s / low.k, env.h)) return true;");
one("Math.max(discOf(mass, low.s, env.h), 1) + 1.5)", "Math.max(discOf(mass, low.s / low.k, env.h), 1) + 1.5)");
one("Math.max(discOf(rails.holeMass[k], low.s, env.h), 1) + 1.5 && d < bestD", "Math.max(discOf(rails.holeMass[k], low.s / low.k, env.h), 1) + 1.5 && d < bestD");
// Readings: home's true distance, and what is in view, through the place zoom.
one("  const halfW = aspect / (2 * base * cam.z);\n  const halfH = 1 / (2 * base * cam.z);", "  const k = spreadOf(state);\n  const halfW = aspect / (2 * base * cam.z * k);\n  const halfH = 1 / (2 * base * cam.z * k);");
one("value: Math.hypot(dx, dy) * UNIVERSE_LY, most: UNIVERSE_LY, quiet: true });", "value: Math.hypot(dx, dy) * UNIVERSE_LY * k, most: UNIVERSE_LY, quiet: true });");
// Pan, aim, camForDot, dotAt.
one("* root.cam.z * scaleAt(state.rails.f);", "* root.cam.z * scaleAt(state.rails.f) * spreadOf(state);");
one("  const s = Math.max(env.w / W, env.h / H) * camTo.z;\n  return { x: state.rails.matterX[aim.dot]", "  const s = Math.max(env.w / W, env.h / H) * camTo.z * spreadOf(state);\n  return { x: state.rails.matterX[aim.dot]");
one("  const s = Math.max(env.w / W, env.h / H) * z;\n  return { x: fold(state.rails.matterX[i]", "  const s = Math.max(env.w / W, env.h / H) * z * spreadOf(state);\n  return { x: fold(state.rails.matterX[i]");
one("  const s = Math.max(env.w / W, env.h / H) * dotZoom(state, i, cam);", "  const s = Math.max(env.w / W, env.h / H) * dotZoom(state, i, cam) * spreadOf(state);");
// zoomAbout: the floor is 1/k; home there.
one("function zoomAbout(root: Root, env: EngineEnv, by: number, px: number, py: number, anchor: { x: number; y: number } | null = null, most: number = ZOOM.most): void {",
 "function zoomAbout(root: Root, env: EngineEnv, by: number, px: number, py: number, anchor: { x: number; y: number } | null = null, most: number = ZOOM.most, k = 1): void {");
one("  const z = by > 1 ? Math.max(t.z, Math.min(most, t.z * by)) : Math.max(1, t.z * by);\n  // Zoomed all the way out on the calm background, the view goes home, unless you have dragged it elsewhere.\n  if (z <= 1 && !root.sandbox.on && !root.roamed) {\n    root.camTo = { ...HOME_CAM, lift: t.lift };",
 "  // (GL6b: the floor is 1/k, the whole universe however far it has spread.)\n  const z = by > 1 ? Math.max(t.z, Math.min(most, t.z * by)) : Math.max(1 / k, t.z * by);\n  // Zoomed all the way out on the calm background, the view goes home, unless you have dragged it elsewhere.\n  if (z * k <= 1 + 1e-9 && !root.sandbox.on && !root.roamed) {\n    root.camTo = { ...HOME_CAM, z: 1 / k, lift: t.lift };");
one("cellToUniverse(viewAt(env.w, env.h, t), px, py);\n  // (Whole again", "cellToUniverse(viewAt(env.w, env.h, t, k), px, py);\n  // (Whole again");
one("(z === 1 ? home + (Math.round(((u - home) * base) / 4) * 4) / base : u);", "(Math.abs(z * k - 1) < 1e-9 ? home + (Math.round(((u - home) * base) / 4) * 4) / base : u);");
one("(px - env.w / 2) / (base * z), HOME_CAM.x), W), y: fold(whole(uy - (py - env.h / 2) / (base * z), HOME_CAM.y), H), z,", "(px - env.w / 2) / (base * z * k), HOME_CAM.x), W), y: fold(whole(uy - (py - env.h / 2) / (base * z * k), HOME_CAM.y), H), z,");
one("zoomAbout(root, env, action === 'wheel-in' ? ZOOM.step : 1 / ZOOM.step, at.x, at.y, aimOf(state, env, at.x, at.y, action === 'wheel-in'));", "zoomAbout(root, env, action === 'wheel-in' ? ZOOM.step : 1 / ZOOM.step, at.x, at.y, aimOf(state, env, at.x, at.y, action === 'wheel-in'), ZOOM.most, spreadOf(state));");
one("zoomAbout(root, env, ZOOM.step, at.x, at.y, { x: state.rails.matterX[middle], y: state.rails.matterY[middle] });", "zoomAbout(root, env, ZOOM.step, at.x, at.y, { x: state.rails.matterX[middle], y: state.rails.matterY[middle] }, ZOOM.most, spreadOf(state));");
one("} else zoomAbout(root, env, ZOOM.step, mid.x, mid.y);", "} else zoomAbout(root, env, ZOOM.step, mid.x, mid.y, null, ZOOM.most, spreadOf(state));");
one("else if (action === 'zoom-out') zoomAbout(root, env, 1 / ZOOM.step, mid.x, mid.y);", "else if (action === 'zoom-out') zoomAbout(root, env, 1 / ZOOM.step, mid.x, mid.y, null, ZOOM.most, spreadOf(state));");
one("aimOf(state, env, at.x, at.y, aimed), ZOOM.most * Math.pow(ZOOM.step, 24));", "aimOf(state, env, at.x, at.y, aimed), ZOOM.most * Math.pow(ZOOM.step, 24), spreadOf(state));");
// The floor follows k as it falls back to 1 (BACK): a camera below it is raised.
one("  easeCam(root);\n  if (root.pokes.length > 0 || root.heated) heatUp(root, real);", "  floorCam(root, spreadOf(state));\n  easeCam(root);\n  if (root.pokes.length > 0 || root.heated) heatUp(root, real);");
one("/** The web moved by this many cells under the hand,", "/** GL6b: never nearer out than the whole universe (1/k), as BACK draws it in. */\nfunction floorCam(root: Root, k: number): void {\n  const least = 1 / k;\n  if (root.camTo.z < least) root.camTo = { ...root.camTo, z: least };\n  if (root.cam.z < least) root.cam = { ...root.cam, z: least };\n}\n\n/** The web moved by this many cells under the hand,");
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log('sim ok', n);
