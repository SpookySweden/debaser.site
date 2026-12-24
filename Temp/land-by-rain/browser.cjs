// IN A REAL BROWSER (LOOK AT IT's own page and THE LAWS' hands): the switch turned on in the script the browser is given, nothing of the site changed; down to a green or dry
// world's ground, and what its two helpers grew: node Temp/land-by-rain/browser.cjs [--off]     (a mock server of its own, or LOOK_BASE)
// It fails if nothing was grown, if a piece is not the one Node grows (fingerprint by fingerprint), or if anything of the page failed. --off: nothing of it may even be loaded.
const assert = require('node:assert/strict'); const { open, sleep } = require('../omega-laws/page.cjs'); const { more, install } = require('../omega-laws/thread.cjs'); const Lib = require('./lib.cjs');
const OFF = process.argv.includes('--off'); const EPOCH = Date.UTC(2026, 11, 5);
(async () => {
  let turned = 0;
  const sky = await open({ at: 0.45, cycle: 2552, minutes: 10, more: (source) => { let out = source; if (/const landHand = \{/.test(out)) { out = out.replace(/const landHand = \{/, 'const landHand = globalThis.__landHand = {'); turned += 1; } if (!OFF && /rain: false/.test(out)) out = out.replace(/rain: false/, 'rain: true'); return more(out); } });
  const loaded = []; const errors = []; sky.page.on('request', (r) => { if (/grown|land[._-]worker/.test(r.url())) loaded.push(r.url().split('/').pop()); }); sky.page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  try {
    await sky.ask(() => void (globalThis.__laws = { held: false })); for (let n = 0; n < 50 && !(await sky.ask(() => globalThis.__laws.fn !== undefined && globalThis.__laws.palette !== undefined)); n += 1) await sleep(100);
    await sky.ask(() => void (globalThis.__held = Date.now())); await sky.ask(() => void (globalThis.__realNow = performance.now.bind(performance))); await sky.ask(install, { epoch: EPOCH, length: 600_000 }); const L = new Proxy({}, { get: (_, k) => (...a) => sky.ask(([n, b]) => globalThis.__laws[n](...b), [k, a]) });
    const c = 2552; await L.home(); await L.clock(c, 0.45); await L.step(20); const galaxy = await L.find({ n: c, f: 0.45, stage: 'burning', kind: 'spiral', nth: 0, alive: 0.45, until: 0.5 }); await L.home(); await L.clock(c, 0.45); await L.step(3); await L.centre(galaxy.i); assert.equal((await L.into(galaxy.i)).rung, 'galaxy');
    const world = await L.world(['temperate', 'desert']); assert.ok(world !== null, 'a green or dry world'); await L.fly(world.system, world.planet);
    // (THE LAWS stop the machine's clock to be the same everywhere; the helpers are asked by it.)
    await sky.ask(() => void (performance.now = globalThis.__realNow)); console.log('at', JSON.stringify(world));
    const t0 = Date.now(); const state = () => sky.ask(() => { const h = globalThis.__landHand; const s = globalThis.__look.state; const g = s.galaxy; const w = globalThis.__lookWorld(g, g.visit.system, g.visit.planet); const land = h?.landOf?.(w); return { hand: h !== undefined, asked: h?.asked ?? null, key: w?.key, kind: w?.kind, world: land?.world != null, pieces: land?.kept.size ?? 0 }; });
    let s = await state(); for (let n = 0; n < 120 && !OFF && !s.world; n += 1) { await L.run(2); await sleep(60); s = await state(); } console.log(`the whole world's land ${((Date.now() - t0) / 1000).toFixed(1)} s after coming to it`, JSON.stringify(s));
    await L.down(1.012); for (let n = 0; n < (OFF ? 20 : 150); n += 1) { await L.run(2); await sleep(60); s = await state(); if (!OFF && s.pieces >= 14) break; } console.log('down:', JSON.stringify(s), 'loaded:', [...new Set(loaded)].join(', ') || 'none of it');
    assert.ok(turned > 0, 'the switch was found'); assert.deepEqual(sky.errors, []);
    if (OFF) { assert.equal(s.asked, false); assert.equal(s.pieces, 0); assert.equal(loaded.length, 0, `off, and yet loaded: ${loaded}`); console.log('OFF: nothing of it asked for or loaded'); return; }
    assert.ok(s.world && s.pieces >= 10, 'land was grown');
    // The same as Node's, piece by piece: the first eight.
    const got = await sky.ask(() => { const g = globalThis.__look.state.galaxy; const w = globalThis.__lookWorld(g, g.visit.system, g.visit.planet); const land = globalThis.__landHand.landOf(w); const plain = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, ArrayBuffer.isView(v) ? [v.constructor.name, Array.from(new Uint8Array(v.buffer, v.byteOffset, v.byteLength))] : v])); const { h, area, rec, up, wet, heat } = land.world; return { world: plain({ h, area, rec, up, wet, heat }), pieces: [...land.kept.values()].slice(0, 8).map(plain), made: plain(w), noises: Object.fromEntries(Object.entries(w).filter(([, v]) => v !== null && typeof v === 'object' && !ArrayBuffer.isView(v)).map(([k, v]) => [k, plain(v)])) }; });
    const back = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Array.isArray(v) && typeof v[0] === 'string' ? new globalThis[v[0]](new Uint8Array(v[1]).buffer) : v]));
    const N = Lib.load(); const w = { ...back(got.made), ...Object.fromEntries(Object.entries(got.noises).map(([k, v]) => [k, back(v)])) }; const land = N.pieces.makeLand(w); land.world = N.pieces.whole(N.pieces.worldSteps(w));
    assert.equal(Lib.printWorld(back(got.world)), Lib.printWorld(land.world), 'WORLD in Chromium is not the one in Node'); for (const p of got.pieces) assert.equal(Lib.printPiece(back(p)), Lib.printPiece(Lib.grow(N, land, p.name)), `piece ${p.name} in Chromium is not the one in Node`);
    console.log(`IN CHROMIUM: ${s.pieces} pieces grown by the helpers; WORLD and ${got.pieces.length} of them are Node's own to the bit; errors on the page: ${errors.length}`);
  } finally { await sky.close(); }
})().then(() => process.exit(0), (e) => { console.error(e); process.exit(1); });
