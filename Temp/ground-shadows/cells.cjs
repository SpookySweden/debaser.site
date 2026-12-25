// What the cells alone cost by software, as it was and now, one eye standing still: node Temp/ground-shadows/cells.cjs [view]
const S = require('./stage.cjs'); (async () => { const v = process.argv[2] ?? 'river', st = await S.stage(), H = S.sunAt(32, S.AZ, v); console.log(v, JSON.stringify(await st.run('still', S.lookFor(H), S.eyeOf(v)))); await st.close(); })();
