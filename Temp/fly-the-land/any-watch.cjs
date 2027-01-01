// WHY A FALL TO ANOTHER WORLD WAITS: ANY's own fall (check-fly-the-land.cjs), given as long as it needs, a line whenever something changes and every ten seconds. node Temp/fly-the-land/any-watch.cjs [seconds, 300]
const { open } = require('./see.cjs');
(async () => {
  const T = await open({ w: 240, h: 135 }), t0 = Date.now(), at = () => ((Date.now() - t0) / 1000).toFixed(0), most = +(process.argv[2] ?? 300) * 1000; await T.ask('ready'); await T.ask('visit', { kind: 'temperate', nth: 1 }); await T.ask('watch');
  for (let k = 0; k < 6; k += 1) await T.ask('steps', { n: 1, act: 'wheel-in', hold: 0.05 }); let s = null, was = '', told = 0, rolls = 0, pictures = 0, day = false;
  while (Date.now() - t0 < most) {
    s = await T.ask('steps', { n: 3, act: day && rolls < 26 ? 'wheel-in' : null, hold: 0.05 }); pictures += 3; if (day) rolls += 1; const shown = (await T.ask('kinds')).filter((q) => q === 'shown').length, g = await T.ask('grown'); if (!day && shown > 0) { await T.ask('day'); day = true; }
    const now = `${s.up > 100 ? Math.round(s.up) : 'low'} ${g.afresh ?? ''} ${g.ready?.length ?? ''}`; if (now !== was || Date.now() - told > 10000) { told = Date.now(); was = now; console.log(at(), 's, picture', pictures, 'up', s.up?.toFixed(0), 'shown', shown, JSON.stringify(g).slice(0, 700), s.words?.at(-1) ?? ''); }
    if (s.up < 3) break;
  }
  console.log(s.up < 3 ? 'DOWN' : 'NOT DOWN', at(), 's'); await T.close(); process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
