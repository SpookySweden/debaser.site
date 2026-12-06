/*
 * check-profile-autoplay: the profile song plays by itself (SPEC-profile-pages.md part 3, push 4; app/lib/profile/autoplay.ts).
 *
 * The whole matrix of the window's decision (owner on/off x viewer on/off x song/no song x own profile x something the viewer
 * chose already playing x an autoplayed song from this or another profile x the tab's sound open/waiting/unknown), the walks
 * (next profile replaces, leave with and without a touch, the viewer's switch off mid-song, no press yet then a press), and the
 * counting itself: a listen is or is not RECORDED by the listen counter the player runs (an untouched autoplayed song is not a
 * listen until touched or played to its end; muted is not heard). The player's other doors: your room is not told, RADI-OH is
 * not written and the last visit's track is not kept while the song is untouched; it stops at its end instead of walking on into
 * the viewer's queue; HISTORY's line for a song played to its end. The viewer's switch: on unless 'off', synced as
 * `profileAutoplay` (a guest's browser keeps it).
 *
 * Steps: the runner reads `npx tsc ...` lines inside this comment block.
 *   npx tsc app/lib/profile/autoplay.ts app/lib/settings/settings-bus.ts --outDir Temp/profile-autoplay-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --strict
 */
const assert = require('node:assert/strict');
const path = require('node:path');

const OUT = process.env.AUTOPLAY_CHECK_OUT ?? path.join(__dirname, 'profile-autoplay-out');

let passed = 0;
function step(what, run) {
  run();
  passed += 1;
  console.log(`  ok   ${what}`);
}

const auto = require(path.join(OUT, 'profile', 'autoplay.js'));
const { SYNCED_KEYS } = require(path.join(OUT, 'settings', 'settings-bus.js'));
const { decideAutoplay, stepOnLeave, createListenCounter } = auto;

const SONG = 'https://files.example/mia.mp3';
const OTHER = 'https://files.example/ola.mp3';

/* --- the matrix ------------------------------------------------------------------------------------------------- */

/** The SPEC's rules, written case by case (not the module's shape). */
function expected(c) {
  const bothOn = c.owner && c.viewer;
  const plays = bothOn && c.song && !c.own;
  if (c.autoplayed === 'this') return plays ? 'keep' : 'stop';
  if (c.autoplayed === 'other') {
    // One autoplayed song replaces another; with nothing to replace it, or a switch off, it stops. Unheard pages never start one.
    if (!plays) return 'stop';
    return c.sound === 'open' ? 'play' : 'stop';
  }
  if (!plays) return 'nothing';
  if (c.chosen) return 'glow';
  if (c.sound === 'open') return 'play';
  return 'wait';
}

step('the matrix: every owner x viewer x song x own x chosen x autoplayed x sound case decides as the SPEC says', () => {
  let cases = 0;
  for (const owner of [true, false])
    for (const viewer of [true, false])
      for (const song of [true, false])
        for (const own of [true, false])
          for (const chosen of [true, false])
            for (const autoplayed of ['none', 'this', 'other'])
              for (const sound of ['open', 'waiting', 'unknown']) {
                // One bar, one track: an untouched autoplayed song on means nothing the viewer chose is on, and "this profile's
                // autoplayed song" needs a song filed.
                if (chosen && autoplayed !== 'none') continue;
                if (autoplayed === 'this' && !song) continue;
                const c = { owner, viewer, song, own, chosen, autoplayed, sound };
                const got = decideAutoplay({
                  ownerAllows: owner,
                  viewerAllows: viewer,
                  songSrc: song ? SONG : null,
                  ownProfile: own,
                  chosenPlaying: chosen,
                  autoplayedSrc: autoplayed === 'this' ? SONG : autoplayed === 'other' ? OTHER : null,
                  sound,
                });
                assert.equal(got, expected(c), JSON.stringify(c));
                cases += 1;
              }
  assert.ok(cases > 150, `only ${cases} cases`);
});

const ask = (over) => ({ ownerAllows: true, viewerAllows: true, songSrc: SONG, ownProfile: false, chosenPlaying: false, autoplayedSrc: null, sound: 'open', ...over });

step('both ends: owner off or viewer off plays nothing, the key works as today', () => {
  assert.equal(decideAutoplay(ask({ ownerAllows: false })), 'nothing');
  assert.equal(decideAutoplay(ask({ viewerAllows: false })), 'nothing');
  assert.equal(decideAutoplay(ask({ ownerAllows: false, viewerAllows: false })), 'nothing');
  assert.equal(decideAutoplay(ask({})), 'play');
});

step('own profile: silent even with both switches on', () => {
  assert.equal(decideAutoplay(ask({ ownProfile: true })), 'nothing');
});

step('never over the viewer\'s choice: something they chose is on, the key glows PLAY THEIR SONG instead', () => {
  assert.equal(decideAutoplay(ask({ chosenPlaying: true })), 'glow');
  assert.equal(decideAutoplay(ask({ chosenPlaying: true, sound: 'waiting' })), 'glow');
});

step('next profile: an autoplayed song is replaced by the next one\'s, or stops (no song, owner off, own profile)', () => {
  assert.equal(decideAutoplay(ask({ songSrc: OTHER, autoplayedSrc: SONG })), 'play');
  assert.equal(decideAutoplay(ask({ songSrc: null, autoplayedSrc: SONG })), 'stop');
  assert.equal(decideAutoplay(ask({ songSrc: OTHER, ownerAllows: false, autoplayedSrc: SONG })), 'stop');
  assert.equal(decideAutoplay(ask({ songSrc: OTHER, ownProfile: true, autoplayedSrc: SONG })), 'stop');
  // The same profile drawn again (a save, a refresh of its data) does not restart it.
  assert.equal(decideAutoplay(ask({ autoplayedSrc: SONG })), 'keep');
});

step('the viewer turns their switch off while the autoplayed song plays: it stops', () => {
  assert.equal(decideAutoplay(ask({ autoplayedSrc: SONG, viewerAllows: false })), 'stop');
});

step('no press yet: the song waits (PRESS ANYWHERE TO HEAR); the press opens the sound and it plays', () => {
  assert.equal(decideAutoplay(ask({ sound: 'unknown' })), 'wait');
  assert.equal(decideAutoplay(ask({ sound: 'waiting' })), 'wait');
  assert.equal(decideAutoplay(ask({ sound: 'open' })), 'play');
});

step('leaving: an untouched autoplayed song stops; a touched one (its mark gone) is the viewer\'s and plays on', () => {
  assert.equal(stepOnLeave(SONG), 'stop');
  assert.equal(stepOnLeave(null), 'nothing');
});

/* --- the counting itself ---------------------------------------------------------------------------------------- */

/** A counter and the listens it recorded, as the player's `logListen` + FOR YOU note would receive them. */
function ears() {
  const recorded = [];
  const why = [];
  return { recorded, why, counter: createListenCounter((src, reason) => { recorded.push(src); why.push(reason); }) };
}
/** Plays `seconds` of `src` in half-second ticks from `from`. */
function listen(counter, src, from, seconds, { duration = 180, muted = false, autoplayed = false } = {}) {
  for (let t = from; t <= from + seconds + 1e-9; t += 0.5) counter.time(src, t, duration, muted, autoplayed);
}

step('counting: a song the viewer chose is a listen after 30 s heard (as before)', () => {
  const { recorded, counter } = ears();
  listen(counter, SONG, 0, 29);
  assert.deepEqual(recorded, []);
  listen(counter, SONG, 29.5, 2);
  assert.deepEqual(recorded, [SONG]);
  listen(counter, SONG, 32, 60);
  assert.deepEqual(recorded, [SONG], 'one play is one listen');
});

step('counting: an untouched autoplayed song past 30 s is NOT a listen, and stopping it untouched never makes it one', () => {
  const { recorded, counter } = ears();
  listen(counter, SONG, 0, 45, { autoplayed: true });
  assert.deepEqual(recorded, []);
  // Leaving stops it: the bar goes back to the viewer's own track, a new file.
  counter.time(OTHER, 0, 200, false, false);
  counter.touched(SONG);
  assert.deepEqual(recorded, []);
});

step('counting: touched after 30 s heard, the held listen is recorded then, once', () => {
  const { recorded, why, counter } = ears();
  listen(counter, SONG, 0, 40, { autoplayed: true });
  assert.deepEqual(recorded, []);
  counter.touched(SONG);
  assert.deepEqual(recorded, [SONG]);
  assert.deepEqual(why, ['touched']);
  counter.touched(SONG);
  listen(counter, SONG, 40.5, 30);
  counter.ended(false);
  assert.deepEqual(recorded, [SONG], 'not twice');
});

step('counting: touched before 30 s, it is the viewer\'s song and counts at 30 s like any other', () => {
  const { recorded, counter } = ears();
  listen(counter, SONG, 0, 10, { autoplayed: true });
  counter.touched(SONG);
  assert.deepEqual(recorded, []);
  listen(counter, SONG, 10.5, 25, { autoplayed: false });
  assert.deepEqual(recorded, [SONG]);
});

step('counting: an untouched autoplayed song played to its end counts, once (short file, never reached 30 s)', () => {
  const { recorded, why, counter } = ears();
  listen(counter, SONG, 0, 12, { duration: 12, autoplayed: true });
  counter.ended(true);
  assert.deepEqual(recorded, [SONG]);
  // 'ended' is what has the player write HISTORY's line for it (a touched one reaches HISTORY through your room).
  assert.deepEqual(why, ['ended']);
  const two = ears();
  listen(two.counter, SONG, 0, 180, { autoplayed: true });
  assert.deepEqual(two.recorded, []);
  two.counter.ended(true);
  assert.deepEqual(two.recorded, [SONG]);
});

step('counting: a muted player hears nothing: an autoplayed song played muted to its end is not a listen', () => {
  const { recorded, counter } = ears();
  listen(counter, SONG, 0, 60, { muted: true, autoplayed: true });
  counter.ended(true);
  assert.deepEqual(recorded, []);
});

step('counting: a jump (seek) is not listening, and a song the viewer chose that ends early is not a listen (as before)', () => {
  const { recorded, counter } = ears();
  counter.time(SONG, 0, 180, false, false);
  counter.time(SONG, 120, 180, false, false);
  counter.time(SONG, 179, 180, false, false);
  counter.ended(false);
  assert.deepEqual(recorded, []);
});

/* --- the player's other doors ------------------------------------------------------------------------------------- */

const room = (over) => ({ playing: true, held: false, src: SONG, inLiveRoom: false, handedSrc: null, autoplayedSrc: null, ...over });

step('your room (and HISTORY through it) is not told of an untouched autoplayed song; told once it is touched', () => {
  assert.equal(auto.tellsOwnRoom(room({ autoplayedSrc: SONG })), false);
  assert.equal(auto.tellsOwnRoom(room({ autoplayedSrc: null })), true);
  // The autoplayed mark of an older song says nothing about the song on now.
  assert.equal(auto.tellsOwnRoom(room({ autoplayedSrc: OTHER })), true);
  // As before: not paused, not held, not in a live room, never a handed-over song.
  assert.equal(auto.tellsOwnRoom(room({ playing: false })), false);
  assert.equal(auto.tellsOwnRoom(room({ held: true })), false);
  assert.equal(auto.tellsOwnRoom(room({ inLiveRoom: true })), false);
  assert.equal(auto.tellsOwnRoom(room({ handedSrc: SONG })), false);
});

step('RADI-OH and the last visit\'s track: never written for an untouched autoplayed song', () => {
  assert.equal(auto.remembersPlay(SONG, SONG), false);
  assert.equal(auto.remembersPlay(SONG, null), true);
  assert.equal(auto.keptSrc(SONG, SONG, OTHER), OTHER);
  assert.equal(auto.keptSrc(SONG, null, OTHER), SONG);
  assert.equal(auto.keptSrc(null, null, OTHER), OTHER);
});

step('its end: an untouched autoplayed song stops there and the bar does not walk on into the viewer\'s queue', () => {
  assert.equal(auto.stopsAtEnd(SONG, SONG), true);
  assert.equal(auto.stopsAtEnd(SONG, null), false);
  assert.equal(auto.stopsAtEnd(null, null), false);
});

step('HISTORY\'s line for one played to its end: a profile play from THE PROFILE OF <NAME>, nobody added it', () => {
  const note = auto.autoplayEndNote({ src: SONG, title: 'SONG ONE', credit: 'MIA' }, { where: 'THE PROFILE OF MIA', href: '/profile/u-mia' }, 151.2);
  assert.deepEqual(note, {
    kind: 'song',
    ref: SONG,
    title: 'SONG ONE',
    maker: 'MIA',
    how: 'profile',
    whereLabel: 'THE PROFILE OF MIA',
    whereHref: '/profile/u-mia',
    addedBy: null,
    addedByName: 'MIA',
    lengthSeconds: 151.2,
  });
  assert.equal(auto.autoplayEndNote({ src: SONG, title: 'X' }, null, Number.NaN).lengthSeconds, null);
});

/* --- the viewer's switch ----------------------------------------------------------------------------------------- */

step('the viewer\'s switch: on for everyone (guests too) unless turned off; follows the account as profileAutoplay', () => {
  assert.equal(auto.autoplayChoiceFrom(null), true);
  assert.equal(auto.autoplayChoiceFrom('on'), true);
  assert.equal(auto.autoplayChoiceFrom('junk'), true);
  assert.equal(auto.autoplayChoiceFrom('off'), false);
  assert.equal(auto.autoplayChoiceFrom(auto.autoplayChoiceValue(false)), false);
  assert.equal(auto.autoplayChoiceFrom(auto.autoplayChoiceValue(true)), true);
  assert.equal(SYNCED_KEYS.profileAutoplay, auto.AUTOPLAY_CHOICE_KEY);
  assert.equal(auto.AUTOPLAY_CHOICE_KEY, 'debaser.profile.autoplay.v1');
});

step('the gear\'s old AUTOPLAY PROFILES: an old ON is carried over as ON; an old OFF (its default) or a choice already made is left alone', () => {
  const old = (playByDefault) => JSON.stringify({ volume: 0.8, loop: true, src: null, playByDefault, promptDismissed: false });
  assert.equal(auto.OLD_PLAYER_SETTINGS_KEY, 'debaser.audio.player.v1');
  assert.equal(auto.carriedChoice(null, old(true)), 'on');
  assert.equal(auto.autoplayChoiceFrom(auto.carriedChoice(null, old(true))), true);
  // Already chosen on the new switch: the new choice stands, whatever the old one said.
  assert.equal(auto.carriedChoice('off', old(true)), null);
  assert.equal(auto.carriedChoice('on', old(false)), null);
  // An old OFF was also never pressed: nothing is written, the viewer's default (on) holds.
  assert.equal(auto.carriedChoice(null, old(false)), null);
  assert.equal(auto.autoplayChoiceFrom(null), true);
  // Nothing kept, or something unreadable: nothing carried.
  assert.equal(auto.carriedChoice(null, null), null);
  assert.equal(auto.carriedChoice(null, '{not json'), null);
  assert.equal(auto.carriedChoice(null, 'null'), null);
  assert.equal(auto.carriedChoice(null, JSON.stringify({ playByDefault: 'true' })), null);
});

console.log(`check-profile-autoplay: ${passed} steps passed`);
