// Card 1 in scripts/drive-cyclical.cjs: SANDBOX opens at 1 HOUR/S; x1K is a place on the ASKED slider (three powers of ten
// past LIVE's tick), not a key.
const fs = require('fs');
const f = process.argv[2] || 'scripts/drive-cyclical.cjs';
let s = fs.readFileSync(f, 'utf8');
const nl = s.includes('\r\n') ? '\r\n' : '\n';
s = s.replace(/\r\n/g, '\n');
const rep = (a, b) => { if (s.split(a).length !== 2) throw new Error(a.slice(0, 100)); s = s.replace(a, b); };
rep(`      assert.equal(now.speed, 'x1', 'from the moment shown, on your own clock at x1');`,
    `      assert.equal(now.speed, '1 HOUR/S', 'from the moment shown, on your own clock at 1 HOUR/S (card 1)');`);
rep(`      await page.locator('[data-sandbox-key="x1K"]').click();`,
    `      const liveAt = Number(await page.locator('[data-sandbox-pace]').getAttribute('data-live-at'));
      await page.locator('[data-sandbox-pace]').fill(String(liveAt + 3));`);
fs.writeFileSync(f, s.replace(/\n/g, nl));
console.log('ok', f);
