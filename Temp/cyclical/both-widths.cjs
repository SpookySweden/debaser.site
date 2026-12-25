/**
 * THE MAP HAS TWO WIDTHS (app/lib/backdrops/cyclical/map-width.ts): 93 billion light-years with no web, 2 billion with one. A check that says distances
 * is run once for each: called first thing in it, this runs the file itself twice, and in each run says which: true, the web's.
 */
const { spawnSync } = require('node:child_process');
module.exports.bothWidths = function bothWidths(file) {
  if (process.env.MAP_WIDTH !== undefined) return process.env.MAP_WIDTH === 'web';
  // (With words behind it, as `--plants`: once, with no web.)
  if (process.argv.length > 2) return false;
  let red = 0;
  for (const width of ['bare', 'web']) {
    console.log(`the map ${width === 'web' ? 'with the web on, 2 billion light-years wide' : 'with no web, 93 billion light-years wide'}:`);
    red |= spawnSync(process.execPath, [file], { stdio: 'inherit', env: { ...process.env, MAP_WIDTH: width } }).status === 0 ? 0 : 1;
  }
  process.exit(red);
};
