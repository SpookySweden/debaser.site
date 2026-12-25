// WHAT IT HOLDS: every thread's heap and buffers by the browser's own word, what lies on the card as it was asked for, and the browser's processes as the machine sees them.
//   node Temp/land-for-all/memory.cjs [--falls 1] [--away 60]      before · with the land, at the ground · so long after leaving
//   (`measure(T)` for the check: MB of each kind, a clean-up of the heaps asked for first)
const fs = require('node:fs'), { open } = require('./drive.cjs'), { findChrome, GL_ARGS } = require('../../scripts/browser.cjs'), MB = 1048576;
const PORT = 9300 + (process.pid % 600), rest = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = () => require('../round-ground/player.cjs').chromium.launch({ executablePath: findChrome(), args: [...GL_ARGS, '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', `--remote-debugging-port=${PORT}`] });
/** The browser's protocol, with every thread of every thread in it. */
async function wire() {
  const url = (await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json()).webSocketDebuggerUrl, ws = new WebSocket(url), waits = new Map(), all = new Map(); let id = 0; await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
  const send = (method, params = {}, sessionId) => new Promise((ok) => { id += 1; waits.set(id, ok); ws.send(JSON.stringify({ id, method, params, sessionId })); setTimeout(() => ok({ late: true }), 8000); }), more = (s) => send('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: false, flatten: true }, s);
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id) { waits.get(m.id)?.(m); waits.delete(m.id); } else if (m.method === 'Target.attachedToTarget') { const { sessionId, targetInfo } = m.params; all.set(sessionId, targetInfo); if (targetInfo.type !== 'browser') void more(sessionId); } else if (m.method === 'Target.detachedFromTarget') all.delete(m.params.sessionId); };
  await more(); await rest(500); return { send, all, close: () => ws.close() };
}
const nameOf = (t) => t.url.split('?')[0].split('/').pop() || t.type;
/** Private and shared memory of the browser's processes (their fair share of it). */
function processes(root) { const kids = new Map(); for (const p of fs.readdirSync('/proc').filter((f) => /^\d+$/.test(f))) { try { const up = +fs.readFileSync(`/proc/${p}/stat`, 'utf8').split(') ')[1].split(' ')[1]; kids.set(up, [...(kids.get(up) ?? []), +p]); } catch { /* it ended */ } } const out = { page: 0, card: 0, rest: 0 }, go = (p) => { try { const kind = fs.readFileSync(`/proc/${p}/cmdline`, 'utf8').match(/--type=([\w-]+)/)?.[1] ?? 'browser', kb = +fs.readFileSync(`/proc/${p}/smaps_rollup`, 'utf8').match(/Pss:\s+(\d+)/)[1]; out[kind === 'renderer' ? 'page' : kind === 'gpu-process' ? 'card' : 'rest'] += kb / 1024; } catch { /* it ended */ } for (const k of kids.get(p) ?? []) go(k); }; for (const k of kids.get(root) ?? []) if ((() => { try { return fs.readFileSync(`/proc/${k}/cmdline`, 'utf8').includes(`--remote-debugging-port=${PORT}`); } catch { return false; } })()) go(k); return out; }
async function measure(T, W, clean = true) {
  const by = {}, threads = []; let heap = 0, buffers = 0; for (const [s, t] of [...W.all]) { if (clean) await W.send('HeapProfiler.collectGarbage', {}, s); const { result: r } = await W.send('Runtime.getHeapUsage', {}, s); if (!r) continue; const n = nameOf(t), own = { heap: r.usedSize / MB, buffers: (r.backingStorageSize ?? 0) / MB }; (by[n] ??= []).push(own); if (t.type !== 'page') threads.push(n); heap += own.heap; buffers += own.buffers; }
  /* (`rest`: without the two threads that make nebulae and hearths: theirs grows with how long one is in a galaxy, land or none.) */ const sky = Object.entries(by).filter(([n]) => /^(nebula|hearth)/.test(n)).reduce((a, [, l]) => a + l.reduce((q, o) => q + o.heap + o.buffers, 0), 0);
  const card = await T.ask('card'); return { rest: heap + buffers + card.bytes / MB - sky, heap, buffers, card: card.bytes / MB, pieces: card.many, all: heap + buffers + card.bytes / MB, threads: threads.length, by, machine: processes(process.pid) };
}
const said = (m) => `${m.all.toFixed(0)} MB (heaps ${m.heap.toFixed(0)}, buffers ${m.buffers.toFixed(0)}, card ${m.card.toFixed(0)} in ${m.pieces} pieces) in ${m.threads} threads; the machine sees page ${m.machine.page.toFixed(0)}, card's process ${m.machine.card.toFixed(0)}\n      ${Object.entries(m.by).map(([n, l]) => `${n}: ${l.map((o) => `${o.heap.toFixed(0)}+${o.buffers.toFixed(0)}`).join(', ')}`).join(' · ')}`;
module.exports = { browser, wire, measure, said };
if (require.main === module) (async () => {
  const opt = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : +process.argv[i + 1]; }, B = await browser(), W = await wire(), T = await open({ B, rules: { left: 3000 } }), t0 = Date.now(), say = async (what) => console.log(`${((Date.now() - t0) / 1000).toFixed(0)} s  ${what}: ${said(await measure(T, W))}`);
  await T.ask('steps', { n: 5 }); await rest(500); await T.near(3); await say('at the world, nothing over it yet');
  for (let fall = 1; fall <= opt('falls', 1); fall += 1) {
    if (fall > 1) await T.near(3); await T.until((s) => s.share >= 1, { most: 90 }); await say(`fall ${fall}, the ball`); await T.until((s) => s.up !== null && s.up < 3000, { most: 90, act: 'wheel-in', every: 3 }); await say('   3 km up'); await T.until((s) => s.up !== null && s.up < 1.8, { most: 120, act: 'wheel-in', every: 3 }); await T.until((s) => s.waiting === 0, { most: 30 }); await say('   at the bank');
    await T.ask('planet', { system: 5, planet: -1 }); await T.ask('steps', { n: 30 }); await rest(3500); await T.ask('steps', { n: 10, wait: 20 }); await say('   left, let go');
  }
  await rest(opt('away', 5) * 1000); await T.ask('steps', { n: 5 }); await say(`${opt('away', 5)} s later`); W.close(); await T.close(); await B.close(); process.exit(0); })().catch((e) => { console.error(e); process.exit(1); });
