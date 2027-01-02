/* The sheets of `folds.cjs` with their words on them: node Temp/nebula-near/folds-sheet.cjs <out folder> [folder=Temp/shots/near/folds] [name=folds] */
const fs = require('node:fs'), path = require('node:path'), { chromium } = require('playwright'), { ROOT } = require('../nebula-body/world.cjs');
const [out, ...rest] = process.argv.slice(2), opt = Object.fromEntries(rest.map((a) => a.split('='))), from = path.resolve(ROOT, opt.folder ?? 'Temp/shots/near/folds');
(async () => {
  const browser = await chromium.launch();
  fs.mkdirSync(out, { recursive: true });
  await Promise.all(['0', '1', '2', '3'].filter((g) => fs.existsSync(path.join(from, `cloud-${g}.png`))).map(async (g) => {
    const { rows, offs } = JSON.parse(fs.readFileSync(path.join(from, `cloud-${g}.json`), 'utf8')), [w, h] = [2424, rows.length * 331 - 8], page = await browser.newPage({ viewport: { width: w, height: h } });
    const word = (x, y, t) => `<div style="position:absolute;left:${x}px;top:${y}px;background:#030705;color:#d7e2dc;font:17px monospace;padding:3px 7px">${t}</div>`;
    await page.setContent(`<body style="margin:0;background:#030705"><img src="data:image/png;base64,${fs.readFileSync(path.join(from, `cloud-${g}.png`)).toString('base64')}" style="position:absolute;left:0;top:0">${rows.map((t, n) => word(0, n * 331, t)).join('')}${offs.map((o, k) => word(k * 608, 26, `cloud ${g}: ${o.toFixed(2)}${k === offs.length - 1 ? ', by the star' : ''}`)).join('')}</body>`);
    await page.screenshot({ path: path.join(out, `${opt.name ?? 'folds'}-cloud-${g}.jpg`), type: 'jpeg', quality: 80 });
  }));
  await browser.close();
})();
