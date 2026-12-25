// Writes measure.html: the land alone, turning, from three heights, and what a picture costs there. One file; it opens by a double click, needs no server and sends nothing anywhere. node Temp/round-ground/measure.cjs
const fs = require('node:fs'), path = require('node:path'), W = require('./world.cjs'), { need } = require('./need.cjs'), { bundle, lookText } = require('./build.cjs'), { pack, UNPACK } = require('./pack.cjs'), { hour } = require('./hour.cjs'), D = Math.PI / 180;
/** Height, how far down one looks, how far to either side one turns (degrees). */
const VIEWS = [{ say: '40 km', up: 40000, pitch: -48, turn: 9 }, { say: '4 km', up: 4000, pitch: -33, turn: 9 }, { say: '1.7 m', up: 1.7, pitch: -5, turn: 9 }];
const PAGE = fs.readFileSync(path.join(__dirname, 'measure-page.html'), 'utf8');
(async () => { const C = W.code(), q = W.river(), eyes = []; for (const v of VIEWS) for (let a = -1; a <= 1.001; a += 0.2) eyes.push(C.eyeAt(q.at, q.height, v.up, q.yaw + a * v.turn * D, v.pitch * D, 74, 600, 323, v.up > 1000 ? v.up / Math.tan(-v.pitch * D) : 0));
  const names = await need(C, eyes, { say: console.log }), H = hour(q.at, { yaw: q.yaw, high: 24, az: 250 }), { heads, body } = pack(names.sort()); W.rest();
  const html = PAGE.replace('/*CODE*/', () => `${bundle()}\n${UNPACK}`.replace(/<\/script/gi, '<\\/script')).replace('/*DATA*/', () => `const PLACE = ${JSON.stringify(q)}, VIEWS = ${JSON.stringify(VIEWS)}, LOOK = ${lookText(H.look)}, HEADS = ${JSON.stringify(heads)};`).replace('<!--LAND-->', () => `<script type="text/plain" id="land">${body.toString('base64')}</script>`);
  fs.writeFileSync(path.join(__dirname, 'measure.html'), html); console.log(names.length, 'squares,', (html.length / 1e6).toFixed(1), 'MB'); })();
