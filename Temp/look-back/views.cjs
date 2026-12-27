/*
 * LOOK BACK: from which side of a world does one see the most of the sky behind the map, and the fewest stars? For each turn: far galaxies drawn (today / this), lit cells in all.
 *   node Temp/look-back/views.cjs <up|down|level> [--stage world] [--out 0]
 */
const K = require('./kit.cjs'), opt = (n, d) => { const i = process.argv.indexOf(n); return i < 0 ? d : process.argv[i + 1]; };
const way = process.argv[2], turn = way === 'level' ? [] : Array(5).fill(way), how = { stage: opt('--stage', 'world'), out: Number(opt('--out', 0)), turn };
const me = K.stand(true, how), key = me.L('look-back-key.ts').LOOK_BACK;
for (let n = 0; n < 12; n += 1) {
  const said = [];
  for (const m of [17, 19, 23.2]) { const two = []; for (const on of [false, true]) { key.on = on; me.at(m, 3); two.push(me.specks); } let lit = 0; for (const c of me.px) if ((c & 0xffffff) !== 0 && (c & 0xffffff) !== (me.env.ground & 0xffffff)) lit += 1; said.push(`${m}: ${two.join('/')} of ${lit} lit`); }
  console.log(`view ${way} ${n} left: ${said.join(' | ')}`);
  for (let q = 0; q < 4; q += 1) { me.act('left'); K.rest(me, 6); }
}
