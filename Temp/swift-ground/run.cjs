// THE ONLY WAY a page of this bench is run on the small chip: node Temp/swift-ground/run.cjs <page> [seconds]
// It refuses while a file named in SWIFT_HOLD is there, looks again every second while it runs, and then closes its own browser at once and throws the numbers away.
require('./not-on-server.cjs');
const fs = require('node:fs'), path = require('node:path'), hold = process.env.SWIFT_HOLD, held = () => !!hold && fs.existsSync(hold);
if (!hold) { console.error('SWIFT_HOLD is not set: say which file means "not now".'); process.exit(3); }
if (held()) { console.error('NOT NOW: the machine is wanted for something else.'); process.exit(4); }
const pw = require('playwright-core'), exe = process.env.SWIFT_EXE || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', page0 = path.join(__dirname, 'out', `${process.argv[2]}.html`), limit = Number(process.argv[3] || 70) * 1000;
// One page at a time: a second one waits for the first (out/chip.lock holds its number).
const lock = path.join(__dirname, 'out', 'chip.lock'), mine = () => { try { fs.writeFileSync(lock, String(process.pid), { flag: 'wx' }); return true; } catch { let p = 0; try { p = Number(fs.readFileSync(lock, 'utf8')); process.kill(p, 0); return false; } catch { try { if (Number(fs.readFileSync(lock, 'utf8')) === p) fs.unlinkSync(lock); } catch { /* gone already */ } return false; } } };
process.on('exit', () => { try { if (Number(fs.readFileSync(lock, 'utf8')) === process.pid) fs.unlinkSync(lock); } catch { /* not mine */ } });
(async () => {
  while (!mine()) await new Promise((r) => setTimeout(r, 2000)); if (held()) { console.error('NOT NOW: the machine is wanted for something else.'); process.exit(4); }
  const b = await pw.chromium.launch({ executablePath: exe, headless: false, args: process.env.SWIFT_EXE ? ['--headless=new', '--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--headless=new', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--disable-background-timer-throttling'] }), t0 = Date.now(); let stopped = false, text = '', state = '';
  try {
    const p = await b.newPage(); p.on('pageerror', (e) => console.log('ERR', String(e).slice(0, 300))); const cdp = process.env.SWIFT_PROFILE ? await p.context().newCDPSession(p) : null; await p.goto(`file:///${page0.replace(/\\/g, '/')}#${process.env.SWIFT_HASH || ''}`); if (cdp) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 }); await cdp.send('Profiler.start'); }
    while (Date.now() - t0 < limit) { await new Promise((r) => setTimeout(r, 1000)); if (held()) { stopped = true; break; } [state, text] = await p.evaluate(() => [document.getElementById('say').textContent, document.getElementById('out').value]); if (/^(finished|Done|It stopped)/.test(state)) break; }
    if (cdp && !stopped) { const { profile: P } = await cdp.send('Profiler.stop'), by = new Map(), dt = P.timeDeltas; const id = new Map(P.nodes.map((n) => [n.id, n])); P.samples.forEach((s, k) => { const n = id.get(s), c = n.callFrame, name = `${c.functionName || '(no name)'}:${c.lineNumber + 1}`; by.set(name, (by.get(name) ?? 0) + dt[k] / 1000); }); const all = [...by.values()].reduce((a, b) => a + b, 0); text += `\n\nTHE BROWSER'S OWN COUNT, the whole page from start to finish (${Math.round(all)} ms)\n` + [...by].sort((a, b) => b[1] - a[1]).slice(0, 24).map(([n, ms]) => `   ${n.padEnd(34)} ${ms.toFixed(0).padStart(7)} ms  ${(100 * ms / all).toFixed(1)}`).join('\n'); }
    if (!stopped) { const own = await p.evaluate(() => window.PNG || ''), to = path.join(__dirname, 'out', `${process.argv[2]}.png`); for (const [n, u] of Object.entries(await p.evaluate(() => window.PNGS || {}))) fs.writeFileSync(path.join(__dirname, 'out', `${process.argv[2]}-${n}.png`), Buffer.from(u.split(',')[1], 'base64')); if (own) fs.writeFileSync(to, Buffer.from(own.split(',')[1], 'base64')); else await p.screenshot({ path: to }); }
  } finally { await b.close(); }
  if (stopped) { console.log('STOPPED: the machine was wanted. These numbers do not count.'); process.exit(4); }
  console.log(`${((Date.now() - t0) / 1000).toFixed(0)} s | ${state}\n${text}`); process.exit(0);
})().catch((e) => { console.error(String(e).slice(0, 400)); process.exit(1); });
