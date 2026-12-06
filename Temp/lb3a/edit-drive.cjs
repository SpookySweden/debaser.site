const fs = require('fs');
const f = 'scripts/drive-leaguebot-builds.cjs';
let s = fs.readFileSync(f, 'utf8');
const rep = (a, b) => { if (!s.includes(a)) throw new Error('missing: ' + a.slice(0, 70)); s = s.replace(a, b); };
rep(`check((await page.locator('[data-fb-tag="burst"]').getAttribute('data-explain'))?.includes('Deals most of its damage') || (await page.locator('[data-fb-tag="burst"]').getAttribute('title'))?.includes('Deals most of its damage') || (await page.locator('[data-fb-tag="burst"]').getAttribute('aria-describedby')) !== null, "each tag key explains what the tag means");`,
`const burstKey = page.locator('[data-fb-card] [data-fb-tag="burst"]');
    check((await burstKey.getAttribute('data-explain')) === 'Lists every build tagged BURST.' && (await burstKey.getAttribute('data-explain-why')) === 'Deals most of its damage in one quick combo.', "each tag key says what pressing it does and what the tag means");`);
rep(`check(/^Deals most of its damage in one quick combo\.$/.test(await oneLine('[data-fb-tagged] h3 ~ p, [data-fb-tagged] > p')) || (await oneLine('[data-fb-tagged]')).includes('Deals most of its damage in one quick combo.'), "the tag's meaning stands under the title");`,
`check((await oneLine('[data-fb-tagged-means]')) === 'Deals most of its damage in one quick combo.', "the tag's meaning stands under the title");`);
fs.writeFileSync(f, s);
console.log('ok');
