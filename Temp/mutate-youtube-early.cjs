/**
 * Plants for Temp/check-youtube-early.cjs: each fault put into a copy of the player's wrapper must turn the check red.
 * The site's own files are never touched: the copy is compiled in Temp/youtube-early-plant, with the check beside it.
 * Run: node Temp/mutate-youtube-early.cjs
 */
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const FILE = 'app/lib/watch/youtube-player.ts';
const source = fs.readFileSync(path.join(ROOT, FILE), 'utf8').replace(/\r\n/g, '\n');
const GUARD = 'if (this.ready) this.player?.setPlaybackRate(rate);';
const TOLD = 'if (this.rate !== 1) this.player.setPlaybackRate(this.rate);';
const PLANTS = [
  ['as it was: the speed asked of a player that is not ready', GUARD, 'this.player?.setPlaybackRate(rate);'],
  ['an early speed is forgotten', TOLD, ''],
  ['the first early speed is told, not the last', 'this.rate = rate;\n', 'if (this.ready || this.rate === 1) this.rate = rate;\n'],
  ['speed 1 is told to every new player', TOLD, 'this.player.setPlaybackRate(this.rate);'],
  ['a ready player is never told a speed', GUARD, ''],
  ['the volume asked too early', 'if (this.ready) this.player?.setVolume(', 'this.player?.setVolume('],
  ['a time that is not there is passed on', 'return Number.isFinite(seconds) ? seconds : 0;', 'return seconds;'],
  ['the pause asked too early', 'if (this.ready) this.player?.pauseVideo();', 'this.player?.pauseVideo();'],
];

const TMP = path.join(ROOT, 'Temp', 'youtube-early-plant');
const check = fs.readFileSync(path.join(__dirname, 'check-youtube-early.cjs'), 'utf8');
/** Compiles `text` as the wrapper beside the rest of the site's code, and runs the check on it. */
function run(text) {
  fs.rmSync(TMP, { recursive: true, force: true });
  fs.mkdirSync(path.join(TMP, 'src'), { recursive: true });
  fs.cpSync(path.join(ROOT, 'app', 'lib'), path.join(TMP, 'src', 'lib'), { recursive: true });
  fs.writeFileSync(path.join(TMP, 'src', 'lib', 'watch', 'youtube-player.ts'), text);
  spawnSync(process.execPath, [require.resolve('typescript/bin/tsc'), path.join(TMP, 'src', 'lib', 'watch', 'youtube-player.ts'), '--rootDir', path.join(TMP, 'src'), '--outDir', path.join(TMP, 'youtube-early-out'), '--module', 'commonjs', '--target', 'es2022', '--lib', 'es2022,dom,dom.iterable', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop', '--types', 'node'], { cwd: ROOT });
  fs.writeFileSync(path.join(TMP, 'check-youtube-early.cjs'), check);
  const made = spawnSync(process.execPath, [path.join(TMP, 'check-youtube-early.cjs')], { encoding: 'utf8' });
  // The assertion's own words (the first line after the error's name), not where it was thrown.
  const said = (made.stderr || made.stdout).split('\n').map((line) => line.trim()).find((line) => /^AssertionError|Error:/.test(line)) ?? (made.stderr || made.stdout).trim().split('\n')[0];
  return { green: made.status === 0, said };
}

let missed = 0;
const clean = run(source);
console.log(`${clean.green ? 'GREEN' : 'RED  '} the wrapper as it is${clean.green ? '' : `: ${clean.said}`}`);
if (!clean.green) missed += 1;
for (const [what, from, to] of PLANTS) {
  if (source.split(from).length !== 2) {
    console.log(`MISSED ${what}: the line it changes is not there once`);
    missed += 1;
    continue;
  }
  const planted = run(source.replace(from, to));
  console.log(`${planted.green ? 'MISSED' : 'caught'} ${what}${planted.green ? '' : `: ${planted.said.slice(0, 190)}`}`);
  if (planted.green) missed += 1;
}
fs.rmSync(TMP, { recursive: true, force: true });
console.log(missed === 0 ? `mutate-youtube-early: all ${PLANTS.length} plants caught` : `mutate-youtube-early: ${missed} wrong`);
process.exit(missed === 0 ? 0 : 1);
