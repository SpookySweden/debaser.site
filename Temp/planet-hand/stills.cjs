// The page in a real browser, off this machine: pictures of one hand's work. node Temp/planet-hand/stills.cjs <scene> [width height]
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { chromium } = require('playwright-core');
const scene = process.argv[2] || 'first', width = Number(process.argv[3]) || 1920, height = Number(process.argv[4]) || 1080;
const channel = process.env.PH_BROWSER || 'chrome', tag = `${scene}${channel === 'chrome' ? '' : '-' + channel}${width === 1920 ? '' : '-' + width}`;
const OUT = join(__dirname, '../shots-planet-hand'); mkdirSync(OUT, { recursive: true });
require('node:child_process').execFileSync(process.execPath, [join(__dirname, 'build.cjs')], { stdio: 'inherit' });
(async () => {
  const browser = await chromium.launch({ channel, headless: true });
  const page = await browser.newPage({ viewport: { width, height } });
  const wrong = []; page.on('pageerror', (e) => wrong.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') wrong.push(m.text()); });
  await page.goto('file://' + join(__dirname, 'out/planet-hand.html').replace(/\\/g, '/') + (scene.startsWith('motion-') ? '?dot=4' : ''));
  await page.waitForFunction(() => document.getElementById('say').textContent.includes('HOLD THE MOUSE'), null, { timeout: 60000 });
  const wait = (ms) => page.waitForTimeout(ms);
  const shot = async (name) => { await page.screenshot({ path: join(OUT, `${tag}-${name}.png`) }); };
  const innerWidthOf = width, innerHeightOf = height;
  const mx = width / 2, my = height / 2;
  // Holds a hand on a place given as a share of the window, moving a little.
  const hold = async (key, x, y, ms, { button = 'left', wide = 0, to = null } = {}) => {
    await page.keyboard.press(key); for (let k = 0; k < Math.abs(wide); k += 1) await page.keyboard.press(wide < 0 ? '-' : '=');
    await page.mouse.move(x * width, y * height); await page.mouse.down({ button });
    const parts = Math.max(1, Math.round(ms / 100)); for (let k = 0; k < parts; k += 1) { const s = k / parts; await page.mouse.move((to ? x + (to[0] - x) * s : x) * width + (k % 2), (to ? y + (to[1] - y) * s : y) * height); await wait(100); }
    if (scene !== 'first') await shot(`${key}-held`);
    await page.mouse.up({ button });
  };
  const state = () => page.evaluate(() => ({ ms: document.getElementById('ms').textContent, rest: document.getElementById('rest').textContent, ok: document.getElementById('ok').textContent, met: document.getElementById('met').textContent, dot: HAND.S.dot, hz: (HAND.S.fps.reduce((a, b) => a + b, 0) / HAND.S.fps.length).toFixed(1) }));
  if (scene === 'first') { await wait(1500); await shot('0'); await page.keyboard.press('ArrowRight'); for (let k = 0; k < 5; k += 1) await page.keyboard.press('ArrowRight'); await wait(1500); await shot('1-turned'); for (let k = 0; k < 8; k += 1) await page.keyboard.press('ArrowUp'); await wait(900); await shot('2-near'); }
  if (scene === 'water') { await hold('1', 0.47, 0.4, 3500); await wait(1500); await shot('after'); await hold('4', 0.5, 0.5, 2500, { wide: -3, to: [0.6, 0.6] }); await wait(3000); await shot('dug'); }
  if (scene === 'sand') { await hold('2', 0.5, 0.55, 3000); await wait(2500); await shot('after'); await hold('3', 0.42, 0.5, 2500); await wait(2000); await shot('rock'); }
  if (scene === 'lava') { await hold('5', 0.48, 0.42, 3500); await wait(3000); await shot('after'); await wait(12000); await shot('later'); }
  if (scene === 'frost') { await hold('6', 0.6, 0.6, 3500, { wide: 10 }); await wait(500); await shot('after'); await wait(12000); await shot('later'); }
  if (scene === 'fire') { await hold('8', 0.45, 0.5, 900); await wait(3500); await shot('after'); await wait(9000); await shot('later'); await hold('7', 0.45, 0.5, 2500); await wait(9000); await shot('seeds'); }
  const push = async (name, ms) => { const b = page.getByRole('button', { name }); const r = await b.boundingBox(); await page.mouse.move(r.x + 9, r.y + 9); await page.mouse.down(); await wait(ms); await page.mouse.up(); };
  const signs = () => page.evaluate(() => [...document.querySelectorAll('#signs tr')].map((r) => r.innerText.replace(/\s+/g, ' ')).join(' | '));
  if (scene.startsWith('air-')) {
    await page.getByRole('button', { name: 'AIR', exact: true }).click(); await wait(700); await shot('0'); console.log('     at first: ' + await signs());
    if (scene === 'air-mars') await page.getByRole('button', { name: "MARS'S" }).click();
    if (scene === 'air-venus') await page.getByRole('button', { name: "VENUS'S" }).click();
    if (scene === 'air-ice') await push('Less sunlight', 2500);
    if (scene === 'air-carbon') await push('More carbon dioxide', 3000);
    await wait(9000); await shot('9s'); console.log('     after 9 s: ' + await signs());
    if (scene === 'air-venus' || scene === 'air-mars') { await page.getByRole('button', { name: 'OUR AIR' }).click(); await wait(25000); await shot('back'); console.log('     our air back, 25 s: ' + await signs()); }
    if (scene === 'air-ice') { await push('More sunlight', 2450); await wait(12000); await shot('sun-back'); console.log('     the sun back: ' + await signs()); }
  }
  if (scene.startsWith('motion-')) {
    // Ten seconds, picture by picture: what changes, and what changes and goes straight back (flicker).
    const kind = scene.slice(7);
    if (kind === 'still') await page.getByRole('button', { name: 'STOP' }).click();
    if (kind !== 'far' && kind !== 'still') for (let k = 0; k < 9; k += 1) await page.keyboard.press('ArrowUp');
    await page.mouse.move(mx, height - 4); await wait(5200);
    const got = await page.evaluate((kind) => new Promise((done) => {
      const E = HAND.eye, S = HAND.S, n = E.W * E.Hh, a = new Int32Array(n), b = new Int32Array(n), heat = new Uint16Array(n);
      const cw = 160, ch = 90, sheet = new ImageData(cw * 10, ch * 10), sp = new Int32Array(sheet.data.buffer), ox = (E.W - cw) >> 1, oy = (E.Hh - ch) >> 1;
      let f = 0, seen = 0, changed = 0, back = 0, most = 0; const began = performance.now(); let shots = 0;
      const each = () => {
        if (kind === 'turn') E.turn += 0.0007;
        const p = E.px; let c = 0, r = 0;
        if (f > 1) for (let i = 0; i < n; i += 1) { if (p[i] !== a[i]) { c += 1; if (p[i] === b[i]) { r += 1; heat[i] += 1; } } }
        if (f > 1) { seen += 1; changed += c; back += r; if (r > most) most = r; }
        b.set(a); a.set(p); f += 1;
        while (shots < 100 && performance.now() - began >= shots * 100) { for (let y = 0; y < ch; y += 1) for (let x = 0; x < cw; x += 1) sp[((shots / 10 | 0) * ch + y) * cw * 10 + (shots % 10) * cw + x] = p[(oy + y) * E.W + ox + x]; shots += 1; }
        if (performance.now() - began < 10000) return requestAnimationFrame(each);
        const pic = (img) => { const k = document.createElement('canvas'); k.width = img.width; k.height = img.height; k.getContext('2d').putImageData(img, 0, 0); return k.toDataURL('image/png').split(',')[1]; };
        const hot = new ImageData(E.W, E.Hh), hp = new Int32Array(hot.data.buffer); let worst = 0, over = 0;
        for (let i = 0; i < n; i += 1) { const h = heat[i]; if (h > worst) worst = h; if (h > 20) over += 1; const v = p[i]; hp[i] = h > 20 ? 0xff00ffff | 0 : h > 5 ? 0xffa000ff | 0 : (255 << 24) | (((v >> 16 & 255) >> 1) << 16) | (((v >> 8 & 255) >> 1) << 8) | ((v & 255) >> 1); }
        done({ pictures: seen, changed: (changed / seen / n * 100).toFixed(3), back: (back / seen / n * 100).toFixed(4), most, over, worst, sheet: pic(sheet), hot: pic(hot) });
      };
      requestAnimationFrame(each);
    }), kind);
    const { writeFileSync } = require('node:fs');
    writeFileSync(join(OUT, tag + '-strip.png'), Buffer.from(got.sheet, 'base64')); writeFileSync(join(OUT, tag + '-flicker.png'), Buffer.from(got.hot, 'base64')); await shot('end');
    console.log(`     by eye ${kind}: ${got.pictures} pictures, ${got.changed}% of the dots change from one to the next, ${got.back}% change and go straight back (${got.most} dots at worst); ${got.over} dots did it over 20 times, the worst ${got.worst}`);
  }
  if (scene === 'keys') {
    // Every control pressed once, by what it changes.
    const ask = (f) => page.evaluate(f); const say = (ok, w) => { console.log((ok ? 'ok  ' : 'FAIL') + ' ' + w); if (!ok) process.exitCode = 1; };
    await page.mouse.move(mx, my); let a = await ask(() => HAND.S.r); await page.mouse.wheel(0, -100); await wait(100); say(await ask(() => HAND.S.r) === a + 2, 'the wheel widens the hand');
    const put = () => ask(() => document.querySelector('#rows td:nth-child(2)').textContent);
    await page.mouse.down(); await wait(900); await page.mouse.up(); await wait(700); const got = await put(); say(got !== '+0', 'rain is written in the book: ' + got);
    await page.getByRole('button', { name: 'UNDO' }).click(); await wait(900); say(await put() === '+0', 'UNDO takes the stroke back: ' + await put());
    await page.mouse.move(mx, my); await page.mouse.down({ button: 'right' }); await wait(900); await page.mouse.up({ button: 'right' }); await wait(700); say((await put()).startsWith('-'), 'the right button takes water away: ' + await put());
    await page.getByRole('button', { name: 'STOP' }).click(); await wait(500); const t1 = await ask(() => HAND.S.answer.t); await wait(600); say(await ask(() => HAND.S.answer.t) === t1, 'STOP stops'); await page.getByRole('button', { name: 'RUN' }).click(); await wait(500); say(await ask(() => HAND.S.answer.t) > t1, 'RUN runs');
    { const boxes = await page.evaluate(() => ['left', 'book', 'foot', 'say'].map((id) => { const r = document.getElementById(id).getBoundingClientRect(); return [id, r.left, r.top, r.right, r.bottom]; })); const meet = []; for (const p of boxes) for (const q of boxes) if (p[0] < q[0] && p[1] < q[3] && q[1] < p[3] && p[2] < q[4] && q[2] < p[4]) meet.push(p[0] + ' on ' + q[0]); const outside = boxes.filter((p) => p[1] < 0 || p[3] > innerWidthOf || p[4] > innerHeightOf).map((p) => p[0]); say(!meet.length && !outside.length, 'LAND: nothing lies over anything else ' + meet.concat(outside).join(', '));
      await page.getByRole('button', { name: 'AIR', exact: true }).click(); await wait(900); const air = await page.evaluate(() => ['left', 'book', 'foot'].map((id) => { const r = document.getElementById(id).getBoundingClientRect(); return [r.top, r.bottom]; })); say(air[0][1] <= air[2][0] && air[1][1] <= air[2][0], 'AIR: its buttons end above the foot: ' + Math.round(air[0][1]) + ' and ' + Math.round(air[2][0])); await shot('air'); await page.getByRole('button', { name: "TITAN'S" }).click(); await wait(1500); say((await signs()).includes('1.4') || (await signs()).includes('1.5'), "TITAN'S air is lent: " + (await signs()).slice(0, 60)); await page.getByRole('button', { name: 'OUR AIR' }).click(); await page.getByRole('button', { name: 'LAND', exact: true }).click(); await wait(400); await shot('land'); }
    a = await ask(() => HAND.eye.dist); await page.getByRole('button', { name: 'FAR' }).click(); say(await ask(() => HAND.eye.dist) > a, 'FAR goes farther'); await page.getByRole('button', { name: 'NEAR' }).click(); say(Math.abs(await ask(() => HAND.eye.dist) - a) < a * 0.02, 'NEAR comes back');
    await page.getByRole('button', { name: 'TAKE BACK' }).click(); say(await ask(() => HAND.S.take), 'TAKE BACK is on'); await page.getByRole('button', { name: 'TAKE BACK' }).click();
    a = await ask(() => HAND.eye.turn); await page.getByRole('button', { name: 'TURN' }).click(); await wait(1200); say(Math.abs(await ask(() => HAND.eye.turn) - a) > 0.5, 'TURN turns');
    await page.getByRole('button', { name: 'NEW LAND' }).click(); await wait(300); await page.waitForFunction(() => document.getElementById('say').textContent.includes('HOLD THE MOUSE'), null, { timeout: 60000 }); await wait(1200); await shot('new-land'); say(await put() === '+0', 'NEW LAND begins a new book');
  }
  if (scene === 'old') { await page.getByText('FAST').click(); await wait(30000); await shot('after-30s-fast'); }
  console.log(`${scene}: ${JSON.stringify(await state())}`);
  if (wrong.length) { console.log('FAIL errors in the page: ' + wrong.slice(0, 5).join(' | ')); process.exitCode = 1; }
  await browser.close();
})().catch((e) => { console.log('FAIL ' + e.message); process.exit(1); });
