/* The names the land's files are fetched by: each with the first 8 of its own sha-256, so that a browser or Cloudflare that keeps an old one for hours is never given it for the new (2026-12-25: old and new were mixed, and the land gave up).
 *   node Temp/fly-the-land/names.cjs          writes app/lib/backdrops/fly-the-land-names.ts from public/land/ (pack.cjs does it at its end) */
const fs = require('node:fs'), path = require('node:path'), { createHash } = require('node:crypto');
const ROOT = path.join(__dirname, '../..'), LAND = path.join(ROOT, 'public/land'), OUT = path.join(ROOT, 'app/lib/backdrops/fly-the-land-names.ts');
/** name -> the first 8 of its sha-256. */
const namesOf = (folder = LAND) => Object.fromEntries(fs.readdirSync(folder).filter((f) => f.endsWith('.bin')).sort().map((f) => [f, createHash('sha256').update(fs.readFileSync(path.join(folder, f))).digest('hex').slice(0, 8)]));
const textOf = (names) => `/** FLY THE LAND: which state of each of its files belongs to this build (the first 8 of its sha-256): it is asked for by that, never by its name alone. Written by \`Temp/fly-the-land/names.cjs\`; held by \`Temp/check-land-names.cjs\`. */
export const LAND_FILES: Readonly<Record<string, string>> = {
${Object.entries(names).map(([f, sha]) => `  '${f}': '${sha}',`).join('\n')}
};
`;
module.exports = { namesOf, textOf, OUT, LAND };
if (require.main === module) { const names = namesOf(); fs.writeFileSync(OUT, textOf(names)); console.log(`${Object.keys(names).length} files named in ${path.relative(ROOT, OUT)}`); }
