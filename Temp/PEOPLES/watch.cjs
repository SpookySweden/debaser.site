/**
 * THE FILM WATCHED ONCE TO ITS END in a real browser (Edge, else Chrome), at its own pace, as a visitor sees it:
 *   node Temp/PEOPLES/watch.cjs Temp/PEOPLES/out/film.html Temp/PEOPLES/out/sheet.png
 * Says: did it play to the end, was any picture late, did two names ever lie on each other, how many words a second each line asks, any error. Then ten stills,
 * every four seconds, each at full size, numbered, on one sheet.
 */
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');
const sharp = require('sharp');

const [page_, sheet] = process.argv.slice(2).map((f) => path.resolve(f));
const exe = ['C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', '/usr/bin/microsoft-edge', '/usr/bin/google-chrome'].find((f) => fs.existsSync(f));
(async () => {
  const browser = await chromium.launch({ executablePath: exe, headless: true });
  const page = await browser.newPage({ viewport: { width: 1640, height: 1100 }, reducedMotion: 'no-preference' });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message)));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto(`file:///${page_.replace(/\\/g, '/')}`);
  const seen = await page.evaluate(
    () =>
      new Promise((done) => {
        const bar = document.getElementById('bar'), key = document.getElementById('key');
        const gaps = [], over = new Set();
        let last = performance.now();
        const from = last;
        const look = (now) => {
          gaps.push(now - last);
          last = now;
          const names = window.NAMES ?? [];
          for (let i = 0; i < names.length; i += 1) for (let k = 0; k < i; k += 1) { const [a, b] = [names[i], names[k]]; if (Math.abs(a[1] - b[1]) < 34 && a[0] < b[0] + b[2] && b[0] < a[0] + a[2]) over.add(`${a[3]} on ${b[3]} at second ${Number(bar.value).toFixed(1)}`); }
          if (key.textContent === 'Again' || now - from > 70_000) done({ ended: key.textContent, at: Number(bar.value), took: (now - from) / 1000, pictures: gaps.length, late: gaps.filter((g) => g > 34).length, worst: Math.max(...gaps.slice(5)), over: [...over] });
          else requestAnimationFrame(look);
        };
        requestAnimationFrame(look);
      }),
  );
  const lines = await page.evaluate(() => beats.map((b, i) => { const stands = (beats[i + 1]?.at ?? TOTAL) - b.at; return { at: b.at, stands, words: `${b.big} ${b.small}`.split(' ').length, text: `${b.big} ${b.small}` }; }));
  console.log(`${path.basename(exe)} ${browser.version()}: ${seen.ended === 'Again' ? 'played to its end' : 'DID NOT END'} (second ${seen.at} of the film after ${seen.took.toFixed(1)} s), ${seen.pictures} pictures, ${seen.late} late, the worst ${seen.worst.toFixed(0)} ms`);
  console.log(`names on each other: ${seen.over.length === 0 ? 'never' : seen.over.slice(0, 6).join('; ')}`);
  for (const l of lines) console.log(`${l.at.toFixed(1).padStart(5)} s, stands ${l.stands.toFixed(1)} s, ${(l.words / l.stands).toFixed(1)} words a second: ${l.text}`);
  console.log(`errors: ${errors.length === 0 ? 'none' : errors.join(' | ')}`);
  const stills = [];
  for (let n = 0; n < 10; n += 1) {
    const t = 2 + n * 4;
    const url = await page.evaluate((at_) => { window.STILL = true; window.FILM.draw(at_); return window.FILM.canvas.toDataURL('image/png'); }, t);
    const label = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900"><rect x="1380" y="20" width="200" height="56" fill="#f2f0e6"/><text x="1480" y="60" font-family="Arial" font-size="38" font-weight="700" text-anchor="middle" fill="#07070d">${n + 1}: ${t} s</text></svg>`);
    stills.push({ input: await sharp(Buffer.from(url.split(',')[1], 'base64')).composite([{ input: label }]).png().toBuffer(), left: (n % 2) * 1620, top: Math.floor(n / 2) * 920 });
  }
  fs.mkdirSync(path.dirname(sheet), { recursive: true });
  await sharp({ create: { width: 3220, height: 4580, channels: 3, background: '#3a3d4a' } }).composite(stills).png().toFile(sheet);
  await browser.close();
  const slow = lines.filter((l) => l.words / l.stands > 3.2).length;
  console.log(`sheet: ${sheet}; lines too quick to read: ${slow}`);
  process.exit(seen.ended === 'Again' && errors.length === 0 && seen.over.length === 0 && slow === 0 ? 0 : 1);
})();
