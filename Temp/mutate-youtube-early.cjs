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
/** The lines that keep a place until the video plays (2026-12-19). */
const AT_READY = 'if (this.pendingSeek !== null && this.landsAt(this.pendingSeek) !== this.pendingSeek) this.currentTime = this.pendingSeek;';
const ASKED = 'if (this.shown || this.wanted) this.sendPlace();';
const PLAYS = 'this.sendPlace();\n      this.player?.playVideo();';
const PLANTS = [
  ['as it was: the speed asked of a player that is not ready', GUARD, 'this.player?.setPlaybackRate(rate);'],
  ['an early speed is forgotten', TOLD, ''],
  ['the first early speed is told, not the last', 'this.rate = rate;\n', 'if (this.ready || this.rate === 1) this.rate = rate;\n'],
  ['speed 1 is told to every new player', TOLD, 'this.player.setPlaybackRate(this.rate);'],
  ['a ready player is never told a speed', GUARD, ''],
  ['the volume asked too early', 'if (this.ready) this.player?.setVolume(', 'this.player?.setVolume('],
  ['a time that is not there is passed on', 'return Number.isFinite(seconds) ? seconds : 0;', 'return seconds;'],
  ['the pause asked too early', 'if (this.ready) this.player?.pauseVideo();', 'this.player?.pauseVideo();'],
  ['as it was: a kept place is told to YouTube as it becomes ready, which starts the video', AT_READY, 'this.sendPlace();'],
  ['a jump before it has played goes straight to YouTube, which starts the video', ASKED, 'this.sendPlace();'],
  ['a jump while it is on its way to playing is kept back', ASKED, 'if (this.shown) this.sendPlace();'],
  ['play forgets the place', PLAYS, 'this.player?.playVideo();'],
  ['it plays first and is put at its place after', PLAYS, 'this.player?.playVideo();\n      this.sendPlace();'],
  ["a press on YouTube's own key forgets the place", "// Started by a press on YouTube's own play key: from the place it waited at.\n      this.sendPlace();", ''],
  ['the old time is said while a jump is on its way', 'if (jump !== null && Date.now() < jump.until &&', 'if (jump !== null && jump.until < 0 &&'],
  ['a jump YouTube never took is believed for ever', 'if (jump !== null && Date.now() < jump.until &&', 'if (jump !== null &&'],
  ['a jump that has landed is still on its way', 'this.jump = null;\n    return seconds;', 'return seconds;'],
  ['the room is not told of a jump before it has played', 'if (!this.ready || this.player === null) return;\n    if (this.shown', 'if (!this.ready || this.player === null || !(this.shown || this.wanted)) return;\n    if (this.shown'],
  ['an ended video is taken for a paused one', 'this.shown = false;', ''],
  ['ended, and put elsewhere, it still says it has ended', 'this.state === STATE.ended && this.pendingSeek === null;', 'this.state === STATE.ended;'],
  ['a place past the end is kept', 'return seconds > this.duration && !this.isLive ? 0 : seconds;', 'return seconds;'],
  ['a jump to its very end is taken for its start', 'return seconds > this.duration', 'return seconds >= this.duration'],
  ['the room is not told that a place past the end became the start', AT_READY, 'if (this.pendingSeek !== null) this.pendingSeek = this.landsAt(this.pendingSeek);'],
  ["a live broadcast's edge is taken for its end", ' && !this.isLive ? 0 : seconds;', ' ? 0 : seconds;'],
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
