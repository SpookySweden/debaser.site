// THE ONLY WAY a page of this bench is run on the small chip: node Temp/swift-ground/run.cjs <page> [seconds]
// It refuses while a file named in SWIFT_HOLD is there, looks again every second while it runs, and then closes its own browser at once and throws the numbers away.
const fs = require('node:fs'), path = require('node:path'), hold = process.env.SWIFT_HOLD, held = () => !!hold && fs.existsSync(hold);
if (!hold) { console.error('SWIFT_HOLD is not set: say which file means "not now".'); process.exit(3); }
if (held()) { console.error('NOT NOW: the machine is wanted for something else.'); process.exit(4); }
const pw = require('playwright-core'), exe = process.env.SWIFT_EXE || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', page0 = path.join(__dirname, 'out', `${process.argv[2]}.html`), limit = Number(process.argv[3] || 70) * 1000;
(async () => {
  const b = await pw.chromium.launch({ executablePath: exe, headless: false, args: process.env.SWIFT_EXE ? ['--headless=new', '--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--headless=new', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--disable-background-timer-throttling'] }), t0 = Date.now(); let stopped = false, text = '', state = '';
  try {
    const p = await b.newPage(); p.on('pageerror', (e) => console.log('ERR', String(e).slice(0, 300))); await p.goto(`file:///${page0.replace(/\\/g, '/')}`);
    while (Date.now() - t0 < limit) { await new Promise((r) => setTimeout(r, 1000)); if (held()) { stopped = true; break; } [state, text] = await p.evaluate(() => [document.getElementById('say').textContent, document.getElementById('out').value]); if (/^finished/.test(state)) break; }
    if (!stopped) await p.screenshot({ path: path.join(__dirname, 'out', `${process.argv[2]}.png`) });
  } finally { await b.close(); }
  if (stopped) { console.log('STOPPED: the machine was wanted. These numbers do not count.'); process.exit(4); }
  console.log(`${((Date.now() - t0) / 1000).toFixed(0)} s | ${state}\n${text}`); process.exit(0);
})().catch((e) => { console.error(String(e).slice(0, 400)); process.exit(1); });
