/**
 * WHERE A COMPILE WITHOUT `--rootDir` PUT THE BACKDROPS: straight in its folder, or in `backdrops/` as soon as anything it reaches lies outside `app/lib/backdrops`
 * (since the web's doors `sim.ts` reaches the page's words of the seeing windows). Hands the folder that has `cyclical/` in it.
 */
const fs = require('node:fs');
const path = require('node:path');
module.exports.outDir = (dir) => (fs.existsSync(path.join(dir, 'backdrops')) ? path.join(dir, 'backdrops') : dir);
