/*
 * The script the bridge adds to LUKE'S SERVER's page for its subtitles (`scripts/host/jellyfin-subs.js`), run against a
 * made-up page: it stays silent until debaser.site speaks, takes orders only from the page framing it, switches only a
 * track the film has, hides Jellyfin's bar only when it can read the subtitles, and does nothing at all where Jellyfin's
 * player can't be found (a changed page): the bar stays.
 */
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');

const SITE = 'https://debaser.site';
const NS = 'debaser-jellyfin-subs';
const SOURCE = readFileSync(join(__dirname, 'host', 'jellyfin-subs.js'), 'utf8');

function page({ video = true, chunks = true } = {}) {
  const posted = [];
  const picks = [];
  const classes = new Set();
  const listeners = [];
  const ticks = [];
  const state = { current: -1, video };
  const parent = { postMessage: (message, origin) => posted.push({ message: JSON.parse(JSON.stringify(message)), origin }) };
  const source = {
    MediaStreams: [
      { Type: 'Audio', Index: 1, Language: 'jpn' },
      { Type: 'Subtitle', Index: 2, Language: 'eng', IsTextSubtitleStream: true },
      { Type: 'Subtitle', Index: 3, Language: 'jpn', IsTextSubtitleStream: false, IsForced: true },
    ],
  };
  // A stand-in for Jellyfin's bundle: webpack's factories, one of them its playback manager, written as the built file is.
  const modules = {
    3: function (module) { module.exports = { unrelated: {} }; },
    7: function (module, exports) {
      const o = {};
      o.setSubtitleStreamIndex=function (index) { picks.push(index); state.current = index; };
      o.getSubtitleStreamIndex = () => state.current;
      o.getAudioStreamIndex = () => 1;
      o.getCurrentPlayer = () => ({ isLocalPlayer: true });
      o.currentMediaSource = () => source;
      o.subtitleTracks = () => source.MediaStreams.filter((each) => each.Type === 'Subtitle');
      o.currentItem = () => ({ SeriesId: 'abc123' });
      exports.f = o;
    },
  };
  const loaded = {};
  const load = (id) => {
    if (!loaded[id]) {
      loaded[id] = { exports: {} };
      modules[id](loaded[id], loaded[id].exports, load);
    }
    return loaded[id].exports;
  };
  load.m = modules;
  const window = {
    parent,
    addEventListener: (type, listener) => type === 'message' && listeners.push(listener),
    webpackChunk: chunks ? { push: (chunk) => chunk[2](load) } : undefined,
  };
  const document = {
    querySelector: (selector) => (selector === 'video' && state.video ? {} : null),
    createElement: () => ({}),
    documentElement: {
      appendChild: () => undefined,
      classList: { contains: (name) => classes.has(name), toggle: (name, on) => (on ? classes.add(name) : classes.delete(name)) },
    },
  };
  vm.runInNewContext(SOURCE.replace('__ALLOWED__', JSON.stringify([SITE])), { window, document, setInterval: (tick) => ticks.push(tick) });
  return {
    posted,
    picks,
    hidden: () => classes.has('debaser-bare'),
    state,
    tick: () => ticks.forEach((tick) => tick()),
    say: (data, { from = parent, origin = SITE } = {}) => listeners.forEach((listener) => listener({ data, source: from, origin })),
  };
}

let held = 0;
const claim = (what, run) => {
  run();
  held += 1;
  console.log(`  ok  ${what}`);
};

claim('silent until the framing page speaks', () => {
  const one = page();
  one.tick();
  one.tick();
  assert.deepEqual(one.posted, []);
  assert.equal(one.hidden(), false);
});

claim("another site, another window and the remote's own orders are all ignored (an old site changes nothing)", () => {
  const one = page();
  one.say({ debaser: NS, cmd: 'bar', hidden: true }, { origin: 'https://evil.example.com' });
  one.say({ debaser: NS, cmd: 'bar', hidden: true }, { from: {} });
  one.say({ debaser: 'debaser-jellyfin', cmd: 'state' });
  one.say({ debaser: NS, cmd: 'subtitle', index: 2 }, { origin: 'https://evil.example.com' });
  one.tick();
  assert.deepEqual(one.posted, []);
  assert.deepEqual(one.picks, []);
  assert.equal(one.hidden(), false);
});

claim('asked, it says the tracks, the one showing, the audio and the show, to that site only', () => {
  const one = page();
  one.say({ debaser: NS, cmd: 'state' });
  assert.equal(one.posted.length, 1);
  assert.equal(one.posted[0].origin, SITE);
  const said = one.posted[0].message;
  assert.equal(said.debaser, NS);
  assert.deepEqual(said.tracks.map((track) => [track.index, track.language, track.text, track.forced]), [[2, 'eng', true, false], [3, 'jpn', false, true]]);
  assert.deepEqual([said.current, said.audio, said.series, said.barHidden], [-1, 'jpn', 'abc123', false]);
  one.tick();
  assert.equal(one.posted.length, 1, 'nothing changed: nothing more said');
});

claim('it switches only a track the film has, and says the change', () => {
  const one = page();
  one.say({ debaser: NS, cmd: 'subtitle', index: 99 });
  one.say({ debaser: NS, cmd: 'subtitle', index: '2' });
  assert.deepEqual(one.picks, []);
  one.say({ debaser: NS, cmd: 'subtitle', index: 2 });
  one.say({ debaser: NS, cmd: 'subtitle', index: -1 });
  assert.deepEqual(one.picks, [2, -1]);
  assert.equal(one.posted[one.posted.length - 1].message.current, -1);
});

claim('the bar is hidden on the order and brought back on the order', () => {
  const one = page();
  one.say({ debaser: NS, cmd: 'bar', hidden: true });
  assert.equal(one.hidden(), true);
  assert.equal(one.posted[one.posted.length - 1].message.barHidden, true);
  one.say({ debaser: NS, cmd: 'bar', hidden: false });
  assert.equal(one.hidden(), false);
});

claim('no film playing: nothing to read, so the bar is not hidden', () => {
  const one = page({ video: false });
  one.say({ debaser: NS, cmd: 'bar', hidden: true });
  assert.equal(one.hidden(), false);
  assert.deepEqual(one.posted, []);
});

claim("a page whose player can't be found: silent, and its bar stays", () => {
  const one = page({ chunks: false });
  one.say({ debaser: NS, cmd: 'state' });
  one.say({ debaser: NS, cmd: 'bar', hidden: true });
  one.say({ debaser: NS, cmd: 'subtitle', index: 2 });
  one.tick();
  assert.deepEqual([one.posted.length, one.picks.length, one.hidden()], [0, 0, false]);
});

console.log(`check-jellyfin-subs: ${held} claims held`);
