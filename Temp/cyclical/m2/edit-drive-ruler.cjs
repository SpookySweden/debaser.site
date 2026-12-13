// drive-cyclical: SCALE-STRETCH M2's ruler in a real browser: drawn in the cosmos, at the galaxy's far end and at a planet,
// its marker deeper each time; the planet's picture (--shots) shows it.
const fs = require('fs');
const path = require('path');
const f = path.join(__dirname, '..', '..', '..', 'scripts', 'drive-cyclical.cjs');
let s = fs.readFileSync(f, 'utf8');
const nl = s.includes('\r\n') ? '\r\n' : '\n';
s = s.replace(/\r\n/g, '\n');
const pairs = [
  ["      const STAGE_LINE = /^THIS GALAXY", `      // SCALE-STRETCH M2: the ruler down the right edge, where its marker is and which family is lit.
      const ruler = () =>
        page.evaluate(() => {
          const el = document.querySelector('[data-cyclical-ruler]');
          const mark = el?.querySelector('[data-ruler-at]');
          const box = el?.getBoundingClientRect();
          return el === null || el === undefined ? null : { at: Number(mark?.getAttribute('data-ruler-at')), band: el.getAttribute('data-ruler-band'), right: box.right, width: window.innerWidth, names: el.querySelectorAll('.cyclical-ruler-name').length };
        });
      const rulers = [];
      const STAGE_LINE = /^THIS GALAXY`],
  ["      // The = key, not +: Playwright reads a lone '+' as the joint of a key chord and presses nothing.\n", "      rulers.push(['cosmos', await ruler()]);\n      // The = key, not +: Playwright reads a lone '+' as the joint of a key chord and presses nothing.\n"],
  ["      galaxyLines.push(named.galaxy);\n      if (keepShots) await page.screenshot({ path: path.join(SHOTS, 'cyclical-dive-galaxy.png') });\n", "      galaxyLines.push(named.galaxy);\n      rulers.push(['galaxy', await ruler()]);\n      if (keepShots) await page.screenshot({ path: path.join(SHOTS, 'cyclical-dive-galaxy.png') });\n"],
  ["      assert.ok(named.title !== null && named.title.endsWith(' · PLANET'), `the title says PLANET while one is followed (${named.title})`);\n", `      assert.ok(named.title !== null && named.title.endsWith(' · PLANET'), \`the title says PLANET while one is followed (\${named.title})\`);
      rulers.push(['planet', await ruler()]);
      console.log(\`      ruler: \${rulers.map(([k, r]) => \`\${k} \${r === null ? 'none' : \`\${r.at.toFixed(3)} \${r.band}\`}\`).join(' / ')}\`);
      assert.ok(rulers.every(([, r]) => r !== null && r.names === 6 && r.right <= r.width && r.right > r.width - 80), 'M2: the ruler is drawn at the right edge with its six families, in the cosmos, the galaxy and at a planet');
      assert.ok(rulers[0][1].at === 0 && rulers[0][1].band === 'GALAXY', 'M2: in the cosmos the marker is held at the top');
      assert.ok(rulers[2][1].at > rulers[1][1].at, 'M2: at a planet the marker is further down than at the galaxy');
`],
];
for (const [a, b] of pairs) {
  if (s.split(a).length !== 2) throw new Error('anchor ' + a.slice(0, 60));
  s = s.replace(a, b);
}
fs.writeFileSync(f, s.replace(/\n/g, nl));
console.log('ok');
