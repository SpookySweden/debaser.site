/** Is the picture still the one another tree draws? Every clock and chance fixed; so many places of a roll in, a sum of each picture. node Temp/near-ways/same.cjs <case> <root of a tree> : prints a line a place; compare two trees' lines. */
const { stand } = require('./kit.cjs'), { createHash } = require('node:crypto'), fs = require('node:fs');
const [which, root, keep] = process.argv.slice(2), T = stand(which, { w: 600, h: 323, fixed: true, worlds: true, root: require('node:path').resolve(root) }), { g, who } = T;
const said = (name) => { T.draw(); let light = 0; for (const p of T.pixels) light += (p & 255) + ((p >>> 8) & 255) + ((p >>> 16) & 255); console.log(which, name, createHash('sha1').update(new Uint8Array(T.pixels.buffer)).digest('hex').slice(0, 12), light); if (keep) fs.writeFileSync(`${keep}-${name.replace(/ /g, '_')}.raw`, Buffer.from(T.pixels.slice().buffer)); };
T.atSun(who.sun); const s = g.systems[who.sun]; Object.assign(g.visit, { yaw: Math.atan2(-s.x, -s.z), pitch: -0.05 });
for (const zoom of [200, 20, 1]) { Object.assign(g.visit, { zoom, shown: zoom }); T.go(90, 3); said(`zoom ${zoom}`); T.point({ x: 300, y: 161 }); T.act('wheel-in'); T.go(9, 3); said(`zoom ${zoom} in a roll`); }
for (let n = 0; n < 60 && g.visit.planet < 0; n += 1) { const p = T.spot(who.sun, who.planet); if (p !== null && p.x > 3 && p.x < T.w - 3 && p.y > 3 && p.y < T.h - 3) { T.point(p); T.act('wheel-in'); } T.go(12, 6); }
for (let n = 0; n < 24; n += 1) { T.act('wheel-in'); T.go(12, 4); if (n % 6 === 5) said(`world roll ${n + 1}`); }
