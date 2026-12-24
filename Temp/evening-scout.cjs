// Scouting for the evening's film: a world with air in one of cycle 462's galaxies, stood on; how its sun goes, by itself and by the clock.
const fs = require('node:fs'); const { open, sleep } = require('./look-at-it/omega.cjs');
(async () => {
  const sky = await open({ at: 0.42, minutes: 60, theme: 'signal' });
  try {
    await sky.ask(() => { globalThis.__debaserDriveSeen ??= {}; });
    const list = await sky.galaxies({ stage: 'burning', outlives: 0.7 }); console.log('galaxies', list.length, JSON.stringify(list.slice(0, 3)));
    let found = [];
    for (const one of list.filter((g) => g.kind !== "dwarf").slice(0, 3)) {
      try { await sky.into(one.i); } catch (e) { console.log('not in', one.i, e.message.slice(0, 100)); continue; }
      const worlds = await sky.worlds();
      const all = worlds.slice(0, 60).flatMap((w) => Array.from({ length: Math.min(6, w.planets) }, (_, p) => ({ k: w.system, p })));
      let kinds = [];
      for (let round = 0; round < 6; round += 1) { kinds = await sky.ask((list) => list.map(({ k, p }) => { try { return globalThis.__lookWorld(globalThis.__look.state.galaxy, k, p)?.kind ?? null; } catch (e) { return 'ERR ' + e.message.slice(0, 60); } }), all); await sleep(1500); }
      console.log('KINDS', one.i, worlds.length, all.length, JSON.stringify(kinds.reduce((o, k) => ({ ...o, [k]: (o[k] ?? 0) + 1 }), {})));
      all.forEach(({ k, p }, n) => { if ((kinds[n] === 'temperate' || kinds[n] === 'ocean') && found.length < 4) found.push({ i: one.i, seed: one.seed, system: k, planet: p, kind: kinds[n] }); });
      if (found.length > 0) break;
    }
    console.log('WORLDS', JSON.stringify(found));
    fs.mkdirSync('Temp/shots', { recursive: true });
    for (const [n, w] of found.slice(0, 2).entries()) {
      await sky.fly(w.system, w.planet, 9000); const away = await sky.down(1.012); console.log('DOWN', n, JSON.stringify(w), away, JSON.stringify(await sky.ask(() => { const { state, ...rest } = globalThis.__debaserDriveSeen; return { air: rest.air, day: rest.day, kind: rest.kind, camera: rest.camera }; })));
      const calm = () => sky.ask(() => { const c = globalThis.__look.state.galaxy?.visit?.terrain?.c; if (c) c.idle = -1e9; });
      await calm(); const t0 = Date.now(); const days = [];
      for (let k = 0; k < 60; k += 1) { days.push([((Date.now() - t0) / 1000).toFixed(1), (await sky.day())?.toFixed(3)]); if (k % 12 === 0) await sky.page.screenshot({ path: `Temp/shots/scout-${n}-${String(k).padStart(2, '0')}.png` }); await sleep(500); }
      console.log('DAY by itself', days.map((d) => d.join(':')).join(' '));
      await sky.hold(true); const held = []; for (let k = 0; k < 8; k += 1) { held.push((await sky.day())?.toFixed(3)); await sleep(500); } console.log('DAY held', held.join(' '));
      const by = []; for (let k = 0; k < 16; k += 1) { await sky.ask((ms) => { globalThis.__held += ms; }, 1000); await sky.page.evaluate((ms) => { globalThis.__held += ms; }, 1000); await sleep(250); by.push((await sky.day())?.toFixed(3)); } console.log('DAY a second of the clock at a time', by.join(' ')); await sky.hold(false);
      console.log('WORDS', JSON.stringify(await sky.words()).slice(0, 400));
    }
    console.log('ERRORS', JSON.stringify(sky.errors));
  } finally { await sky.close(); }
  process.exit(0);
})().catch((e) => { console.log('RED ' + e.stack); process.exit(1); });
