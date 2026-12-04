/*
 * R1130-23 (the talking blips): speech sounds on the page's one shared engine, not an engine of its own.
 * (run from the root):
 *   npx tsc app/lib/speech/blip.ts --outDir Temp/shared-audio-blip-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --strict --lib es2020,dom --rootDir app
 *   node Temp/check-shared-audio-blip.cjs
 *
 * Against a stand-in window that counts every AudioContext made: switching speech on (its own press) takes up the engine
 * `sharedAudioContext()` hands out, the music bar's graph asking after it gets that same one, the page made exactly one, and
 * speech switched on again makes no second. The browser drive for the blips themselves is scripts/drive-character-speech.cjs.
 */
const assert = require('node:assert/strict');
const path = require('node:path');

const OUT = path.join(__dirname, 'shared-audio-blip-out');
let made = 0;
class FakeContext {
  constructor() {
    made += 1;
    this.state = 'suspended';
    this.currentTime = 0;
  }
  resume() {
    this.state = 'running';
    return Promise.resolve();
  }
}
const store = {};
globalThis.window = {
  AudioContext: FakeContext,
  localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } },
  addEventListener: () => undefined,
  removeEventListener: () => undefined,
};

const blip = require(path.join(OUT, 'lib', 'speech', 'blip.js'));
const shared = require(path.join(OUT, 'lib', 'audio', 'shared-audio.js'));

assert.equal(made, 0, 'nothing is made before a press');
blip.setSpeechSound(true);
assert.equal(made, 1, 'switching speech on makes the one engine');
const engine = shared.sharedAudioContext();
assert.equal(made, 1, 'the music bar\'s graph asking after it makes no second engine');
assert.equal(engine.state, 'running', 'and it is the engine speech woke (the same one)');
console.log('  ok  speech takes up the page\'s shared engine: the graph gets the same one, one made in all');
blip.setSpeechSound(false);
blip.setSpeechSound(true);
assert.equal(made, 1, 'off and on again: still one');
console.log('  ok  off and on again makes no second engine');
console.log('shared-audio-blip: PASS');
