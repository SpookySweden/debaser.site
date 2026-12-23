/*
 * Writes `google-fonts.cjs`: Google's answers for the faces `app/theme/fonts.ts` loads, kept, for the test servers and the fleet's builds only.
 *
 * Why (2026-12-23): now and then Google Fonts gives a font's address as `/l/font?kit=...&skey=...`, and Next 16.3.5 can't read that ("next/font/google
 * queries have exactly one entry"): the page answers 500 for as long as that server runs. 4 of 13 browser jobs were lost to it in one half hour. It is
 * Next's own fault, vercel/next.js issue 99114, mended in later versions: when the site's Next has the mend, both files can go.
 * With NEXT_FONT_GOOGLE_MOCKED_RESPONSES set to `google-fonts.cjs`, Next takes the answer from there; the font files themselves still come from Google, the same ones.
 *
 *   node Temp/google-fonts-ask.cjs     after a face, a weight or a display in fonts.ts changes (the server then says `url not found`)
 */
const fs = require('node:fs');
const path = require('node:path');
/** Each face as Next asks for it. */
const ASKED = ['IBM+Plex+Mono:wght@400', 'IBM+Plex+Sans:wght@400;600', 'Pixelify+Sans:wght@400'].map((family) => `https://fonts.googleapis.com/css2?family=${family}&display=swap`);
/** Next's own words for itself: what Google sends hangs on it. */
const AGENT = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/104.0.0.0 Safari/537.36';
(async () => {
  const kept = {};
  for (const url of ASKED) {
    for (let k = 0; k < 20 && kept[url] === undefined; k += 1) {
      const answer = await fetch(url, { headers: { 'User-Agent': AGENT } });
      const css = await answer.text();
      const files = [...css.matchAll(/url\(([^)]*)\)/g)].map((m) => m[1]);
      if (answer.ok && files.length > 0 && files.every((file) => /^https:\/\/fonts\.gstatic\.com\/s\/[^?&]+\.woff2$/.test(file))) kept[url] = css;
    }
    if (kept[url] === undefined) throw new Error(`no plain answer for ${url}`);
  }
  fs.writeFileSync(path.join(__dirname, 'google-fonts.cjs'), `// Google Fonts' answers, kept: written by google-fonts-ask.cjs, which says why. Not by hand.\nmodule.exports = ${JSON.stringify(kept, null, 2)};\n`);
  console.log(`${Object.keys(kept).length} faces kept`);
})();
