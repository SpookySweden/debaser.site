/* eslint-disable */
/* A card's picture laid on the sky's own canvas, in a worker as on the site: which ways arrive? node Temp/WHOLE-UNIVERSE/laid.cjs [--soft]
   Each way fills a hidden WebGPU canvas with one colour and lays it on a plain 2D canvas that the page shows; asked afterwards are the 2D canvas itself and the page's picture. */
'use strict';
const http = require('node:http'), path = require('node:path');
const { chromium } = require('playwright-core');
const { findChrome } = require(path.join(__dirname, '../../scripts/browser.cjs'));
const soft = process.argv.includes('--soft');
const WORKER = `
const W = 600, H = 323;
const WAYS = {
  'as it is (DRAW alone, sized after)': { usage: 16 },
  'DRAW and FROM': { usage: 17 },
  'DRAW and LOOK': { usage: 20 },
  'DRAW, FROM and LOOK': { usage: 21 },
  'sized before it is set up': { usage: 16, first: true },
  'set up anew after each sizing': { usage: 16, again: true },
  'the card\\'s own order of colours': { usage: 16, own: true },
  'handed over as a bitmap': { usage: 16, bitmap: true },
  'laid one picture later': { usage: 16, later: true },
  'no copy, laid over': { usage: 16, over: true },
};
onmessage = async ({ data }) => {
  const said = [];
  try {
    const adapter = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' });
    if (!adapter) return postMessage({ said: ['no WebGPU here'] });
    said.push('card: ' + adapter.info?.vendor + ' ' + adapter.info?.architecture);
    const on = await adapter.requestDevice();
    on.addEventListener('uncapturederror', (e) => said.push('ERROR ' + e.error.message.slice(0, 300)));
    for (const [n, name] of Object.keys(WAYS).entries()) {
      const way = WAYS[name], format = way.own ? navigator.gpu.getPreferredCanvasFormat() : 'rgba8unorm';
      const seen = data.canvases[n], context = seen.getContext('2d');
      seen.width = W; seen.height = H;
      // (As the sky does, for a while before the card comes.)
      const image = context.createImageData(W, H);
      for (let i = 0; i < 8; i += 1) { new Uint32Array(image.data.buffer).fill(0xff203040); context.putImageData(image, 0, 0); await new Promise((r) => setTimeout(r, 8)); }
      const hidden = new OffscreenCanvas(way.first ? W : 1, way.first ? H : 1), paper = hidden.getContext('webgpu');
      const set = () => paper.configure({ device: on, format, usage: way.usage, alphaMode: 'opaque' });
      set();
      await new Promise((r) => setTimeout(r, 30));
      if (!way.first) Object.assign(hidden, { width: W, height: H });
      if (way.again) set();
      for (let i = 0; i < 4; i += 1) {
        const e = on.createCommandEncoder();
        const lay = () => { context.globalCompositeOperation = way.over ? 'source-over' : 'copy'; context.imageSmoothingEnabled = false; let what = hidden; if (way.bitmap) what = hidden.transferToImageBitmap(); context.drawImage(what, 0, 0); context.globalCompositeOperation = 'source-over'; };
        if (way.later && i > 0) lay();
        e.beginRenderPass({ colorAttachments: [{ view: paper.getCurrentTexture().createView(), loadOp: 'clear', storeOp: 'store', clearValue: [1, 0.5, 0.25, 1] }] }).end();
        on.queue.submit([e.finish()]);
        if (!way.later) lay();
        await new Promise((r) => setTimeout(r, 40));
      }
      const px = context.getImageData(W / 2, H / 2, 1, 1).data;
      said.push(name + ': the sky holds ' + [...px].join(','));
    }
  } catch (e) { said.push('THROWN ' + (e?.message ?? e)); }
  postMessage({ said, names: Object.keys(WAYS) });
};`;
const PAGE = `<!doctype html><body style="margin:0;background:#000"><script>
window.go = () => new Promise((done) => { const worker = new Worker('/w.js'); const shown = Array.from({ length: 10 }, () => { const c = document.createElement('canvas'); c.style.cssText = 'width:120px;height:60px;display:inline-block'; document.body.append(c); return c; }); const canvases = shown.map((c) => c.transferControlToOffscreen());
worker.onmessage = (e) => done({ ...e.data, at: shown.map((c) => { const b = c.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; }) }); worker.postMessage({ canvases }, canvases); });</script>`;
(async () => {
  const server = http.createServer((ask, give) => { const js = ask.url === '/w.js'; give.writeHead(200, { 'content-type': js ? 'text/javascript' : 'text/html' }); give.end(js ? WORKER : PAGE); });
  await new Promise((r) => server.listen(0, r));
  const browser = await chromium.launch({ executablePath: findChrome(), args: ['--ignore-gpu-blocklist', '--no-sandbox', '--mute-audio', ...(soft ? ['--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--enable-features=Vulkan', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--enable-gpu'])] });
  try {
    const page = await browser.newPage({ viewport: { width: 700, height: 200 } });
    await page.goto(`http://localhost:${server.address().port}/`);
    const { said, names, at } = await page.evaluate(() => window.go());
    await page.waitForTimeout(500);
    for (const line of said) console.log(line);
    const sharp = require('sharp');
    const { data, info } = await sharp(await page.screenshot()).raw().toBuffer({ resolveWithObject: true });
    for (const [n, [x, y]] of (names ? at : []).entries()) { const i = (Math.round(y) * info.width + Math.round(x)) * info.channels; console.log(`the page shows ${data[i]},${data[i + 1]},${data[i + 2]}   ${names[n]}`); }
  } finally { await browser.close(); server.close(); }
})().catch((e) => { console.error(e); process.exit(1); });
