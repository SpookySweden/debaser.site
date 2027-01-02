// @serial: measures memory. WHAT THE PAGE HOLDS at a gas world: before the fall (the whole ball), down among the clouds, and two minutes after one has left the world; read from outside, each process's own memory
// (nobody else's pages counted), and from inside, each thread's script and rows of bytes after clearing up. One page a call, for the same moments: main's copy and the copy with the switch on.
//   node Temp/gas-way/page-memory.cjs <a copy built by built.cjs> [rounds, 1: in and out so many times] [--rest 120] [--minute 38: of the hour; some hours' cosmos is over by then]      Some four minutes, two of them the rest: run both side by side only where there is room for both (some 2 GB).
'use strict';
setTimeout(() => process.exit(3), 540_000).unref();
const fs = require('node:fs'), { open, toGas, where, nap } = require('./page-open.cjs'), args = process.argv.slice(2), r0 = args.indexOf('--rest'), REST = r0 < 0 ? 120 : +args.splice(r0, 2)[1], m0 = args.indexOf('--minute'), MINUTE = m0 < 0 ? 38 : +args.splice(m0, 2)[1], [folder, rounds = '1'] = args, mb = (v) => (v / 1048576).toFixed(0);
/** Each process of this browser, by kind: its own memory. */
function processes(root) {
  const all = fs.readdirSync('/proc').filter((n) => /^\d+$/.test(n)).flatMap((n) => { try { const s = fs.readFileSync(`/proc/${n}/stat`, 'utf8'), r = fs.readFileSync(`/proc/${n}/smaps_rollup`, 'utf8'), kb = (k) => Number(new RegExp(`^${k}:\\s+(\\d+)`, 'm').exec(r)?.[1] ?? 0) * 1024; return [{ id: +n, of: +s.slice(s.lastIndexOf(')') + 2).split(' ')[1], own: kb('Private_Dirty') + kb('Private_Clean'), line: fs.readFileSync(`/proc/${n}/cmdline`, 'utf8').replaceAll('\0', ' ') }]; } catch { return []; } });
  const inside = new Set([root]); for (let k = 0; k < 6; k += 1) for (const p of all) if (inside.has(p.of)) inside.add(p.id);
  const out = { all: 0, renderer: 0 }; for (const p of all) if (inside.has(p.id)) { const kind = /--type=([\w-]+)/.exec(p.line)?.[1] ?? 'browser'; if (kind === 'zygote') continue; out[kind] = (out[kind] ?? 0) + p.own; out.all += p.own; } return out;
}
/** (`--kinds`: what the tab's own memory is made of, by the kind and size of its stretches.) */
const KINDS = args.includes('--kinds'); if (KINDS) args.splice(args.indexOf('--kinds'), 1);
function kinds(root) {
  const parent = (n) => { try { const t = fs.readFileSync(`/proc/${n}/stat`, 'utf8'); return +t.slice(t.lastIndexOf(')') + 2).split(' ')[1]; } catch { return 0; } }, ours = (n) => { for (let up = +n; up > 1; up = parent(up)) if (up === root) return true; return false; };
  const tabs = fs.readdirSync('/proc').filter((n) => /^\d+$/.test(n)).filter((n) => { try { return fs.readFileSync(`/proc/${n}/cmdline`, 'utf8').includes('--type=renderer') && ours(n); } catch { return false; } });
  for (const n of tabs) { const by = new Map(); let key = ''; try { for (const l of fs.readFileSync(`/proc/${n}/smaps`, 'utf8').split('\n')) { const h = /^([0-9a-f]+)-([0-9a-f]+) (\S+) \S+ \S+ \S+\s*(.*)$/.exec(l); if (h) { const size = (parseInt(h[2], 16) - parseInt(h[1], 16)) / 1048576; key = `${h[3]} ${h[4] || 'none'} of ${size >= 8 ? `${Math.round(size)} MB` : size >= 1 ? '1 to 8 MB' : 'under 1 MB'}`; } const m = /^Private_Dirty:\s+(\d+)/.exec(l); if (m) by.set(key, (by.get(key) ?? 0) + +m[1] / 1024); } } catch { continue; } const all = [...by].sort((x, y) => y[1] - x[1]); console.log(`      tab ${n}: ${all.reduce((t, x) => t + x[1], 0).toFixed(0)} MB: ${all.slice(0, 14).map(([k, v]) => `${k}: ${v.toFixed(0)}`).join(' | ')}`); }
}
(async () => {
  const it = await open(folder, { wide: 1200, tall: 646, server: true, minute: MINUTE }), { page, sky } = it, cdp = await page.context().newCDPSession(page), workers = new Map(), waits = new Map(); let id = 1;
  // (The threads, and theirs: by the browser's own door.)
  const hear = (up) => (m) => { if (m.id !== undefined) { waits.get(m.id)?.(m); waits.delete(m.id); } else if (m.method === 'Target.attachedToTarget') come(m.params, up); else if (m.method === 'Target.detachedFromTarget') workers.delete(m.params.sessionId); else if (m.method === 'Target.receivedMessageFromTarget') hear(m.params.sessionId)(JSON.parse(m.params.message)); };
  const ask = (session, method, params = {}) => new Promise((ok, no) => { const n = (id += 1); waits.set(n, (m) => (m.error ? no(new Error(m.error.message)) : ok(m.result))); setTimeout(() => waits.delete(n) && no(new Error('no answer')), 15_000); let message = JSON.stringify({ id: n, method, params }), at = session; for (let up = workers.get(at)?.up ?? null; up !== null; up = workers.get(up)?.up ?? null) { message = JSON.stringify({ id: (id += 1), method: 'Target.sendMessageToTarget', params: { sessionId: at, message } }); at = up; } cdp.send('Target.sendMessageToTarget', { sessionId: at, message }).catch(no); });
  const come = (e, up) => { if (!/worker/.test(e.targetInfo.type)) return; workers.set(e.sessionId, { up, url: e.targetInfo.url.split('/').pop().slice(0, 28) }); ask(e.sessionId, 'Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: false, flatten: false }).catch(() => {}); };
  cdp.on('Target.attachedToTarget', (e) => come(e, null)); cdp.on('Target.detachedFromTarget', (e) => workers.delete(e.sessionId)); cdp.on('Target.receivedMessageFromTarget', (e) => hear(e.sessionId)(JSON.parse(e.message)));
  await cdp.send('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: false, flatten: false });
  const t0 = Date.now(), read = async (name) => {
    const heaps = [], one = async (what, a) => { try { await a('HeapProfiler.collectGarbage'); const h = await a('Runtime.getHeapUsage'); heaps.push([what, h.usedSize, h.backingStorageSize ?? 0]); } catch (e) { heaps.push([`${what}: ${e.message}`, 0, 0]); } };
    const before = processes(it.root); await one('page', (m) => cdp.send(m)); for (const [s, w] of [...workers]) await one(w.up === null ? 'thread' : 'its helper', (m) => ask(s, m)); await nap(2500);
    const p = processes(it.root), w = await where(it);
    console.log(`${name.padEnd(30)} ${String(Math.round((Date.now() - t0) / 1000)).padStart(4)} s  all ${mb(p.all).padStart(5)} MB (${mb(before.all)} before clearing up)  the tab ${mb(p.renderer).padStart(5)}  threads ${workers.size}  in them: script ${mb(heaps.reduce((s, h) => s + h[1], 0))}, rows ${mb(heaps.reduce((s, h) => s + h[2], 0))}   zoom ${w.zoom?.toFixed(4)} under ${w.under?.toFixed(5)} planet ${w.planet}`);
    if (KINDS) kinds(it.root);
    console.log(`      ${heaps.map(([n, a, b]) => `${n} ${mb(a)}+${mb(b)}`).join(', ')}`);
  };
  await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on')); console.log(folder); const at = await toGas(it);
  await sky(() => void (globalThis.__gas.state.galaxy.visit.zoom = 0.6)); await page.mouse.move(600, 300); await nap(25_000); await read('before the fall');
  const roll = async (way, n) => { for (let k = 0; k < n; k += 1) { await page.mouse.wheel(0, way * 100); await nap(250); } };
  for (let r = 1; r <= +rounds; r += 1) {
    // (Main's way ends at its own stop: the further notches do nothing there.)
    await roll(-1, 24); await nap(15_000); await read(`${r}. down among the clouds`);
    await roll(1, 24); let left = 0; while (left < 40 && (await where(it)).planet === at.p) { await roll(1, 1); left += 1; } await nap(3000); await read(`${r}. just left`);
    if (r < +rounds) { await sky(({ k, p }) => globalThis.__gas.go(k, p), at); await nap(9000); await sky(() => void (globalThis.__gas.state.galaxy.visit.zoom = 0.6)); await nap(3000); }
  }
  await nap(REST * 1000); await read(`${REST} s after one has left`);
  const errors = await it.end(); console.log(errors.length ? `RED ${errors.slice(0, 3).join(' | ')}` : 'no error on the page'); process.exit(0);
})().catch((e) => { console.log('RED', e.stack); process.exit(1); });
