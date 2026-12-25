// A CHOSEN SUN ON THE PAGE ITSELF, turned toward a cloud: a mock dev server and a real browser (GitHub's computers: node scripts/fleet.cjs). Which suns stand where: `pairs.cjs`.
//   node Temp/NEBULA-LOOK/beside-page.cjs <folder> --cycle 464 --dot 4650 --sun 169 --yaw 2.105 --pitch -0.286 [--zooms 40,400]
const fs = require('node:fs'), path = require('node:path');
// (The switch handed out, in the script the browser gets: this copy of the tool only.)
const tool = path.join(__dirname, '..', 'look-at-it', 'omega.cjs'), mine = path.join(__dirname, '..', 'look-at-it', 'omega-switch.cjs');
let text = fs.readFileSync(tool, 'utf8').replace(/\r\n/g, '\n');
const at = "  if (process.argv.includes('--white'))";
if (text.split(at).length !== 2) throw new Error('omega.cjs has moved');
text = text.replace(at, () => `  swap(/const NEBULAE = \\{/, () => 'const NEBULAE = globalThis.__nebulae = {');\n  swap(/const NEBULAE_SEEN = \\{/, () => 'const NEBULAE_SEEN = globalThis.__nebulaeSeen = {');\n${at}`);
if (process.env.FLEET === '1') text = text.replace("require('playwright')", "require('playwright-core')").replace('chromium.launch({ args', "chromium.launch({ executablePath: '/usr/bin/google-chrome', args");
fs.writeFileSync(mine, text);
const { open, sleep } = require(mine);
const out = process.argv[2], arg = (n, or) => (process.argv.includes('--' + n) ? process.argv[process.argv.indexOf('--' + n) + 1] : or), [dot, sun, yaw, pitch] = ['dot', 'sun', 'yaw', 'pitch'].map((n) => Number(arg(n))), zooms = arg('zooms', '40,400').split(',').map(Number);
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const sky = await open({ at: 0.4, minutes: 60, theme: '' });
  try {
    await sleep(4000);
    await sky.into(dot);
    const g = await sky.see(); if (g.dot !== dot) throw new Error('in galaxy ' + g.dot + ', not ' + dot);
    console.log('RIDE in:', JSON.stringify(await sky.words()));
    await sky.fly(sun);
    for (const zoom of zooms) {
      const turn = () => sky.ask((q) => { const v = globalThis.__look.state.galaxy.visit; Object.assign(v, { yaw: q.yaw, pitch: q.pitch, zoom: q.zoom, shown: q.zoom }); delete v.aside; }, { yaw, pitch, zoom });
      await turn(); await sleep(3000); await turn();
      let seen = null; for (let n = 0; n < 60; n += 1) { await sleep(1500); seen = await sky.ask(() => ({ ...globalThis.__nebulaeSeen })); if (n > 12 && seen.sky && seen.waited === 0 && seen.within > 1) break; }
      await sleep(20_000); await turn(); await sleep(1200); await sky.hold(true); await sleep(1500);
      const light = await sky.ask(() => { const { pixels } = globalThis.__look; let n = 0; for (const c of pixels) if (c !== 0) n += (c & 255) + ((c >>> 8) & 255) + ((c >>> 16) & 255); return n / pixels.length; });
      await sky.page.screenshot({ path: path.join(out, `ride-${zoom}.png`) });
      const s = await sky.see(); console.log(`RIDE at sun ${s.system} (asked ${sun}), zoom ${s.zoom}, hour ${s.hour}: light a cell ${light.toFixed(1)}, ${JSON.stringify(seen)}`);
      await sky.hold(false);
    }
    console.log('RIDE errors', JSON.stringify(sky.errors));
  } finally { await sky.close(); }
})().then(() => process.exit(0), (e) => { console.log(`RED ${e.stack}`); process.exit(1); });
