// Three rocks and their lake in the page's own thread, looked at from the landing, turned round to them; after some days, or a season, when the trees that stand in it are dead: node Temp/hand-keys/wood.cjs [--up 45] [--days 120] [--name d120]      into Temp/hand-keys/out/wood-*.png
const fs = require('node:fs'), path = require('node:path'), { open } = require('../fly-the-land/see.cjs'), { png } = require('../world-ladder/lib.cjs'), OUT = path.join(__dirname, 'out'), opt = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]; };
/** `days`: how long they have stood, one picture for each. How many cells of 100 are the lake's blue in it. */
async function lake({ w = 640, h = 360, up = 45, days = [120], more = {} } = {}) {
  const T = await open({ w, h, ...more }); try {
    // (Put there first: at another height the page turns to the landing's own way.)
    await T.ask('ready', { things: true }); await T.ask('at', { up }); await T.ask('steps', { n: 3, hold: 0.1 }); await T.ask('at', { up, turn: 3.39 }); await T.ask('steps', { n: 20, hold: 0.1 });
    await T.ask('run', { code: `const K = S.hands.keys, now = Date.now() / 1000, h = K.hand(); K.rocks(); for (const [x, y] of [[352, 418], [435, 303], [249, 423]]) h.dig({ x, y, r: 110, deep: -35, rock: true, at: now }); for (const t = performance.now(); performance.now() - t < 45000 && (h.lakes.list.length === 0 || !S.round.rocksReady);) { step(); await rest(20); } return true;` });
    const out = []; for (const d of days) { const says = await T.ask('run', { with: d, code: `S.hands.keys.ahead = more * 86400; for (let k = 0; k < 45; k += 1) { step(); await rest(5); } return { says: S.hands.keys.lake(), failed: S.failed, own: S.round.rocky.done.land?.at.uLakes !== undefined };` }), px = await T.cells(); let blue = 0; for (let k = w * Math.floor(h * 0.45) * 3; k < px.length; k += 3) if (px[k + 2] > px[k] + 40 && px[k + 2] > px[k + 1] + 15) blue += 1; out.push({ ...says, days: d, blue: (100 * blue) / (w * Math.ceil(h * 0.55)), px }); }
    return out; } finally { await T.close(); }
}
module.exports = { lake };
if (require.main === module) (async () => { fs.mkdirSync(OUT, { recursive: true }); const days = opt('days', '120').split(',').map(Number); for (const r of await lake({ up: +opt('up', 45), days })) { png(path.join(OUT, `wood-${opt('name', 'd')}${r.days}.png`), r.px, 640, 360); console.log(r.days, r.says, r.own, r.blue.toFixed(1), r.failed); } process.exit(0); })().catch((e) => { console.error(e); process.exit(1); });
