// The bench's proof, in one go. Needs Rust and its wasm32-unknown-unknown target, so it runs at GitHub:
//   node scripts/fleet.cjs rounds -- "node rounds/prove.mjs"
// After a change in the Rust, the game the page plays has to be built anew and committed. This brings it back, and the
// sources as cargo fmt wants them, in rounds/out (then: gh run download):
//   node scripts/fleet.cjs rounds --keep rounds/out -- "node rounds/prove.mjs --make" "cd rounds && cargo test --locked --workspace --no-fail-fast" "cd rounds && cargo clippy --locked --workspace --all-targets -- -D warnings"
// Native and WASM play the same made-up inputs, twice each, and must agree after every tick. Then the harness must pass
// the trace as it is, and name the right frame and field when a number in it is changed.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const target = join(here, 'target');
const cargo = (...args) => execFileSync('cargo', args, { cwd: here, stdio: 'inherit' });

const make = process.argv.includes('--make');
execFileSync('rustup', ['target', 'add', 'wasm32-unknown-unknown'], { stdio: 'inherit' });
if (make) {
  cargo('fmt');
  cpSync(join(here, 'crates'), join(here, 'out', 'crates'), { recursive: true });
}
cargo('fmt', '--check');
if (!make) {
  cargo('clippy', '--locked', '--workspace', '--all-targets', '--', '-D', 'warnings');
  cargo('test', '--locked', '--workspace');
}
cargo('build', '--locked', '--release', '-p', 'rounds-cli');
// (By itself: beside rounds-cli the compiler would no longer keep std out of the core. See rounds-core/src/lib.rs.)
cargo('build', '--locked', '--release', '-p', 'rounds-web', '--target', 'wasm32-unknown-unknown');

const cli = (...args) => spawnSync(join(target, 'release', 'rounds-cli'), args, { encoding: 'utf8', maxBuffer: 1 << 26 });
const good = join(target, 'made-up.json');
assert.equal(cli('make', good).status, 0);
const trace = JSON.parse(readFileSync(good, 'utf8'));

function native(what = 'checksum') {
  const ran = cli(what, good);
  assert.equal(ran.status, 0, ran.stderr);
  return ran.stdout.trim().split('\n');
}

const built = join(target, 'wasm32-unknown-unknown', 'release', 'rounds_web.wasm');
/** What the page plays. Not compared byte by byte: another compiler writes other bytes. It must play the same. */
const onThePage = join(here, '..', 'public', 'rounds', 'rounds.wasm');
if (make) cpSync(built, join(here, 'out', 'rounds.wasm'));

/** A fresh instance each time, so that nothing of the first run is left in the second. */
async function game(file) {
  const { maps, start, set_input, advance, checksum } = (await WebAssembly.instantiate(readFileSync(file))).instance.exports;
  const play = ({ inputs }) => {
    inputs.forEach((p, i) => set_input(i, p.move_x, p.move_y, p.aim, p.jump + 2 * p.shoot + 4 * p.block));
    advance();
  };
  const sum = () => BigInt.asUintN(64, checksum()).toString(16).padStart(16, '0');
  return { maps, start, play, sum };
}
async function wasm(file) {
  const { start, play, sum } = await game(file);
  start(trace.map, trace.seed, trace.frames[0].inputs.length, 1);
  return trace.frames.map((frame) => { play(frame); return `${frame.tick} ${sum()}`; });
}
/** The same as `rounds-cli maps`: the last 600 frames on every map, without cards. */
async function everyMap(file) {
  const { maps, start, play, sum } = await game(file);
  const last = trace.frames.slice(-600);
  return Array.from({ length: maps() }, (_, map) => { start(map, trace.seed, last[0].inputs.length, 0); last.forEach(play); return `${map} ${sum()}`; });
}

const runs = { 'native 1': native(), 'native 2': native(), 'WASM 1': await wasm(built), 'WASM 2': await wasm(built) };
if (!make) runs['the page\'s own'] = await wasm(onThePage);
const first = runs['native 1'];
assert.equal(first.length, trace.frames.length);
assert.equal(new Set(first.map((line) => line.split(' ')[1])).size, first.length, 'the checksum stands still');
for (const [name, lines] of Object.entries(runs)) {
  console.log(`${name}: ${lines.length} ticks, the last ${lines.at(-1)}`);
  const at = lines.findIndex((line, i) => line !== first[i]);
  assert.equal(at, -1, `${name} parts from native 1: ${lines[at]}, not ${first[at]}`);
}

const maps = native('maps');
assert.ok(maps.length >= 70 && new Set(maps.map((line) => line.split(' ')[1])).size === maps.length);
for (const file of make ? [built] : [built, onThePage]) assert.deepEqual(await everyMap(file), maps, 'a map is played otherwise');
console.log(`${maps.length} maps: native and WASM the same on each`);

// The colours of the look, against what the game's own pictures show: gold, a box, the card's ground, a full health bar.
const { grade, MAIN, toLinear, toScreen } = await import('../public/rounds/grade.js');
for (const [what, colour, wanted] of [['gold', [0.651, 0.387, 0.2], [255, 160, 0]], ['the ground of a card', [0.1226, 0.1226, 0.1226], [1, 18, 32]], ['a health bar', [0.33, 0.509, 0.257], [160, 205, 40]]]) {
  const got = grade(colour.map(toLinear), MAIN).map((n) => Math.round(toScreen(n) * 255));
  assert.ok(got.every((n, i) => Math.abs(n - wanted[i]) <= 12), `${what} is ${got}, not ${wanted}`);
}
console.log('the colours are the game\'s');

/** The trace with something changed in it, put before the harness. */
function judge(what, change, status, says, ...options) {
  const copy = structuredClone(trace);
  change(copy.frames);
  const file = join(target, 'changed.json');
  writeFileSync(file, JSON.stringify(copy));
  const ran = cli('diff', file, ...options);
  console.log(`${what}: ${(ran.stdout || ran.stderr).trim()}`);
  assert.equal(ran.status, status);
  assert.ok((ran.stdout + ran.stderr).includes(says), `it should have said: ${says}`);
}
const at = (frames, tick) => frames.find((frame) => frame.tick === tick);
judge('unchanged', () => {}, 0, `SAME: ${trace.frames.length} frames`);
judge('a place', (f) => { at(f, 137).players[1].pos[0] += 0.001; }, 1, 'frame 137, players[1].pos.x:');
judge('a place, within epsilon', (f) => { at(f, 137).players[1].pos[0] += 0.001; }, 0, 'SAME', '--epsilon', '0.01');
judge('a count, whatever the epsilon', (f) => { at(f, 400).rng_draws += 1; }, 1, 'frame 400, rng_draws:', '--epsilon', '9');
judge('two, the later one first', (f) => { at(f, 400).players[0].hp += 1; at(f, 90).players[0].vel[1] -= 0.5; }, 1, 'frame 90, players[0].vel.y:');
judge('nothing in it', (f) => { f.length = 0; }, 2, 'NOT JUDGED');
console.log('PROVED');
