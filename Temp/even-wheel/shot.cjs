/* A page made a picture: node Temp/even-wheel/shot.cjs in.html out.png */
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1500, height: 800 }, deviceScaleFactor: 1 }); await p.goto(`file://${require('node:path').resolve(process.argv[2])}`); await p.screenshot({ path: process.argv[3], fullPage: true }); await b.close(); })();
