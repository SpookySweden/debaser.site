// DOES THE PAGE REST? How many pictures a second it asks the card for: walking, standing, out of sight of whoever opened it. The drawing itself is taken out (a machine without a card could not keep up), so what is counted is the page's own asking.
//   node Temp/valley/page/rest.cjs [place ...]      (at home: full speed walking, about 30 standing, none when another window is in front; on the moon, where nothing moves by itself: none standing either)
const { serve } = require('./serve.cjs'), { chromium } = require('playwright'), places = process.argv.slice(2).length ? process.argv.slice(2) : ['wet', 'airless'];
(async () => {
  const s = await serve(), b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let bad = 0;
  for (const place of places) {
    const p = await b.newPage({ viewport: { width: 700, height: 400 } }); await p.goto(`http://localhost:${s.port}/?cells=0&strong&place=${place}`, { timeout: 90000 }); await p.waitForFunction(() => window.valley && window.valley.cam, null, { timeout: 110000 });
    await p.evaluate(() => { const v = window.valley; v.draw = () => { v.stats.cpu = 0; v.stats.wait = 0; return null; }; }); await p.waitForFunction(() => window.valley.C.waits() === 0 && window.valley.helpers.waits() === 0, null, { timeout: 60000 }); await p.waitForTimeout(1500);
    const count = async (ms) => { const a = await p.evaluate(() => ({ ...window.valley.rest })); await p.waitForTimeout(ms); const c = await p.evaluate(() => ({ ...window.valley.rest })); return [((c.drawn - a.drawn) * 1000) / ms, ((c.asked - a.asked) * 1000) / ms]; };
    const still = await count(4000); await p.keyboard.down('w'); await p.waitForTimeout(300); const walk = await count(3000); await p.keyboard.up('w'); await p.waitForTimeout(800); await p.evaluate(() => window.dispatchEvent(new Event('blur'))); await p.waitForTimeout(4800); const away = await count(3000); await p.mouse.move(50, 60); await p.mouse.move(80, 90); await p.waitForTimeout(200); const back = await count(2000);
    const nothing = place === 'airless' || place === 'ice' || place === 'dry', ok = walk[0] > 0.9 * walk[1] && away[0] === 0 && (place === 'airless' || place === 'ice' ? still[0] === 0 : still[0] > 15 && still[0] < 34) ; void nothing; if (!ok) bad += 1;
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${place.padEnd(8)} pictures a second: walking ${walk[0].toFixed(0)} of ${walk[1].toFixed(0)}, standing ${still[0].toFixed(0)}, another window in front ${away[0].toFixed(0)}, the mouse back over it ${back[0].toFixed(0)}`); await p.close();
  }
  await b.close(); s.close(); process.exitCode = bad ? 1 : 0;
})();
