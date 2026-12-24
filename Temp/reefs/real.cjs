// The real site in a real browser, flown to a sea world with islands of a string on it.  node Temp/reefs/real.cjs folder   (in a copy with GROWN.reefs true: `node Temp/switch-on.cjs GROWN.reefs starfieldplus/terrain/grown/reefs.ts` leaves one)
const { open, sleep } = require('../look-at-it/omega.cjs'), fs = require('node:fs'), path = require('node:path'), sharp = require('sharp');
(async () => {
  const out = process.argv[2]; fs.mkdirSync(out, { recursive: true });
  const sky = await open({ at: 0.45 });
  try {
    // (Any galaxy, the first with a sea world that has a string on it. A world is made a little at a time, so each is asked for a few times.)
    let found = null;
    const met = {}, list = await sky.galaxies(), g = list[Number(process.argv[3] ?? 0)];
    console.log(`${list.length} galaxies, ${g.stage} ${g.age}`);
    await sky.into(g.i);
    for (const s of await sky.worlds()) {
      const said = await sky.ask(({ k, n }) => { const g = globalThis.__look.state.galaxy, was = g.terrain.whole, out = []; g.terrain.whole = true; for (let p = 0; p < n; p += 1) { const w = globalThis.__lookWorld(g, k, p); out.push(w ? { kind: w.kind, strings: w.reefs?.strings?.length ?? 0, mean: w.reefs?.mean ?? 0 } : null); } g.terrain.whole = was; return out; }, { k: s.system, n: s.planets });
      said.forEach((w, p) => { met[w?.kind] = (met[w?.kind] ?? 0) + 1; if (found === null && w?.kind === (process.argv[4] ?? 'ocean') && (w.strings > 0 || process.argv[4] !== undefined)) found = { system: s.system, planet: p, ...w }; });
      if (found !== null) break;
    }
    console.log(JSON.stringify(found), JSON.stringify(met));
    if (found === null) throw new Error('no sea world met');
    let at = await sky.fly(found.system, found.planet);
    // (On a busy machine the way there takes its time.)
    for (let n = 0; n < 40 && !(at.planet === found.planet && (at.arrive === null || at.arrive >= 1)); n += 1) { await sleep(2000); at = await sky.see(); }
    console.log(JSON.stringify(at));
    for (const to of [1.6, 1.15, 1.04]) { const away = await sky.down(to); 
      // (Turned to look at the string, and the thread's own last picture kept: the page itself shows it a while later on a busy machine.)
      await sky.ask(({ k, p }) => { const { state } = globalThis.__look, w = globalThis.__lookWorld(state.galaxy, k, p), c = state.galaxy.visit?.terrain?.c, I = w.reefs?.isles; if (!c || !I?.length) return; const n = I.length / w.reefs.strings.reduce((a, b) => a + b, 0), a = [I[0], I[1], I[2]], b = [I[n], I[n + 1], I[n + 2]], d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2], t = b.map((v, m) => v - d * a[m]), l = Math.hypot(...t); for (let m = 0; m < 3; m += 1) { c.gAim[m] = a[m]; c.tAim[m] = t[m] / l; } }, { k: found.system, p: found.planet });
      await sleep(9000);
      const px = await sky.ask(() => { const { pixels, w, h } = globalThis.__look; return { w, h, all: Array.from(pixels) }; });
      await sharp(Buffer.from(Uint32Array.from(px.all).buffer), { raw: { width: px.w, height: px.h, channels: 4 } }).removeAlpha().resize(px.w * 2, px.h * 2, { kernel: 'nearest' }).png().toFile(path.join(out, `real-${to}.png`)); console.log(`${to}: ${away} ${JSON.stringify(await sky.see())}`); }
    console.log(`errors: ${JSON.stringify(sky.errors ?? [])}`);
  } finally { await (sky.close ?? sky.stop)?.(); }
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
