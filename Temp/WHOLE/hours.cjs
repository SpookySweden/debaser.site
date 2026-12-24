/* The five hours, painted on one scale: node Temp/WHOLE/hours.cjs <out folder> <look> <ground> [cells] [by] [layers 0-4] [folder of the front one] [smooth] */
'use strict';
const fs = require('node:fs');
const { png } = require('../THE-VIEW/load.cjs');
const P = require('./paint.cjs');
const [, , out, look, ground, cells = '432', by = '4', deep = '4', front = 'h0', smooth = ''] = process.argv;
const S = (d, n, m) => P.read(`Temp/shots/${d}/n${n}-m${m}.map.gz`), minutes = (process.env.MINUTES ?? '05,15,27,40,47').split(',');
const at = (m) => { const list = [[S(front, 456, m), 1]]; for (let k = 1; k <= Number(deep); k += 1) list.push([S((process.env.BEHIND ?? 'h') + k, 456 + k, m), 0.34 * 0.8 ** (k - 1), 0.23 * k]); const map = P.through(list); if ((look === 'woven' || look === 'lived')) { map.gas = P.skirts(map).gas; map.about = P.soft(map.mass, map.w, map.h, Math.round(map.w * 0.0045)); } return P.cellsOf(map, Number(cells), Number(cells) / 2); };
const scale = P.scaleOf(at('27'));
fs.mkdirSync(out, { recursive: true });
for (const m of minutes) { const c = at(m); png(`${out}/${look}-${ground}-m${m}.png`, P.paint(c, look, P.GROUNDS[ground], { at: scale, smooth: smooth === 'smooth' }), c.w, c.h, Number(by)); console.log(m); }
