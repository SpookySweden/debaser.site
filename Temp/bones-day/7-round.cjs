// Step 7, half of it: ONE state of the line drawn for the board (its land, the ten views, how much is the same, the times). So "before" can be drawn the evening before, and "after" as soon as the land is new.
// node Temp/bones-day/7-round.cjs <branch or commit> [--quick]      then: node Temp/land-board/board.cjs <after> --against <before>, which finds both kept
const B = require('../land-board/board.cjs'), t = Date.now();
(async () => { const r = B.open(process.argv[2]); console.log(r.name, 'land', r.key, 'kept in', r.dir); await B.draw([r], { quick: process.argv.includes('--quick') }); console.log(r.name, 'done', ((Date.now() - t) / 1000).toFixed(0), 's'); })().catch((e) => { console.error(e); process.exit(1); });
