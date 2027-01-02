/* eslint-disable */
/* DOES THE CARD'S PICTURE LAND? The site's own drawer (whole-drawer.ts, whole-card.ts) and its own laying-down (whole-hand.ts) in a worker, on a canvas of the page's, with universe 674;
   then the sky's canvas is read and held against what the card itself holds (`card.read()`), cell for cell.
   node Temp/WHOLE-UNIVERSE/lands.cjs [--soft 1] [--file Temp/WHOLE-UNIVERSE/shelf/4/674.whole] [--plant 1: the laying-down left out, which has to be seen] */
'use strict';
const http = require('node:http'), path = require('node:path'), fs = require('node:fs'), zlib = require('node:zlib');
const { chromium } = require('playwright-core');
const { bundle, CHROME } = require('../WHOLE-CARD/bundle.cjs');
const opt = (name, or) => (process.argv.includes(`--${name}`) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : or);
const soft = opt('soft', '0') === '1', raw = zlib.gunzipSync(fs.readFileSync(opt('file', path.join(__dirname, 'shelf/4/674.whole'))));
const swap = (file, from, to) => (name, text) => { if (name !== file) return text; if (!text.includes(from)) throw Error(`"${from}" is not in ${file} any more`); return text.replace(from, () => to); };
const WAYS = { 'as the site does it': opt('plant', '0') === '1' ? swap('whole-hand', 'onto.putImageData(', 'void (') : undefined };
const WORKER = (code) => `${code}
const W = 600, H = 323;
onmessage = async ({ data }) => {
  const said = [], say = (t) => said.push(t);
  let red = 0;
  try {
    const P = load('whole-points'), M = load('whole-matter'), D = load('whole-drawer'), L = load('whole-laws'), HAND = load('whole-hand');
    const t0 = performance.now(), file = await (await fetch('/matter')).arrayBuffer(), t1 = performance.now(), matter = M.matterOf(P.readTable(file));
    say('the file ' + Math.round(t1 - t0) + ' ms, the matter made ready ' + Math.round(performance.now() - t1) + ' ms');
    const sky = data.canvas, context = sky.getContext('2d');
    sky.width = W; sky.height = H;
    const image = context.createImageData(W, H);
    for (let i = 0; i < 8; i += 1) { new Uint32Array(image.data.buffer).fill(0xff203040); context.putImageData(image, 0, 0); await new Promise((r) => setTimeout(r, 8)); }
    const began = performance.now(), drawer = D.newDrawer(data.soft);
    for (let i = 0; i < 400 && drawer.state === 'looks'; i += 1) await new Promise((r) => setTimeout(r, 50));
    if (drawer.state !== 'card') { say('no card: ' + drawer.why); postMessage({ said, red: 1 }); return; }
    say('the card made ready ' + Math.round(performance.now() - began) + ' ms');
    for (const wide of [3, 1, 1 / 4, 1 / 16]) {
      const first = performance.now();
      // (Turned a little for a few pictures, as on the road, and then held.)
      let ask = null;
      for (let i = 0; i < 6; i += 1) {
        ask = { grown: data.grown, eye: L.eyeAt([0.078, 0.021, -0.423], wide, 0.5 + Math.min(i, 3) * 0.01, 0.25, W, H), w: W, h: H, lit: 1, left: 0.6, ground: [3, 7, 5], light: 1 };
        if (!D.drawnByCard(drawer, matter, ask)) { say('the drawer gave up: ' + drawer.why); red += 1; break; }
        HAND.laidByHand(context);
        await drawer.card?.done();
        if (i === 0) say('the first picture there ' + Math.round(performance.now() - first) + ' ms');
        await new Promise((r) => setTimeout(r, 20));
      }
      for (let i = 0; i < 200 && drawer.at > 0; i += 1) await new Promise((r) => setTimeout(r, 20));
      if (drawer.card === null) break;
      const has = new Uint32Array(context.getImageData(0, 0, W, H).data.buffer), { px } = await drawer.card.read();
      let [off, lit, held] = [0, 0, 0];
      const bright = (v) => ((v & 255) + ((v >>> 8) & 255) + ((v >>> 16) & 255) > 60 ? 1 : 0);
      for (let i = 0; i < px.length; i += 1) { if (has[i] !== px[i]) off += 1; lit += bright(has[i]); held += bright(px[i]); }
      const per = (v) => ((100 * v) / px.length).toFixed(2), ok = off === 0 && held > px.length / 200;
      if (!ok) red += 1;
      say((ok ? 'ok   ' : 'RED  ') + wide + ' of a map: lit cells in a hundred, at the card ' + per(held) + ', in the sky ' + per(lit) + '; cells that differ ' + per(off) + '; the sky in its middle ' + (has[(H >> 1) * W + (W >> 1)] >>> 0).toString(16));
    }
  } catch (e) { say('THROWN ' + (e?.stack ?? e)); red += 1; }
  postMessage({ said, red });
};`;
const PAGE = `<!doctype html><body style="margin:0;background:#000"><script>window.go = (n, soft, grown) => new Promise((done) => { const c = document.createElement('canvas'); document.body.replaceChildren(c); const canvas = c.transferControlToOffscreen(), worker = new Worker('/w' + n + '.js'); worker.onmessage = (e) => { worker.terminate(); done(e.data); }; worker.onerror = (e) => done({ said: ['THROWN ' + e.message], red: 1 }); worker.postMessage({ canvas, soft, grown }, [canvas]); });</script>`;
(async () => {
  const R = require('../TRUE-WEB/kit.cjs').site('rails'), grown = 2 * R.movesAt(674, 24 / 60);
  const scripts = Object.values(WAYS).map((change) => WORKER(bundle(['whole-points', 'whole-matter', 'whole-drawer', 'whole-laws', 'whole-hand'], change)));
  const server = http.createServer((ask, give) => {
    const n = /^\/w(\d+)\.js$/.exec(ask.url ?? '')?.[1];
    if (ask.url === '/matter') return void give.end(raw);
    give.writeHead(200, { 'content-type': n === undefined ? 'text/html' : 'text/javascript' });
    give.end(n === undefined ? PAGE : scripts[Number(n)]);
  });
  await new Promise((r) => server.listen(0, r));
  const browser = await chromium.launch({ executablePath: CHROME, args: ['--ignore-gpu-blocklist', '--no-sandbox', '--mute-audio', ...(soft ? ['--enable-unsafe-swiftshader', '--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--enable-features=Vulkan'] : ['--enable-gpu'])] });
  let red = 0;
  try {
    const page = await browser.newPage({ viewport: { width: 700, height: 400 } });
    page.on('console', (m) => console.log('   page:', m.text().slice(0, 500)));
    await page.goto(`http://localhost:${server.address().port}/`);
    for (const [n, name] of Object.keys(WAYS).entries()) {
      console.log(`${name}:`);
      const got = await page.evaluate(([n, soft, grown]) => window.go(n, soft, grown), [n, soft, grown]);
      for (const line of got.said) console.log(`  ${line}`);
      if (n === 0) red = got.red;
    }
  } finally { await browser.close(); server.close(); }
  if (opt('plant', '0') === '1') { console.log(red > 0 ? 'ok   the picture that never landed was seen' : 'FAIL the plant was NOT seen'); process.exit(red > 0 ? 0 : 1); }
  process.exit(red > 0 ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
