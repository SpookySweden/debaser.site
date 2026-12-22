/**
 * The room's visualiser keeps the page, and its picture, when a look won't load or a sound won't be lent (2026-12-19, the same
 * kind of fault as check-youtube-early.cjs: an error in an effect takes the whole page down). app/components/RoomVisualiser.tsx
 * changes its look by itself every CHANGE EVERY seconds, and the library runs each look's own sums as code: a broken one throws,
 * sometimes when the library has already let go of the look showing. A browser may also refuse to listen to a track.
 *
 * None of the pack's 100 looks fails today, nor does a lost graphics context make one fail (asked of a real browser, 2026-12-19):
 * the looks here are broken on purpose. The component, React, the library (butterchurn) and the other looks are the real ones; the
 * browser round them is pretended (Temp/site-code.cjs). Run: node Temp/check-visualiser-refused.cjs [--plants]
 */
const assert = require('node:assert/strict');
const { siteCode, smallPage, plantAsked, everyPlant } = require('./site-code.cjs');

const ROOM = 'components/RoomVisualiser';
const PUT_BACK = 'if (lookRef.current) visualiser.loadPreset(lookRef.current, 0);';
const TAKE = 'node = context.createMediaStreamSource(new MediaStream([track]));';
const PLANTS = {
  'as it was, a look loaded with nothing to catch it': { file: ROOM, from: '      } catch {\n        // A look that won', to: '      } catch (error) {\n        throw error;\n        // A look that won' },
  'the look showing not put back': { file: ROOM, from: PUT_BACK, to: '' },
  'putting it back not caught': { file: ROOM, from: '        } catch {\n          // Nothing loads any more', to: '        } catch (error) {\n          throw error;\n          // Nothing loads any more' },
  'the look that failed kept as the one to put back': { file: ROOM, from: '      try {\n        visualiser.loadPreset(preset, still ? 0 : BLEND_SECONDS);\n        lookRef.current = preset;', to: '      try {\n        lookRef.current = preset;\n        visualiser.loadPreset(preset, still ? 0 : BLEND_SECONDS);' },
  'as it was, the sound taken with nothing to catch it': { file: ROOM, from: `        try {\n          // The track by itself: a node made from the whole copy would keep to its first, silent, track.\n          ${TAKE}\n        } catch {`, to: `        ${TAKE}\n        try {\n        } catch {` },
  'a refused sound put down to no song': { file: ROOM, from: "setDeaf(track ? 'browser' : whyDeaf(element));", to: 'setDeaf(whyDeaf(element));' },
};
everyPlant(__filename, PLANTS);

const nothing = () => undefined;

/** WebGL as the library sees it: names are numbers and makers make. */
function graphics() {
  return new Proxy(
    {},
    {
      get(_target, name) {
        if (name === 'getShaderPrecisionFormat') return () => ({ precision: 23 });
        if (name === 'getExtension') return () => null;
        if (/^(create|fenceSync)/.test(String(name))) return () => ({});
        if (/^get/.test(String(name))) return () => 1;
        if (/^[A-Z0-9_]+$/.test(String(name))) return 1;
        return nothing;
      },
    },
  );
}

const node = () => ({ connect: nothing, disconnect: nothing, delayTime: { value: 0 }, getByteTimeDomainData: (bytes) => bytes.fill(128), getByteFrequencyData: nothing });
const sound = { refuses: false, taken: 0 };
class Engine {
  sampleRate = 48000;
  createAnalyser = node;
  createDelay = node;
  createChannelSplitter = node;
  resume = async () => undefined;
  close = async () => undefined;
  createMediaStreamSource() {
    if (sound.refuses) throw Object.assign(new Error("Failed to execute 'createMediaStreamSource' on 'AudioContext': MediaStream has no audio track"), { name: 'InvalidStateError' });
    sound.taken += 1;
    return node();
  }
}

/** The room's own player, with a song on that may be copied. */
class Media extends EventTarget {
  currentSrc = 'https://archive.org/download/a/b.mp3';
  #copy = Object.assign(new EventTarget(), { getAudioTracks: () => [{ id: 'song', readyState: 'live' }] });
  getAttribute = (name) => (name === 'crossorigin' ? 'anonymous' : null);
  captureStream = () => this.#copy;
}

const CHANGE = 20_000;
const AGAIN = 2_000;

/** The visualiser open in a room. `spoil` changes some of the pack's looks, by their place in the calm list. */
async function open({ spoil = {}, element = null } = {}) {
  const gl = graphics();
  const state = { refuses: false };
  const pen = new Proxy({}, { get: () => nothing, set: () => true });
  const page = smallPage({ things: (name) => (name === 'canvas' ? { getContext: (kind) => (kind === 'webgl2' ? gl : pen) } : {}) });
  Object.assign(globalThis, {
    AudioContext: Engine,
    HTMLMediaElement: Media,
    MediaStream: class {
      constructor(tracks) {
        this.tracks = tracks;
      }
    },
    Image: class {},
  });
  page.window.localStorage.setItem('debaser-visualiser-warned', 'yes');
  const React = require('react');
  const library = require('butterchurn').default;
  // In a browser the library's sums (`above`, `sqr`...) are everybody's: the looks call them by name.
  for (const [name, sum] of Object.entries(page.window)) if (typeof sum === 'function' && !(name in globalThis)) globalThis[name] = sum;
  const pack = require('butterchurn-presets').getPresets();

  let shown = null;
  const loads = [];
  const load = siteCode({
    plant: plantAsked(PLANTS),
    standIns: {
      butterchurn: {
        __esModule: true,
        default: {
          createVisualizer: (...asked) => {
            shown = library.createVisualizer(...asked);
            const own = shown.loadPreset.bind(shown);
            shown.loadPreset = (...look) => {
              loads.push(look);
              if (state.refuses) throw new EvalError('nothing loads here');
              return own(...look);
            };
            return shown;
          },
        },
      },
      'butterchurn-presets': { __esModule: true, default: { getPresets: () => looks } },
    },
  });
  const { CALM_PRESETS } = load('lib/watch/visualiser');
  const calm = CALM_PRESETS.filter((name) => Object.hasOwn(pack, name));
  assert.ok(calm.length >= 5, `the pack has the calm looks (${calm.length})`);
  const looks = { ...pack };
  for (const [at, change] of Object.entries(spoil)) looks[calm[at]] = { ...pack[calm[at]], ...change };

  const visualiser = load(ROOM).default;
  await page.draw(React.createElement('main', null, React.createElement(visualiser, { roomId: 'r1', element })));
  // The library and the looks come in a moment after it is opened.
  for (let turn = 0; turn < 20 && loads.length === 0 && !page.lost(); turn += 1) await page.act(() => new Promise((done) => setTimeout(done, 0)));
  let now = performance.now();
  return {
    page,
    calm,
    loads,
    state,
    /** Which look the library has on, by its sums (it keeps a copy, never the look itself; some looks share their picture rules). */
    on: () => calm.findIndex((name) => pack[name].warp === shown.renderer.preset.warp && pack[name].frame_eqs_str === shown.renderer.preset.frame_eqs_str),
    draws: () => {
      for (let turn = 0; turn < 4; turn += 1) page.frame((now += 40));
    },
    box: () => page.find((each) => each.attributes.has('data-visualiser')),
    says: () => page.find((each) => each.getAttribute('role') === 'status')?.textContent ?? '',
  };
}
const there = (room, what) => {
  assert.equal(room.page.lost(), false, `${what}: the page is still there (it said: ${room.page.errors.map((error) => error.message).join('; ')})`);
  assert.deepEqual(room.page.errors, [], `${what}: no error`);
  assert.doesNotThrow(room.draws, `${what}: and the picture goes on being drawn`);
};

const BROKEN = {
  'a look whose sums do not read': { init_eqs_str: 'a.x = (;' },
  'a look whose sums ask for something that is not there': { init_eqs_str: 'nobody(a);' },
  'a look with no rules for its picture': { warp: undefined },
};

(async () => {
  /* 1. One look that won't load: passed over, and the next change goes on past it -------------------------------------------- */
  for (const [what, spoiled] of Object.entries(BROKEN)) {
    const room = await open({ spoil: { 1: spoiled } });
    there(room, `${what}, before it comes`);
    assert.equal(room.on(), 0, 'it starts on the first calm look');
    await room.page.tick(CHANGE);
    there(room, what);
    assert.equal(room.on(), 0, `${what}: the look showing stays`);
    await room.page.tick(CHANGE);
    there(room, `${what}, the next change`);
    assert.equal(room.on(), 2, `${what}: the next change goes on to the one after it`);
    await room.page.leave();
    console.log(`  ok    ${what}`);
  }

  /* 2. By hand: pressed onto it, pressed past it --------------------------------------------------------------------------- */
  {
    const room = await open({ spoil: { 1: BROKEN['a look with no rules for its picture'] } });
    const next = () => room.page.press(room.page.find((each) => each.getAttribute('aria-label') === 'Next look (N)'));
    await next();
    there(room, 'NEXT onto a look that will not load');
    assert.equal(room.on(), 0, 'the look showing stays');
    await next();
    there(room, 'NEXT again');
    assert.equal(room.on(), 2, 'and the second press is past it');
    await room.page.leave();
    console.log('  ok    pressed onto it and past it');
  }

  /* 3. Nothing loads any more, the look showing included: nothing is asked for without end --------------------------------- */
  {
    const room = await open();
    room.state.refuses = true;
    for (let turn = 1; turn <= 4; turn += 1) {
      const before = room.loads.length;
      await room.page.tick(CHANGE);
      there(room, `nothing loads, change ${turn}`);
      assert.ok(room.loads.length - before <= 2, `one look tried and one put back at most (${room.loads.length - before})`);
    }
    assert.equal(room.on(), 0, 'the picture stays as it was');
    room.state.refuses = false;
    await room.page.tick(CHANGE);
    there(room, 'looks load again');
    assert.equal(room.on(), 5, 'and it has kept its place in the list');
    await room.page.leave();
    console.log('  ok    nothing loads for a while');
  }

  /* 4. A sound it may not listen to: it moves on its own, says so, and asks again --------------------------------------------- */
  {
    sound.refuses = true;
    const room = await open({ element: new Media() });
    there(room, 'a browser that refuses the track');
    assert.equal(room.box().getAttribute('data-visualiser'), 'own-rhythm', 'it moves on its own');
    assert.match(room.says(), /THIS BROWSER CAN'T LEND IT THE SOUND: MOVING ON ITS OWN/, 'and says why, not that it waits for a song');
    sound.refuses = false;
    await room.page.tick(AGAIN);
    there(room, 'the track lent after all');
    assert.equal(room.box().getAttribute('data-visualiser'), 'listening', 'asked again two seconds on, it listens');
    assert.match(room.says(), /^LISTENING/);
    assert.equal(sound.taken, 1, 'to one copy');
    await room.page.tick(AGAIN);
    assert.equal(sound.taken, 1, 'and takes no second one');
    await room.page.leave();
    assert.deepEqual(room.page.errors, [], 'it goes quietly');
    console.log('  ok    a sound it was refused');
  }
  process.exit(0);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
