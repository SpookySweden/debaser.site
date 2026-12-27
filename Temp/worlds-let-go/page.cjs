// @serial: measures memory. The real page of a copy built by Temp/gas-way/built.cjs, in Chromium, seen from outside: the tab's own process after each of so many worlds, twice round. One copy a call, nothing beside it.
//   node Temp/worlds-let-go/page.cjs <copy> <worlds, 24> [seconds at each, 4] [folder for pictures]        24 worlds twice: some seven minutes.
'use strict';
const fs = require('node:fs'), { open } = require('../gas-way/page-open.cjs'), [folder, many = '24', secs = '4', shots = ''] = process.argv.slice(2), nap = (ms) => new Promise((r) => setTimeout(r, ms)), mb = (v) => (v / 1048576).toFixed(0);
/** The browser's tab: its own memory, by the system's own count. */
function tab(root) {
  const all = fs.readdirSync('/proc').filter((n) => /^\d+$/.test(n)).flatMap((n) => { try { const s = fs.readFileSync(`/proc/${n}/stat`, 'utf8'), kb = (k) => Number(new RegExp(`^${k}:\\s+(\\d+)`, 'm').exec(fs.readFileSync(`/proc/${n}/smaps_rollup`, 'utf8'))?.[1] ?? 0) * 1024; return [{ id: +n, of: +s.slice(s.lastIndexOf(')') + 2).split(' ')[1], own: kb('Private_Dirty') + kb('Private_Clean'), line: fs.readFileSync(`/proc/${n}/cmdline`, 'utf8') }]; } catch { return []; } });
  const inside = new Set([root]); for (let k = 0; k < 6; k += 1) for (const p of all) if (inside.has(p.of)) inside.add(p.id);
  return Math.max(...all.filter((p) => inside.has(p.id) && /--type=renderer/.test(p.line)).map((p) => p.own));
}
if (shots !== '') fs.mkdirSync(shots, { recursive: true });
(async () => {
  // (Which worlds have a sun that shines, now and ten minutes on: asked of the same sky without a browser, before the page is opened.)
  const minute = 18, K = require('./kit.cjs'), at = Date.now() + (minute - (Date.now() / 60_000) % 60) * 60_000; let list = [], dot = -1;
  for (const from of [0.4, 0.5, 0.3, 0.7]) { if (list.length >= +many + 6) break; const s = await K.open({ at, from }), lit = K.worldsOf(s, 60); s.later(600_000); list = lit.filter(([k]) => s.lit(k)); dot = s.dot; }
  console.log(`${list.length} worlds in the light`); if (list.length < +many) throw new Error('too few');
  const it = await open(folder, { wide: 1200, tall: 646, server: true, minute }), { page, sky } = it, cdp = await page.context().newCDPSession(page);
  await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on'));
  for (let n = 0; n < 60; n += 1) { const rung = await sky(() => globalThis.__gas.state.rung); if (rung === 'galaxy') break; if (rung === 'cosmos' && n % 10 === 0) await sky((d) => globalThis.__gas.dive(d), dot); await nap(500); }
  await nap(4000);
  // (The sky's own thread is cleared up by the browser's door, so that what is read is what is held.)
  const workers = new Map(); let id = 1; const waits = new Map();
  cdp.on('Target.attachedToTarget', (e) => workers.set(e.sessionId, e.targetInfo.type)); cdp.on('Target.detachedFromTarget', (e) => workers.delete(e.sessionId)); cdp.on('Target.receivedMessageFromTarget', (e) => { const m = JSON.parse(e.message); waits.get(m.id)?.(m.result); waits.delete(m.id); });
  await cdp.send('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: false, flatten: false });
  const ask = (sessionId, method) => new Promise((ok) => { const n = (id += 1); waits.set(n, ok); setTimeout(ok, 10_000); cdp.send('Target.sendMessageToTarget', { sessionId, message: JSON.stringify({ id: n, method }) }).catch(() => ok()); });
  const heap = async () => { let all = 0; await cdp.send('HeapProfiler.collectGarbage'); for (const [s, type] of workers) if (/worker/.test(type)) { await ask(s, 'HeapProfiler.collectGarbage'); const h = await ask(s, 'Runtime.getHeapUsage'); all += (h?.usedSize ?? 0) + (h?.backingStorageSize ?? 0); } return all; };
  console.log(folder); const good = []; let first = null, ground = 0, t0 = Date.now();
  const shot = (name) => (shots === '' ? null : page.screenshot({ path: `${shots}/${name}.png`, timeout: 60_000 }));
  const look = async ([k, p], round, n) => {
    await sky(([a, b]) => globalThis.__gas.go(a, b), [k, p]);
    // (The way to the first two, picture by picture, and back to them: is the ball ever bare?)
    if (n < 2 && shots !== '') for (let i = 0; i < 12; i += 1) { await shot(`way-world${n + 1}-round${round}-${String(i).padStart(2, '0')}`); await nap(150); }
    for (let i = 0; i < 60 && !(await sky(() => (globalThis.__gas.state.galaxy.visit?.arrive ?? 0) >= 1)); i += 1) await nap(250);
    await nap(+secs * 500); await sky(() => { const v = globalThis.__gas.state.galaxy.visit; if (v) v.zoom *= 0.6; }); await nap(+secs * 500);
    const at = await sky(([a, b]) => { const g = globalThis.__gas.state.galaxy, ts = g.terrain, w = ts.worlds.get(`${a}:${b}:-1`), s = w ? ts.seen.get(w.key) : undefined; return { drawn: s !== undefined, tiles: s?.tiles.count ?? 0, r: ts.rest?.last?.r ?? 0, seen: ts.seen.size }; }, [k, p]);
    if (!at.drawn || at.r < 20) return false;
    if (n < 6) await shot(`there-world${n + 1}-round${round}`);
    ground += 1; const inside = await heap(); await nap(700); const own = tab(it.root); first ??= { own, inside };
    if (n < 2 || n % 4 === 3 || n === +many - 1) console.log(`round ${round} world ${String(n + 1).padStart(2)} (${k}:${p})  ${String(Math.round((Date.now() - t0) / 1000)).padStart(4)} s  ball ${at.r.toFixed(0)} cells, ${at.tiles} tiles, ${at.seen} kept   the tab ${mb(own)} MB (+${mb(own - first.own)})   held in its threads ${mb(inside)} MB (+${mb(inside - first.inside)})`);
    return true;
  };
  for (const one of list) { if (good.length >= +many) break; if (await look(one, 1, good.length)) good.push(one); }
  for (const [n, one] of good.entries()) await look(one, 2, n);
  const errors = await it.end(); console.log(errors.length ? `RED ${errors.slice(0, 3).join(' | ')}` : `no error on the page; ${good.length} worlds, ${ground} looks`); process.exit(0);
})().catch((e) => { console.log('RED', e.stack); process.exit(1); });
