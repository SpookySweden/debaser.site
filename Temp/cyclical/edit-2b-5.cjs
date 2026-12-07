// Push 2b: the drive's dive step takes its pictures with every window put away (the site's own SANDBOX rule,
// html[data-sandbox]), so the galaxy fills the frame (coordinator-1206), and dives into a second dot: another galaxy.
const fs = require('node:fs');
const file = 'scripts/drive-cyclical.cjs';
let s = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const swap = (from, to) => {
  if (!s.includes(from)) throw new Error('not found: ' + from.slice(0, 70));
  if (s.indexOf(from) !== s.lastIndexOf(from)) throw new Error('twice: ' + from.slice(0, 70));
  s = s.replace(from, () => to);
};
swap(`      const inside = (text) => /SYSTEMS IN VIEW/.test(text);`, `      const inside = (text) => /SYSTEMS IN VIEW/.test(text);
      // The pictures (--shots): every window put away by the site's own rule for SANDBOX (html[data-sandbox]: the windows, the
      // dock's row and the corner label), so the sky fills the frame; then back as it was.
      const bare = async (name) => {
        if (!keepShots) return;
        await page.evaluate(() => document.documentElement.setAttribute('data-sandbox', ''));
        await sleep(400);
        await page.screenshot({ path: path.join(SHOTS, \`\${name}.png\`) });
        await page.evaluate(() => document.documentElement.removeAttribute('data-sandbox'));
      };`);
swap(`      if (keepShots) await page.screenshot({ path: path.join(SHOTS, 'cyclical-dive-galaxy.png') });`, `      await bare('cyclical-dive-galaxy');`);
swap(`      if (keepShots) await page.screenshot({ path: path.join(SHOTS, 'cyclical-dive-planet.png') });
      const skyline = await whole(page, 'cyclical-dive-skyline');`, `      await bare('cyclical-dive-planet');
      const skyline = await whole(page, 'cyclical-dive-skyline');
      await bare('cyclical-dive-skyline-bare');`);
swap(`      const air = await whole(page, 'cyclical-dive-air');`, `      const air = await whole(page, 'cyclical-dive-air');
      await bare('cyclical-dive-air-bare');`);
swap(`      assert.ok(!inside(at), \`- at the far end of the PULL-BACK climbs back out (\${at.slice(0, 100)})\`);
      assert.deepEqual(errors, [], 'no page errors (the dive)');`, `      assert.ok(!inside(at), \`- at the far end of the PULL-BACK climbs back out (\${at.slice(0, 100)})\`);
      // Push 2b: another dot, another galaxy (its own seed: Temp/check-cyclical-dive.cjs, section 7). The arrows pan the web on
      // to other dots and = dives, until it lands round a sun of another name.
      let other = null;
      for (let n = 0; n < 8 && (other === null || other === sun); n += 1) {
        for (let k = 0; k < 3; k += 1) {
          await sky('ArrowLeft');
          await sleep(200);
        }
        await sky('=');
        await sleep(2000);
        at = await meter();
        other = inside(at) ? (/\\bAT ([A-Z][A-Z0-9'-]*)/.exec(at) ?? [null, null])[1] : null;
        if (other !== null && other !== sun) break;
        if (inside(at)) {
          await sky('-');
          await sleep(2500);
        }
      }
      assert.ok(other !== null && other !== sun, \`another dot dives into another galaxy (round \${other}, the first round \${sun})\`);
      await bare('cyclical-dive-galaxy-2');
      assert.deepEqual(errors, [], 'no page errors (the dive)');`);
swap("      pass(`THE DIVE: into a galaxy at ${sun}${tries > 0 ? ` (${tries} nudge${tries === 1 ? '' : 's'} to a dot)` : ''}; FIND then FOLLOW (${planet}); DESCENT into its air; ESC to SKYLINE, out of the visit, out onto the web; in again (${handover.fps.toFixed(1)} frames a second through the hand-over) and out with -`);",
  "      pass(`THE DIVE: into a galaxy at ${sun}${tries > 0 ? ` (${tries} nudge${tries === 1 ? '' : 's'} to a dot)` : ''}; FIND then FOLLOW (${planet}); DESCENT into its air; ESC to SKYLINE, out of the visit, out onto the web; in again (${handover.fps.toFixed(1)} frames a second through the hand-over) and out with -; another dot, another galaxy (round ${other})`);");
fs.writeFileSync(file, s);
console.log('ok');
