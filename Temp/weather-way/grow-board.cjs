// The land the board's ten views ask for, grown beforehand and kept (Temp/round-ground/out/squares). grow-board.cjs [view,view]
const V = require('./out/board/views.cjs'), W = require('../round-ground/world.cjs'), { need } = require('../round-ground/need.cjs'), C = W.code(), some = process.argv[2]?.split(',');
(async () => { for (const v of V.VIEWS) { if (some && !some.includes(v.key)) continue; const t = Date.now(), n = await need(C, [V.eyeOf(C, v)], {}); console.log(v.key, n.length, 'squares', ((Date.now() - t) / 1000).toFixed(0), 's'); } W.rest(); process.exit(0); })();
