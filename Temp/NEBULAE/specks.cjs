/* Which stage of the picture leaves dark specks on a cloud: the clouds stood in for by one bright pink all over (the scene of check-omega-never-darker's claim).
 *   node Temp/NEBULAE/specks.cjs */
const P = require('../NIGHT-SKY/pictures.cjs'), { L, W, H } = P, E = L.of('engine.ts'), Y = L.of('starfieldplus/nebula/live.ts'), cloud = E.pixel(230, 60, 110);
const light = (c) => (c & 255) + ((c >>> 8) & 255) + ((c >>> 16) & 255), three = (c) => [c & 255, (c >>> 8) & 255, (c >>> 16) & 255].join(',');
P.LAW.on = true;
const p = P.into({ kind: 'spiral', hour: 24 });
P.stand(p, P.near(p.sky, 0.5), { zoom: 0.05 });
Y.NEBULAE.on = true;
Y.drawNebulae = (_s, px) => { px.fill(cloud); return true; };
L.of('starfieldplus/nebulae.ts').drawClouds = () => undefined;
let on = false, depth = 0, by = {};
for (const [f, n] of [['heartveil', 'drawVeils'], ['nebulae', 'drawWisps'], ['draw-systems', 'drawSystems'], ['draw-worlds', 'drawWorlds'], ['draw-orbits', 'drawOrbits'], ['draw-added', 'addBodies'], ['draw-bodies', 'drawBodies'], ['draw-marks', 'dottedRing'], ['draw-marks', 'litDisc'], ['draw-marks', 'sunDisc'], ['heart', 'drawHeart'], ['lensing', 'bendSky'], ['stages', 'hideFar'], ['zoomfx', 'exposeBy'], ['draw-glow', 'keepGlow'], ['stages', 'showFar'], ['draw-dust', 'drawDust'], ['bloom', 'bloomDraw'], ['nightsky', 'drawGlow']]) { const m = L.of(`starfieldplus/${f}.ts`), old = m[n]; if (typeof old !== 'function') { console.log('no', n); continue; } m[n] = (...a) => { const before = on ? Uint32Array.from(p.px) : null, r = old(...a); if (on) { const cells = []; for (let i = 0; i < W * H; i += 1) if (light(p.px[i]) < light(before[i]) * 0.8) cells.push(i); if (cells.length > 0) (by[n] ??= []).push(`${cells.length}: ${cells.slice(0, 5).map((i) => `(${i % W},${Math.floor(i / W)}) ${three(before[i])} to ${three(p.px[i])}`).join(' | ')}`); } return r; }; }
for (let turn = 0; turn < 4; turn += 1) { p.sky.visit.yaw += 1.4; for (let n = 0; n < 6; n += 1) { p.skip(2); on = n === 5; p.draw(); } let dark = 0; for (const c of p.px) if (light(c) < 320) dark += 1; for (const k of Object.keys(by)) by[k] = [...new Set(by[k])].slice(0, 4); console.log(`turn ${turn}: ${dark} dark at the end\n${JSON.stringify(by, null, 1)}`); by = {}; }
process.exit(0);
