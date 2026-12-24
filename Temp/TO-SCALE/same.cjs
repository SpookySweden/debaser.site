/*
 * TO SCALE, the proof of the bench: with no flag set, the throwaway copy draws the very cells the site's own code draws, and with its flags set it does not.
 *   node Temp/TO-SCALE/same.cjs <copy> <place>        (red: `--plant` sets one flag in what should be the same)
 */
const { execFileSync } = require('node:child_process'), path = require('node:path'), fs = require('node:fs'), os = require('node:os');
const [copy, place] = process.argv.slice(2), plant = process.argv.includes('--plant'), out = fs.mkdtempSync(path.join(os.tmpdir(), 'to-scale-'));
const cells = (tree, way, tag) => { execFileSync(process.execPath, [path.join(__dirname, 'bench.cjs'), tree, out, place, way, 'black'], { env: { ...process.env, TAG: tag }, stdio: 'ignore' }); return fs.readFileSync(path.join(out, `${place}-${way}-black${tag}.cells`)); };
const site = cells(path.join(__dirname, '..', '..'), 'today', '-site'), same = cells(copy, plant ? 'true' : 'today', '-copy');
fs.rmSync(out, { recursive: true });
let off = 0; for (let i = 0; i < site.length; i += 4) if (site.readUInt32LE(i) !== same.readUInt32LE(i)) off += 1;
console.log(`${place}: ${off} of ${site.length / 4} cells differ: ${off === 0 ? 'THE SAME' : 'NOT THE SAME'}`);
process.exit(off === 0 ? 0 : 1);
