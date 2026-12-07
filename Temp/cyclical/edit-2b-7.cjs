// Push 2b: the drive's windows-hidden pictures (bare) move to a pass of their own after every assertion of step 10. Hiding the
// windows mid-visit re-centres STARFIELDPLUS's visit (the whole screen is free), and after that two ESCs from a planet's air
// did not leave the visit (drive-2b-2/4/5; without the pictures it passes, drive-2b-3/6). The debug lines go.
const fs = require('node:fs');
const FILE = 'scripts/drive-cyclical.cjs';
let s = fs.readFileSync(FILE, 'utf8').replace(/\r\n/g, '\n');
const swap = (from, to) => {
  if (s.split(from).length !== 2) throw new Error(`not found once: ${from.slice(0, 60)}`);
  s = s.replace(from, () => to);
};
swap("      await bare('cyclical-dive-galaxy');\n", "      if (keepShots) await page.screenshot({ path: path.join(SHOTS, 'cyclical-dive-galaxy.png') });\n");
swap("      await bare('cyclical-dive-planet');\n", "      if (keepShots) await page.screenshot({ path: path.join(SHOTS, 'cyclical-dive-planet.png') });\n");
swap("      await bare('cyclical-dive-skyline-bare');\n", '');
swap("      await bare('cyclical-dive-air-bare');\n", '');
const a = s.indexOf('      // DEBUG-ESC (push 2b, to be removed)');
const b = s.indexOf("      await sky('Escape');\n      await sleep(5000);");
if (a < 0 || b < a) throw new Error('debug block not found');
s = s.slice(0, a) + s.slice(b);
swap(
  "      await sky('Escape');\n      await sleep(5000);\n      const at1 = await meter();\n      await sky('Escape');\n      await sleep(3000);\n      at = await meter();\n      const escs = await page.evaluate(() => `${window.__esc.join('; ')} | sent ${JSON.stringify(window.__sent)} drawn ${window.__drawn}`);\n",
  "      await sky('Escape');\n      await sleep(5000);\n      await sky('Escape');\n      await sleep(3000);\n      at = await meter();\n",
);
swap(
  " STARFIELDPLUS's open sky (${at.slice(0, 100)}) [after one: ${at1.slice(0, 100)}] [${escs}] [${await page.evaluate(() => [...document.querySelectorAll('[data-dock-window]')].map((e) => e.getAttribute('data-dock-window')).join(','))}]`);",
  " STARFIELDPLUS's open sky (${at.slice(0, 100)})`);",
);
swap(
  "      await bare('cyclical-dive-galaxy-2');\n      assert.deepEqual(errors, [], 'no page errors (the dive)');\n",
  `      assert.deepEqual(errors, [], 'no page errors (the dive)');
      // The pictures with every window put away (--shots), last, after every promise above: hiding the windows mid-visit
      // re-centres the visit on the whole screen, and the ESCs from a planet's air are proved on the page as people have it.
      // Here, in the second galaxy: round its sun, then FIND and FOLLOW, at SKYLINE, and down in the air.
      if (keepShots) {
        await bare('cyclical-dive-galaxy-2');
        await sheet();
        await page.locator(\`\${SETTINGS} [data-backdrop-knob="nearest"]\`).click();
        await sleep(5000);
        await page.locator(\`\${SETTINGS} [data-backdrop-knob="follow"]\`).click();
        await sleep(4000);
        await shut();
        await bare('cyclical-dive-planet-bare');
        await bare('cyclical-dive-skyline-bare');
        for (let n = 0; n < 24; n += 1) {
          await sky('=');
          await sleep(150);
        }
        await sleep(5000);
        await bare('cyclical-dive-air-bare');
      }
`,
);
fs.writeFileSync(FILE, s);
console.log('ok');
