// The real site in a real browser, flown to a sea world with islands of a string on it.  node Temp/reefs/real.cjs folder   (in a copy with GROWN.reefs true: `node Temp/switch-on.cjs GROWN.reefs starfieldplus/terrain/grown/reefs.ts` leaves one)
const { open, sleep } = require('../look-at-it/omega.cjs'), fs = require('node:fs'), path = require('node:path');
(async () => {
  const out = process.argv[2]; fs.mkdirSync(out, { recursive: true });
  const sky = await open({ at: 0.45 });
  try {
    // (Any galaxy, the first with a sea world that has a string on it. A world is made a little at a time, so each is asked for a few times.)
    let found = null;
    const met = {}, [g] = await sky.galaxies();
    await sky.into(g.i);
    for (const s of await sky.worlds()) { for (let p = 0; p < s.planets && found === null; p += 1) {
      let said = null;
      for (let n = 0; n < 8 && said === null; n += 1) { said = await sky.ask(({ k, p: n }) => { const w = globalThis.__lookWorld(globalThis.__look.state.galaxy, k, n); return w ? { kind: w.kind, strings: w.reefs?.strings?.length ?? 0, mean: w.reefs?.mean ?? 0 } : null; }, { k: s.system, p }).catch(() => null); if (said === null) await sleep(110); }
      met[said?.kind] = (met[said?.kind] ?? 0) + 1;
      if ((said?.kind === 'ocean' || said?.kind === 'temperate') && said.strings > 0) found = { system: s.system, planet: p, ...said };
    } if (found !== null) break; }
    console.log(JSON.stringify(found), JSON.stringify(met));
    if (found === null) throw new Error('no sea world met');
    await sky.fly(found.system, found.planet);
    for (const to of [1.6, 1.15, 1.04]) { const away = await sky.down(to); await sleep(2500); await sky.page.screenshot({ path: path.join(out, `real-${to}.png`) }); console.log(`${to}: ${away}`); }
    console.log(`errors: ${JSON.stringify(sky.errors ?? [])}`);
  } finally { await (sky.close ?? sky.stop)?.(); }
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
