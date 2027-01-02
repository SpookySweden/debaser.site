/*
 * What ROUNDS sounds like: Landfall's own sounds, all in one file (sounds.ogg), and where each lies in it (sounds.js, made
 * by a tool, with the game's own loudness). What happened comes from the game's notes, as for the eye (effects.js); the
 * rest is heard from how the picture changes. M turns it off and on.
 */
import { PER_MARK, WHAT } from './effects.js';
import { SOUNDS } from './sounds.js';

const KEY = 'rounds.quiet';
const KEY_LOUD = 'rounds.loud';
/** As loud as all of it is at most, how many at once, and how soon the same one may come again, seconds. */
const [LOUD, VOICES, AGAIN] = [0.7, 28, 0.03];
/** SoundContainer.spatialBlend 0.5: half as far aside as it is on the map. */
const ASIDE = 0.5 / 35.56;
/** The blasts of cards by the number of the card's effect; any other one is an explosion. */
const BLASTS = { 4: 'bomb', 8: 'frost', 9: 'silence', 10: 'implode', 11: 'overpower', 12: 'nova', 13: 'shockwave' };
/** What lies there from now on, by the same numbers. */
const FIELDS = { 12: 'novaCharge', 33: 'staticField', 34: 'saw', 42: 'healing' };

export function makeSound() {
  let context;
  let out;
  let buffer;
  let quiet = false;
  /** 0 to 1, of what it is at most; and whether it is held back while the game waits. */
  let loud = 1;
  let hushed = false;
  try {
    quiet = localStorage.getItem(KEY) === '1';
    loud = Math.min(Math.max(Number(localStorage.getItem(KEY_LOUD) ?? 1) || 0, 0), 1);
  } catch { /* nothing is kept here: then it is heard */ }
  const level = () => { if (out) out.gain.value = quiet || hushed ? 0 : LOUD * loud; };
  const [last, when] = [{}, {}];
  let voices = 0;

  /** Browsers allow sound only after a press. */
  function wake() {
    if (context) { if (context.state === 'suspended') void context.resume(); return; }
    context = new AudioContext();
    out = context.createGain();
    level();
    const even = context.createDynamicsCompressor();
    out.connect(even).connect(context.destination);
    fetch(`/rounds/sounds.ogg${new URL(import.meta.url).search}`).then((answer) => { if (!answer.ok) throw new Error(String(answer.status)); return answer.arrayBuffer(); }).then((bytes) => context.decodeAudioData(bytes)).then((made) => { buffer = made; }).catch((error) => console.warn('ROUNDS without sound:', error));
  }

  function play(name, x = 0, louder = 1) {
    const all = SOUNDS[name];
    if (!buffer || !all || quiet || voices >= VOICES || context.currentTime - (when[name] ?? -1) < AGAIN) return;
    when[name] = context.currentTime;
    let pick = Math.floor(Math.random() * all.length);
    if (all.length > 1 && pick === last[name]) pick = (pick + 1) % all.length;
    last[name] = pick;
    const [from, long, decibels, pitch] = all[pick];
    const [source, gain, pan] = [context.createBufferSource(), context.createGain(), context.createStereoPanner()];
    source.buffer = buffer;
    source.playbackRate.value = 2 ** ((Math.random() * 2 - 1) * pitch / 12);
    gain.gain.value = 10 ** (decibels / 20) * Math.min(louder, 2);
    pan.pan.value = Math.min(Math.max(x * ASIDE, -1), 1);
    source.connect(gain).connect(pan).connect(out);
    voices += 1;
    source.onended = () => { voices -= 1; };
    source.start(0, from, long);
  }

  /** What the game noted in one frame. */
  function note(marks, many) {
    for (let i = 0; i < many; i += 1) {
      const [what, who, x, , a, b] = marks.subarray(i * PER_MARK, (i + 1) * PER_MARK);
      if (what === WHAT.shot) play(b > 100 ? 'shotBig' : 'shot', x);
      else if (what === WHAT.hit) play(b > 100 ? 'hitBig' : 'hit', x);
      else if (what === WHAT.ends) play('ends', x);
      else if (what === WHAT.blast) play(BLASTS[who] ?? 'explodes', x);
      else if (what === WHAT.land) play('land', x, 0.4 + a);
      else if (what === WHAT.thud) play('thud', x, Math.min(a / 1_200_000, 1.4));
      else play(['', '', '', '', 'jump', '', 'block', 'shielded', 'dies', 'breaks', 'bounces', 'cut', '', 'smash', 'teleport'][what], x);
    }
  }

  let was = null;
  /** What is heard from how the picture changes: a reload, a shield that is back, the cards, a new map, a point. */
  function hear(seen) {
    const now = { map: seen.map, picker: seen.picker, chosen: seen.chosen, taken: seen.taken, fields: seen.fields, each: Array.from({ length: seen.count }, (_, i) => { const p = seen.player(i); return { up: p[0], x: p[1], y: p[2], health: p[4], loaded: p[18], back: p[20], points: p[21], rounds: p[22] }; }) };
    if (was && was.each.length === now.each.length) {
      if (now.picker >= 0 && was.picker !== now.picker) play('cards');
      else if (now.picker >= 0 && was.chosen !== now.chosen) play('toNext');
      if (now.taken === 1 && was.taken !== 1) play('picked');
      if (now.map !== was.map) play('mapIn');
      if (now.fields > was.fields) { const [kind, x] = seen.field(now.fields - 1); play(FIELDS[kind], x); }
      now.each.forEach((one, i) => {
        const before = was.each[i];
        if (one.points > before.points || one.rounds > before.rounds) play('wins');
        if (!one.up || !before.up) return;
        if (one.loaded < 1 && before.loaded === 1) play('reload', one.x);
        if (one.loaded === 1 && before.loaded < 1) play('loaded', one.x);
        if (one.back === 1 && before.back < 1) play('blockBack', one.x);
        if (one.health > before.health + 0.01) play('heal', one.x);
        if (one.health < before.health - 0.2 && (Math.abs(one.x) > 34 || Math.abs(one.y) > 18.5)) play('edge', one.x);
      });
    }
    was = now;
  }

  function toggle() {
    quiet = !quiet;
    level();
    try { localStorage.setItem(KEY, quiet ? '1' : '0'); } catch { /* it lasts until the page is closed */ }
  }
  /** How loud, 0 to 1. */
  function setLoud(to) {
    loud = Math.min(Math.max(Number(to) || 0, 0), 1);
    level();
    try { localStorage.setItem(KEY_LOUD, String(loud)); } catch { /* as above */ }
  }
  function hush(on) { hushed = on; level(); }
  /** For the drive: whether it can be heard, and what has been played. */
  const told = () => ({ awake: Boolean(context), ready: Boolean(buffer), quiet, loud, hushed, played: Object.keys(when) });
  return { wake, note, hear, toggle, setLoud, hush, told };
}
