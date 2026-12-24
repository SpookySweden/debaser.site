/* The new light on the map the site ALREADY has (`field.ts`), no gas run at all: what a first small step would look like. node Temp/GALAXY/plain.cjs <out> [patches] */
'use strict';
const fs = require('node:fs'), { png, lib } = require('../THE-VIEW/load.cjs'), { who } = require('./who.cjs'), { unitOf, BOX, blur } = require('./gas.cjs'), { packed, quick, KEYS, S } = require('./fast.cjs'), { VIEWS, cameraOf } = require('./light.cjs'), { paint } = require('./looks.cjs');
const [, , out, ...list] = process.argv, w = 384, h = 216; fs.mkdirSync(out, { recursive: true });
for (const patch of (list.length ? list : ['5974', '5978', '5977', '6032']).map(Number)) {
  const g = who(456, patch), F = lib('cyclical/field.ts').fieldFor(g.kind, g.seed, unitOf(g.kind), 'young'), M = 256, t0 = process.hrtime.bigint(), m = { M, H: M, hair: null }, q = {}, RU = unitOf(g.kind); for (const k of ['old', 'mid', 'blue', 'spark', 'gas']) m[k] = new Float32Array(M * M);
  for (let y = 0; y < M; y += 1) for (let x = 0; x < M; x += 1) { const i = y * M + x, X = ((x + 0.5) / M - 0.5) * BOX, Z = ((y + 0.5) / M - 0.5) * BOX; F.at(X * RU, 0, Z * RU, q); m.old[i] = q.stars; m.gas[i] = q.dust; m.blue[i] = q.young; m.mid[i] = q.young * 0.6 + q.arm * 0.2 * q.stars; m.spark[i] = q.young ** 5; }
  const ms = Number(process.hrtime.bigint() - t0) / 1e6, view = VIEWS.whole({}), s = { w, h, cam: cameraOf(view, w, h), through: () => 1, at: () => null }; for (const k of KEYS) s[k] = new Float32Array(w * h);
  quick(packed(m, S), view, w, h, s); png(`${out}/plain-${patch}.png`, paint(g, m, s, 'hearth', g.built(), { age: 0.45, dots: 0 }), w, h, 4, 0); console.log(`${patch}: the map read in ${ms.toFixed(0)} ms`);
}
