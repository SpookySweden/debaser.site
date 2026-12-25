/*
 * Drag to the bar (SPEC-player-bars.md, step 1): the rule that maps a choice in the prompt to a call.
 *   npx tsc app/lib/ui/bar-drop.ts --outDir Temp/out-bar-drop --rootDir app --module commonjs --target es2022 --lib es2022,dom --skipLibCheck --esModuleInterop
 *
 * - QUEUE runs the bar's queue call and never its play call; PLAY NOW runs the play call and never the queue call, on each bar
 * - a choice the bar has no call for gives its words (the plain reason), and runs nothing
 * - a bar with neither call takes nothing; one with one call takes the item
 * - a point is over the bar whose box holds it; the stream bar wins where the two overlap; outside both is no bar
 * - a drop on a bar opens the prompt for that bar only, a drop elsewhere opens none, the key offers the music bar and the stream bar
 *   only when it is on screen
 */
const path = require('node:path');

const OUT = path.join(__dirname, '..', 'Temp', 'out-bar-drop');
const drop = require(path.join(OUT, 'lib', 'ui', 'bar-drop.js'));

let failures = 0;
let passes = 0;
function ok(condition, message) {
  if (condition) passes += 1;
  else {
    failures += 1;
    console.log(`FAIL ${message}`);
  }
}

const calls = [];
const say = (name) => async () => {
  calls.push(name);
  return null;
};
const send = {
  title: 'A SONG',
  music: { queue: say('music-queue'), play: say('music-play') },
  stream: { queue: say('stream-queue'), note: 'A ROOM PLAYS ITS QUEUE IN ORDER, SO IT ONLY TAKES QUEUE.' },
};

(async () => {
  /* ---------------------------------------------------------------- exactly the call that was chosen */
  for (const [bar, choice, want] of [
    ['music', 'queue', 'music-queue'],
    ['music', 'play', 'music-play'],
    ['stream', 'queue', 'stream-queue'],
  ]) {
    calls.length = 0;
    const call = drop.barCall(send, bar, choice);
    ok(typeof call === 'function', `${bar} ${choice}: there is a call`);
    if (typeof call === 'function') await call();
    ok(calls.length === 1 && calls[0] === want, `${bar} ${choice} runs ${want} and nothing else (ran ${JSON.stringify(calls)})`);
  }

  /* ---------------------------------------------------------------- a choice with no call gives the reason and runs nothing */
  calls.length = 0;
  const noPlay = drop.barCall(send, 'stream', 'play');
  ok(noPlay === send.stream.note, `the stream bar's PLAY NOW is refused in the item's own words (${String(noPlay)})`);
  ok(calls.length === 0, 'a refused choice runs nothing');
  const sound = { title: 'A VIDEO', music: { note: 'THE MUSIC BAR PLAYS SOUND ONLY. THIS IS A VIDEO.' }, stream: { queue: say('x') } };
  ok(drop.barCall(sound, 'music', 'queue') === sound.music.note, 'a video on the music bar: the plain reason');
  ok(typeof drop.barCall({ title: 't', music: {}, stream: {} }, 'music', 'play') === 'string', 'a side with no words still says something');

  /* ---------------------------------------------------------------- what a bar takes */
  ok(drop.barTakes(send, 'music') && drop.barTakes(send, 'stream'), 'a bar with a call takes the item (stream with queue only too)');
  ok(!drop.barTakes(sound, 'music'), 'a bar with no call takes nothing');

  /* ---------------------------------------------------------------- where a point is */
  const boxes = { music: { left: 0, top: 860, right: 1366, bottom: 900 }, stream: { left: 0, top: 850, right: 1366, bottom: 900 } };
  ok(drop.barAt(10, 400, boxes) === null, 'the middle of the page is no bar');
  ok(drop.barAt(10, 880, { music: boxes.music }) === 'music', 'a point in the music bar');
  ok(drop.barAt(10, 855, boxes) === 'stream', 'a point only the stream bar holds');
  ok(drop.barAt(10, 880, boxes) === 'stream', 'where the two overlap the stream bar wins');
  ok(drop.barAt(10, 880, {}) === null, 'with no bar on screen there is nothing to drop on');

  /* ---------------------------------------------------------------- the store: drop opens a prompt for that bar, elsewhere none */
  global.document = undefined;
  drop.moveBarDrag(send, 10, 400);
  drop.endBarDrag();
  ok(drop.barDropState().prompt === null && drop.barDropState().drag === null, 'a drop in the middle of the page opens no prompt');
  const live = { music: { left: 0, top: 860, right: 1366, bottom: 900 } };
  // The store reads the bars from the page; the check hands it a page with the music bar only.
  global.document = {
    querySelector: (selector) => (selector === '[data-music-bar]' ? { getBoundingClientRect: () => live.music } : null),
  };
  drop.moveBarDrag(send, 10, 880);
  ok(drop.barDropState().drag.over === 'music', 'dragging over the music bar says so');
  drop.endBarDrag();
  const prompt = drop.barDropState().prompt;
  ok(prompt !== null && prompt.targets.join() === 'music' && prompt.send === send, 'a drop on the music bar opens the prompt for the music bar only');
  drop.closeBarPrompt();
  ok(drop.barDropState().prompt === null, 'closing puts it away');
  drop.openBarPrompt(send, null);
  ok(drop.barDropState().prompt.targets.join() === 'music', 'the key offers the music bar alone while no stream bar is on screen');
  drop.closeBarPrompt();
  global.document = {
    querySelector: () => ({ getBoundingClientRect: () => live.music }),
  };
  drop.openBarPrompt(send, null);
  ok(drop.barDropState().prompt.targets.join() === 'stream,music', 'with a stream bar on screen the key offers both');

  console.log(failures === 0 ? `bar-drop: ${passes} passed` : `bar-drop: ${failures} FAILED, ${passes} passed`);
  process.exit(failures === 0 ? 0 : 1);
})();
