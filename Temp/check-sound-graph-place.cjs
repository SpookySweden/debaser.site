/**
 * The sound graph keeps the page when a player has no time to give (2026-12-19, the same kind of fault as
 * check-youtube-early.cjs). As it starts listening to a YouTube video in your room, app/components/SoundGraph.tsx puts its own
 * quiet copy of the sound at the place the video has got to. A player that does not know its time yet says something that is
 * not a number, and a browser refuses to put a sound there: an error in an effect, and React lets go of the whole page.
 *
 * The graph here is the real component, drawn by the real React (Temp/site-code.cjs). The browser round it is pretended, and
 * its sound refuses a place that is not a number in the words a browser uses. Run: node Temp/check-sound-graph-place.cjs [--plants]
 */
const assert = require('node:assert/strict');
const { siteCode, smallPage, plantAsked, everyPlant } = require('./site-code.cjs');

const GRAPH = 'components/SoundGraph';
const GUARD = 'if (at !== null && Number.isFinite(at.seconds)) kept.relay.currentTime = at.seconds;';
const STEP = 'else if (Number.isFinite(at.seconds) && Math.abs(';
const PLANTS = {
  'as it was, kept in step with any place at all': { file: GRAPH, from: STEP, to: 'else if (Math.abs(' },
  'as it was, any place at all is passed on': { file: GRAPH, from: GUARD, to: 'if (at !== null) kept.relay.currentTime = at.seconds;' },
  'no place is ever passed on': { file: GRAPH, from: GUARD, to: '' },
};
everyPlant(__filename, PLANTS);

const nothing = () => undefined;
const pen = new Proxy({}, { get: () => nothing, set: () => true });
/** The graph's hidden players, newest last. */
const sounds = [];
class Sound extends EventTarget {
  #place = 0;
  paused = true;
  src = '';
  constructor() {
    super();
    sounds.push(this);
  }
  get currentTime() {
    return this.#place;
  }
  set currentTime(place) {
    if (!Number.isFinite(Number(place))) throw new TypeError("Failed to set the 'currentTime' property on 'HTMLMediaElement': The provided double value is non-finite.");
    this.#place = Number(place);
  }
  async play() {
    this.paused = false;
  }
  pause() {
    this.paused = true;
  }
  removeAttribute() {
    this.src = '';
  }
  load() {}
}
class Engine {
  state = 'running';
  createAnalyser = () => ({ connect: nothing, disconnect: nothing, getByteFrequencyData: nothing });
  createMediaElementSource = () => ({ connect: nothing, disconnect: nothing });
  resume = async () => undefined;
}

(async () => {
  const React = require('react');
  const VIDEO = { url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', kind: 'youtube', title: 'x' };
  for (const [what, place, wanted] of [
    ['a time that is not a number', Number.NaN, 0],
    ['no time at all', undefined, 0],
    ['a time with no end', Number.POSITIVE_INFINITY, 0],
    ['a real time', 73.5, 73.5],
    // Inside the drift the graph allows, so nothing moves it there afterwards: it has to start in the right place.
    ['a real time just after the start', 0.3, 0.3],
  ]) {
    const page = smallPage({ things: (name) => (name === 'canvas' ? { getContext: () => pen } : {}) });
    Object.assign(page.window, { AudioContext: Engine });
    Object.assign(globalThis, { AudioContext: Engine, Audio: Sound, HTMLMediaElement: Sound });
    sounds.length = 0;
    const load = siteCode({
      plant: plantAsked(PLANTS),
      standIns: {
        // Nothing on the music bar, no extension, nothing floating: your room's video is all that plays.
        'components/MusicPlayerProvider': { useMusicPlayer: () => ({ playing: false, barrMuted: false, audioElement: () => null }) },
        'lib/seeing/own-eye': { hearThroughExtension: nothing },
        'lib/ui/floating-player': { floatingClock: () => null, floatingState: () => null, subscribeToFloating: () => nothing, subscribeToFloatingClock: () => nothing },
      },
    });
    const player = Object.assign(new EventTarget(), { paused: false, ended: false, currentTime: place });
    const { shareRoomScreen, roomScreenSound } = load('lib/audio/room-screen-sound');
    shareRoomScreen(player, VIDEO);
    assert.equal(roomScreenSound().youtubeId, 'dQw4w9WgXcQ', "your room's YouTube video is playing");

    const graph = load(GRAPH).default;
    await page.draw(React.createElement('main', null, React.createElement(graph)));
    assert.equal(page.lost(), false, `${what}: the page is still there (it said: ${page.errors.map((error) => error.message).join('; ')})`);
    assert.deepEqual(page.errors, [], `${what}: no error`);
    assert.equal(sounds.length, 1, `${what}: the graph listens through its own copy`);
    assert.equal(sounds[0].src, '/api/audio/relay/dQw4w9WgXcQ', 'of that video');
    assert.equal(sounds[0].paused, false, 'playing, for the graph alone');
    assert.equal(sounds[0].currentTime, wanted, `${what}: the copy starts at ${wanted}`);
    await page.leave();
    assert.deepEqual(page.errors, [], `${what}: and it goes quietly`);
    console.log(`  ok    ${what}`);
  }
  process.exit(0);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
