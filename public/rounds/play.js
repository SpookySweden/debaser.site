/*
 * The page of ROUNDS: it listens to the keys, the mouse and the gamepads, keeps the game's clock and draws what the game
 * says. What happens in the game is decided in rounds.wasm alone (built from rounds/, see its README). How it looks is in
 * look.js; where that can't run, plain shapes are drawn here instead.
 */
import { makeEffects, PER_MARK } from './effects.js';
import { call, messenger } from './far.js';
import { makeHost } from './host.js';
import { makeLook } from './look.js';
import { meet } from './meet.js';
import { makeSound } from './sound.js';

/** The game counts 180 frames a second, whatever this screen does. */
const FRAMES = 180;
/** After a stall it goes on from here instead of catching up. */
const MOST_AT_ONCE = FRAMES / 10;
/** What the game's camera sees: to its edge, where one is thrown back. */
const VIEW = { x: 35.56, y: 20 };
const COLOURS = ['#ff8a3c', '#4aa8ff', '#ff5470', '#53d06a'];
const NAMES = ['ORANGE', 'BLUE', 'RED', 'GREEN'];
const [HEAD, PER_PLAYER, PER_BULLET, PER_FIELD, PER_THING, PER_ROPE] = [15, 24, 6, 4, 6, 5];
/** What moves on the maps, by the number the game gives it (`THINGS`): a colour each. Saws cut, the last but two break, those behind are passed. */
const THING_COLOURS = { 6: '#c98f5a', 7: '#c98f5a', 8: '#2c2938', 9: '#2c2938', 10: '#d8434e', 11: '#d8434e', 12: '#d8434e', 13: '#d8434e', 100: '#a7a2b8', 101: '#d8434e' };
const THING_COLOUR = '#b3adc2';
const BEHIND = [8, 9];
/** What lies or hangs there, by the number the game gives it (`Does::number`): a colour each. */
const FIELD_COLOURS = { 4: '#ffb347', 5: '#7ddc5a', 8: '#9fdcff', 9: '#c9b6ff', 10: '#b48cff', 11: '#ff6b6b', 12: '#7fe3ff', 13: '#ff9df0', 33: '#b48cff', 34: '#ff6b6b', 31: '#ffe27a', 42: '#86e59a' };
const BOMB = 4;
const RARE = ['common', 'uncommon', 'rare'];
const [JUMP, SHOOT, BLOCK] = [1, 2, 4];
/** Far away: own keys count this many frames later (17 ms), and packets go this often, ms. */
const DELAY = 3;
const SEND_EVERY = 14;
/** Waiting for the other side is said after this long, ms. */
const PATIENCE = 400;
/** Who asked their computer for less movement gets no shaking picture. */
const STILL = matchMedia('(prefers-reduced-motion: reduce)').matches;

let canvas = document.getElementById('game');
/** One of the two draws: the game's own look, or else plain shapes with this pen. */
let scene;
let pen;
const effects = makeEffects();
const sound = makeSound();
const says = document.getElementById('says');
const score = document.getElementById('score');
const help = document.getElementById('help');
const hand = document.getElementById('hand');
const menu = document.getElementById('menu');
const invite = document.getElementById('invite');
/** The site's own message service, for the first greeting; empty on a test server, where a second tab does. */
const service = document.querySelector('meta[name="rounds-service"]').dataset;
/** How long the line of keys stays, ms. H brings it back, and takes it away. */
const HELP_FOR = 15_000;

const held = new Set();
/** Pressed since the last frame of the game: a key that is already up again still counts for one. */
const tapped = new Set();
/** A card's theme (CardInfo.colorTheme, by the number of the card) and the themes' colours, both as the game shows them. */
const THEME = '4110020110771842410330117116323240042521130331042238317103230030501';
const THEMES = ['#ff663c', '#fcef1f', '#83d3f1', '#f3ebe3', '#e425f7', '#00e544', '#f1f21c', '#ccf1ee', '#ff7fcb'];
/** Five rounds win (RoundCounter). */
const DOTS = 5;
/** What the two far apart call themselves. The game, too, shows names only then. */
const called = ['', ''];
const callOf = (i) => called[i] || NAMES[i];
const NAME_FOR = 20_000;
const tidy = (name) => String(name).replace(/[\p{C}]/gu, '').trim().slice(0, 16);
const KEYS = { KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', KeyS: 'down', ArrowDown: 'down', KeyW: 'up', ArrowUp: 'up', Space: 'jump', Mouse0: 'shoot', Mouse2: 'block' };
/** Where the mouse is, in the game's own units. */
const mouse = { x: 10, y: 0 };
let unit = 1;

let game;
/** Numbers and bytes out of the game's memory. The place is asked for before the memory: asking may make it grow, and then
 *  the one from before is gone. */
const numbersAt = (place, many) => new Float32Array(game.memory.buffer, place, many);
const bytesAt = (place, many) => new Uint8Array(game.memory.buffer, place, many);
let players = 1;
let drawnMap = -1;
let ground;
let rounds;
/** The line to the other side, when there is one: which player is here, and how it goes. */
let far = null;
let owed = 0;
let last = 0;
/** How fine the picture is drawn, 1 as fine as the screen. It goes down when the computer can't keep up and that helps. */
let fine = 1;
const pace = { since: 0, frames: 0, slow: 0, before: 0, settled: false };
const dotsPerPixel = () => (devicePixelRatio || 1) * fine;
const aims = [0, Math.PI, 0, Math.PI];
/** The card the mouse is on, while cards are laid out. */
let pointed = -1;
/** Left and right towards it are pressed every other frame: to the game one press is one step. */
let stepped = false;

/** The site lies over the game. Alone, or two here, the game waits then; online it never does: the other side plays on. */
let covered = false;
const paused = () => covered && !far;
/** What there is to set, for the site to draw. `locked`: not now. */
const settings = () => [
  { id: 'sound', label: 'SOUND', kind: 'switch', on: !sound.told().quiet },
  { id: 'loud', label: 'LOUDNESS', kind: 'range', value: Math.round(sound.told().loud * 100), from: 0, to: 100, step: 5 },
  // (Another look is the page anew.)
  { id: 'look', label: 'LOOK', kind: 'choice', value: scene ? 'real' : 'plain', options: [['real', 'THE REAL ONE'], ['plain', 'PLAIN SHAPES']], locked: Boolean(far), restarts: true },
  { id: 'name', label: 'YOUR NAME ONLINE', kind: 'text', value: myName.value, most: 16 },
  { id: 'keys', label: 'THE LINE OF KEYS', kind: 'switch', on: !help.classList.contains('away') },
  { id: 'again', label: 'START AGAIN', kind: 'press', locked: Boolean(far) },
  { id: 'next', label: 'NEXT MAP', kind: 'press', locked: Boolean(far) },
  { id: 'alone', label: 'ALONE', kind: 'press', locked: Boolean(far) },
  { id: 'here', label: '2 PLAYERS HERE', kind: 'press', locked: Boolean(far) },
  { id: 'online', label: 'ONLINE, BY A LINK', kind: 'press', locked: Boolean(far) || !invite.hidden },
];
const SETS = {
  sound: (on) => { if (Boolean(on ?? sound.told().quiet) === sound.told().quiet) sound.toggle(); },
  loud: (value) => sound.setLoud(Number(value) / 100),
  name: (value) => { myName.value = tidy(value); nameMe(); },
  keys: (on) => help.classList.toggle('away', on === undefined ? undefined : !on),
};
/** Not in the middle of a game with somebody else. */
const SETS_ALONE = {
  look(value) { const to = new URL(location.href); if (value === 'plain') to.searchParams.set('plain', ''); else to.searchParams.delete('plain'); if (to.href !== location.href) location.replace(to); },
  again: () => begin(look().map),
  next: () => begin(look().map + 1),
  alone: () => here(1),
  here: () => here(2),
  online: () => { if (invite.hidden) askSomebody(); },
};
const host = makeHost({
  does: {
    cover(on) { covered = on; held.clear(); tapped.clear(); sound.hush(paused()); if (!on) window.focus(); },
    set(id, value) { if (Object.hasOwn(SETS, id)) SETS[id](value); else if (!far && Object.hasOwn(SETS_ALONE, id)) SETS_ALONE[id](value); },
    bye() { sound.hush(true); if (far && !far.over) { far.over = true; far.channel.close(); } },
  },
  tells: { state: () => ({ online: Boolean(far) && !far.over, paused: paused() }), settings },
});

function begin(map) {
  // Alone without cards, to try things out; C gives one.
  game.start((map + game.maps()) % game.maps(), (Math.random() * 2 ** 32) >>> 0, players, players > 1 ? 1 : 0);
}

/** A new game on this computer. */
function here(count) {
  players = count;
  begin(look().map);
  host.settings();
}

/** What a button does is over when the game begins: the keys belong to the game again. */
function pressed(button, does) {
  button.addEventListener('click', () => { button.blur(); does(); });
}
pressed(document.getElementById('alone'), () => { if (!far) here(1); });
pressed(document.getElementById('full'), () => { if (!far) here(2); });
pressed(document.getElementById('online'), () => { if (!far && invite.hidden) askSomebody(); });
pressed(document.getElementById('copy'), async () => {
  const field = document.getElementById('link');
  field.select();
  try { await navigator.clipboard.writeText(field.value); } catch { document.execCommand('copy'); }
  document.getElementById('copy').textContent = 'COPIED';
  field.blur();
});

/** Makes a link for one other person, and goes on playing here until they come. */
function askSomebody() {
  const name = [...crypto.getRandomValues(new Uint8Array(16))].map((n) => n.toString(16).padStart(2, '0')).join('');
  document.getElementById('link').value = `${location.origin}${location.pathname}?meet=${name}`;
  invite.hidden = false;
  who.hidden = false;
  void beginFar(0, byLink(name));
}

/** The first greeting by a link's name: over the site's message service, or on a test server another tab of this browser. */
function byLink(name) {
  if (!service.url) return (take) => messenger(name, take);
  return (take) => meet({ url: service.url, key: service.key, name, take, lost: () => { if (!far) says.textContent = 'THE LINE TO THE SITE BROKE. RELOAD THE PAGE.'; } });
}

function press(code, key) { held.add(code); tapped.add(key); }
addEventListener('pointerdown', sound.wake);
addEventListener('keydown', (event) => {
  if (covered) return;
  sound.wake();
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  const key = KEYS[event.code];
  if (key) {
    event.preventDefault();
    if (!event.repeat) press(event.code, key);
  } else if (event.code === 'KeyM' && !event.repeat) {
    sound.toggle();
    host.settings();
  } else if (game && !event.repeat && far && event.code !== 'KeyH') {
    // The map and the score are both sides' own.
  } else if (game && !event.repeat) {
    if (event.code === 'KeyN') begin(look().map + 1);
    else if (event.code === 'KeyR') begin(look().map);
    else if (event.code === 'KeyC' && players === 1) game.deal();
    else if (event.code === 'KeyH') help.classList.toggle('away');
    else if (event.code === 'Digit1' || event.code === 'Digit2') here(Number(event.code.at(-1)));
  }
});
addEventListener('keyup', (event) => held.delete(event.code));
addEventListener('blur', () => held.clear());
addEventListener('contextmenu', (event) => event.preventDefault());
addEventListener('pointermove', (event) => {
  const scale = dotsPerPixel();
  mouse.x = (event.clientX * scale - canvas.width / 2) / unit;
  mouse.y = (canvas.height / 2 - event.clientY * scale) / unit;
});
addEventListener('mousedown', (event) => { if ((event.target === canvas || hand.contains(event.target)) && KEYS[`Mouse${event.button}`]) press(`Mouse${event.button}`, KEYS[`Mouse${event.button}`]); });
addEventListener('mouseup', (event) => held.delete(`Mouse${event.button}`));

const pressing = (key) => tapped.has(key) || [...held].some((code) => KEYS[code] === key);

/** The picture as the game gives it: see rounds-web/src/lib.rs, `picture`. */
function look() {
  const head = numbersAt(game.picture(), HEAD);
  const [map, winner, count, shots, picker, chosen, taken] = head;
  const cards = [...head.slice(7, 12)];
  const [fields, things, ropes] = head.slice(12);
  /** Each kind lies behind the one before it: gives the numbers of one of them. */
  let from = HEAD;
  const row = (many, each) => { const start = from; from += many * each; return (i) => all.subarray(start + i * each, start + (i + 1) * each); };
  const [player, bullet, field, thing, rope] = [row(count, PER_PLAYER), row(shots, PER_BULLET), row(fields, PER_FIELD), row(things, PER_THING), row(ropes, PER_ROPE)];
  // (A copy: what is asked of the game while it is drawn may move its memory.)
  const all = numbersAt(head.byteOffset, from).slice();
  return { map, winner, count, shots, picker, chosen, taken, cards, fields, things, ropes, player, bullet, field, thing, rope };
}

/** The keys as they go to whoever is choosing a card: along the cards, or to the one the mouse is on. */
function choosing(seen) {
  let x = pressing('right') - pressing('left');
  if (x) pointed = -1;
  const take = pressing('jump') || (pointed >= 0 && tapped.has('shoot') && pointed === seen.chosen);
  stepped = !stepped;
  if (!x && pointed >= 0 && stepped) x = Math.sign(pointed - seen.chosen);
  return [x, take ? JUMP : 0];
}

/** Player 1: keys and mouse. Player 2: the first gamepad; playing alone, it is yours too. */
function input() {
  const pads = (navigator.getGamepads?.() ?? []).filter((one) => one?.connected);
  const mine = far ? far.side : 0;
  const seen = look();
  for (let i = 0; i < players; i += 1) {
    if (far && i !== mine) continue;
    let x = 0, y = 0, buttons = 0;
    if (i === mine) {
      x = pressing('right') - pressing('left');
      y = pressing('up') - pressing('down');
      buttons = (pressing('jump') && JUMP) | (pressing('shoot') && SHOOT) | (pressing('block') && BLOCK);
      const [, bodyX, bodyY] = seen.player(mine);
      if (!pads.length || (players > 1 && !far)) aims[mine] = Math.atan2(mouse.y - bodyY, mouse.x - bodyX);
    }
    const pad = players === 1 || far ? pads[0] : pads[i - 1];
    if (pad) {
      const [sx, sy, ax, ay] = pad.axes;
      const down = (...list) => list.some((n) => pad.buttons[n]?.pressed);
      if (Math.hypot(sx, sy) > 0.2) { x = sx; y = -sy; }
      if (down(14)) x = -1;
      if (down(15)) x = 1;
      if (Math.hypot(ax, ay) > 0.2) aims[i] = Math.atan2(-ay, ax);
      buttons |= (down(0) && JUMP) | (down(5, 7) && SHOOT) | (down(4, 6) && BLOCK);
    }
    // Who has no gamepad chooses with the keys and the mouse too.
    if (seen.picker === i && (i === mine || !pad)) {
      const [along, take] = choosing(seen);
      x ||= along;
      buttons = (buttons & JUMP) | take;
    }
    game.set_input(i, x, y, aims[i], buttons);
  }
}

function circle(x, y, radius, from = 0, to = 2 * Math.PI) { pen.beginPath(); pen.arc(x, y, radius, from, to); }

function drawPlayer(numbers, colour) {
  const [up, x, y, radius, health, hx, hy, kx, ky, fx, fy, gx, gy, gunX, gunY, wayX, wayY, bullets, reloaded, blocking, back, , , most] = numbers;
  if (!up) return;
  pen.strokeStyle = pen.fillStyle = colour;
  pen.lineWidth = 0.19;
  pen.lineCap = 'round';
  pen.beginPath();
  for (const [ax, ay, bx, by] of [[hx, hy, fx, fy], [kx, ky, gx, gy]]) { pen.moveTo(ax, ay); pen.lineTo(bx, by); }
  pen.stroke();
  circle(x, y, radius);
  pen.fill();
  if (health < 1) {
    // What is lost is emptied from the top.
    const angle = Math.asin(2 * Math.max(health, 0) - 1);
    pen.fillStyle = '#17151f';
    circle(x, y, radius * 0.8, angle, Math.PI - angle);
    pen.fill();
  }
  // The gun, with what is left in it behind it; while it reloads, a ring that fills.
  pen.strokeStyle = '#d9d5e4';
  pen.lineWidth = 0.28;
  pen.beginPath();
  pen.moveTo(gunX - wayX * 0.3, gunY - wayY * 0.3);
  pen.lineTo(gunX + wayX * 0.6, gunY + wayY * 0.6);
  pen.stroke();
  pen.fillStyle = '#fff';
  const row = Math.min(most, 12);
  for (let i = 0; i < Math.min(bullets, row); i += 1) { circle(gunX + (i - (row - 1) / 2) * 0.35, gunY + 0.75, 0.12); pen.fill(); }
  if (reloaded < 1) { pen.lineWidth = 0.12; circle(gunX, gunY + 0.85, 0.3, Math.PI / 2, Math.PI / 2 + reloaded * 2 * Math.PI); pen.stroke(); }
  if (blocking) { pen.strokeStyle = '#fff'; pen.lineWidth = 0.2; circle(x, y, radius * 1.7); pen.stroke(); }
  else if (back < 1) { pen.strokeStyle = '#6d6880'; pen.lineWidth = 0.08; circle(x, y, radius * 1.35, Math.PI / 2, Math.PI / 2 + back * 2 * Math.PI); pen.stroke(); }
}

/** A box, a ball, a platform: behind the players or among them. */
function drawThings(seen, behind) {
  for (let i = 0; i < seen.things; i += 1) {
    const [kind, x, y, turn, wide, high] = seen.thing(i);
    if (BEHIND.includes(kind) !== behind) continue;
    pen.save();
    pen.translate(x, y);
    pen.rotate(turn);
    pen.fillStyle = THING_COLOURS[kind] ?? THING_COLOUR;
    pen.strokeStyle = '#17151f';
    pen.lineWidth = 0.08;
    if (high) { pen.beginPath(); pen.rect(-wide / 2, -high / 2, wide, high); } else circle(0, 0, wide);
    pen.fill();
    pen.stroke();
    // (A line from the middle shows how a ball turns.)
    if (!high) { pen.beginPath(); pen.moveTo(0, 0); pen.lineTo(wide, 0); pen.stroke(); }
    pen.restore();
  }
}

function drawRopes(seen) {
  pen.strokeStyle = '#6d6880';
  pen.lineWidth = 0.12;
  pen.beginPath();
  for (let i = 0; i < seen.ropes; i += 1) { const [ax, ay, bx, by] = seen.rope(i); pen.moveTo(ax, ay); pen.lineTo(bx, by); }
  pen.stroke();
}

/** Where the middle of the card before who chooses is, in the game's units. */
function chosenPlace(seen) {
  const box = hand.querySelectorAll('.card')[Math.max(seen.chosen, 0)]?.getBoundingClientRect();
  const scale = dotsPerPixel();
  return box ? [((box.left + box.width / 2) * scale - canvas.width / 2) / unit, (canvas.height / 2 - (box.bottom - box.height * 0.1) * scale) / unit] : [20, 4];
}

let drawnAt = 0;
/** Three seconds running with under 45 pictures, and it is drawn less finely. If two seconds later there aren't more of
 *  them, it was slow for another reason (a tab nobody looks at, a slow screen): then as before, and no more tries. */
function keepPace(now) {
  pace.frames += 1;
  if (now - pace.since < 1000) return;
  const { frames, before, settled } = pace, watched = scene && !settled && !document.hidden && now - pace.since < 1500;
  Object.assign(pace, { since: now, frames: 0, slow: watched && frames < 45 ? pace.slow + 1 : 0 });
  if (!watched || (before ? pace.slow < 2 && frames < 45 : pace.slow < 3)) return;
  if (before && frames < before * 1.15) { fine /= 0.8; pace.settled = true; return; }
  pace.before = frames < 45 && fine > 0.45 ? frames : 0;
  if (pace.before) fine *= 0.8;
  pace.slow = 0;
}

function draw(now) {
  keepPace(now);
  const scale = dotsPerPixel();
  const [wide, high] = [Math.round(canvas.clientWidth * scale), Math.round(canvas.clientHeight * scale)];
  if (canvas.width !== wide || canvas.height !== high) { canvas.width = wide; canvas.height = high; }
  unit = Math.min(wide / VIEW.x, high / VIEW.y) / 2;
  const seen = look();
  if (seen.map !== drawnMap) {
    drawnMap = seen.map;
    ground = numbersAt(game.ground(drawnMap), game.ground_boxes(drawnMap) * 8).slice();
    rounds = numbersAt(game.rounds(drawnMap), game.ground_rounds(drawnMap) * 3).slice();
    effects.clear();
    scene?.setMap(ground, rounds);
  }
  const time = Math.min(Math.max(now - drawnAt, 0) / 1000, 0.1);
  drawnAt = now;
  effects.step(time);
  if (scene) scene.draw(seen, time, { effects: seen.picker < 0 ? effects.draw : null, jolt: STILL ? [0, 0] : [effects.jolt.x, effects.jolt.y], choosing: seen.picker < 0 ? null : chosenPlace(seen) });
  else drawPlain(seen, wide, high);
  sound.hear(seen);
  drawScore(seen);
  drawHand(seen);
  drawNames(seen);
  const won = far?.says || (paused() ? 'PAUSED' : '') || (seen.winner < 0 ? '' : `${callOf(seen.winner)} WINS`);
  if (says.textContent !== won) says.textContent = won;
}

/** The way back: plain shapes, where the browser can't do the rest. */
function drawPlain(seen, wide, high) {
  pen.setTransform(1, 0, 0, 1, 0, 0);
  pen.fillStyle = '#0b0a0f';
  pen.fillRect(0, 0, wide, high);
  pen.setTransform(unit, 0, 0, -unit, wide / 2, high / 2);
  pen.fillStyle = '#17151f';
  pen.fillRect(-VIEW.x, -VIEW.y, 2 * VIEW.x, 2 * VIEW.y);
  pen.save();
  pen.beginPath();
  pen.rect(-VIEW.x, -VIEW.y, 2 * VIEW.x, 2 * VIEW.y);
  pen.clip();
  drawThings(seen, true);
  drawRopes(seen);
  pen.fillStyle = '#8d889c';
  pen.beginPath();
  for (let i = 0; i < ground.length; i += 8) {
    pen.moveTo(ground[i], ground[i + 1]);
    for (let j = 2; j < 8; j += 2) pen.lineTo(ground[i + j], ground[i + j + 1]);
    pen.closePath();
  }
  for (let i = 0; i < rounds.length; i += 3) { pen.moveTo(rounds[i] + rounds[i + 2], rounds[i + 1]); pen.arc(rounds[i], rounds[i + 1], rounds[i + 2], 0, 2 * Math.PI); }
  pen.fill();
  drawThings(seen, false);
  for (let i = 0; i < seen.fields; i += 1) {
    const [what, x, y, reach] = seen.field(i);
    pen.fillStyle = pen.strokeStyle = FIELD_COLOURS[what] ?? '#fff';
    circle(x, y, reach);
    pen.globalAlpha = what === BOMB ? 1 : 0.16;
    pen.fill();
    pen.globalAlpha = 0.7;
    pen.lineWidth = 0.1;
    pen.stroke();
    pen.globalAlpha = 1;
  }
  for (let i = 0; i < seen.count; i += 1) drawPlayer(seen.player(i), COLOURS[i]);
  for (let i = 0; i < seen.shots; i += 1) {
    const [owner, x, y, vx, vy, radius] = seen.bullet(i);
    // A short tail, a fiftieth of a second of its way.
    pen.strokeStyle = COLOURS[owner];
    pen.lineWidth = radius;
    pen.beginPath();
    pen.moveTo(x - vx / 50, y - vy / 50);
    pen.lineTo(x, y);
    pen.stroke();
    pen.fillStyle = '#fff';
    circle(x, y, radius);
    pen.fill();
  }
  pen.restore();
}

/** What stands on a card, asked of the game once. */
const texts = new Map();
function cardText(card) {
  if (!texts.has(card)) {
    const length = game.card(card);
    const [name, rare, colour, text, ...lines] = new TextDecoder().decode(bytesAt(game.packet(), length).slice()).split('\n');
    texts.set(card, { name, rare: RARE[rare], colour, text, lines });
  }
  return texts.get(card);
}

/** Writes only when something has changed: both run on every drawn frame. */
let written = '';
function drawScore(seen) {
  const who = Array.from({ length: seen.count }, (_, i) => {
    const has = [];
    for (let n = 0, card; (card = game.owned(i, n)) >= 0; n += 1) has.push(cardText(card).name);
    const numbers = seen.player(i);
    return { line: seen.count < 2 ? '' : `${callOf(i)}: ${numbers[22]} rounds, ${numbers[21]} points`, rounds: numbers[22], points: numbers[21], has };
  });
  const now = JSON.stringify(who);
  if (now === written) return;
  written = now;
  // RoundCounter and CardBar: a big dot for a round, a small lit one for a point; two letters for a card, the newest at the edge.
  score.replaceChildren(...who.flatMap(({ line, rounds: won, points, has }, i) => {
    const dots = Object.assign(document.createElement('span'), { className: 'dots' });
    dots.setAttribute('role', 'img');
    dots.setAttribute('aria-label', line);
    if (line) for (let n = 0; n < DOTS; n += 1) dots.append(Object.assign(document.createElement('i'), { className: n < won ? 'round' : n < won + points ? 'point' : '' }));
    const bar = Object.assign(document.createElement('span'), { className: 'bar' });
    for (const name of has) {
      const one = Object.assign(document.createElement('b'), { textContent: name[0] + name.slice(1, 2).toLowerCase() });
      one.dataset.name = name;
      one.setAttribute('aria-label', name);
      bar.append(one);
    }
    dots.dataset.side = bar.dataset.side = i;
    return [dots, bar];
  }));
}

/** Their names over their heads. */
const tags = [0, 1].map(() => document.body.appendChild(Object.assign(document.createElement('span'), { className: 'name' })));
function drawNames(seen) {
  tags.forEach((tag, i) => {
    const shown = far && seen.picker < 0 && i < seen.count && seen.player(i)[0] === 1 ? called[i] : '';
    if (tag.textContent !== shown) tag.textContent = shown;
    if (!shown) return;
    const [, x, y, radius] = seen.player(i), scale = dotsPerPixel();
    tag.style.transform = `translate(-50%, -100%) translate(${(canvas.width / 2 + x * unit) / scale}px, ${(canvas.height / 2 - (y + radius * 2.1) * unit) / scale}px)`;
  });
}

/** One's own name: kept in this browser, and told to the other side alone. */
const who = document.getElementById('who');
const myName = who.querySelector('input');
try { myName.value = tidy(localStorage.getItem('rounds.name') ?? ''); } catch { /* A browser that keeps nothing. */ }
function nameMe() {
  const name = tidy(myName.value);
  if (far) called[far.side] = name;
  try { localStorage.setItem('rounds.name', name); } catch { /* As above. */ }
}
myName.addEventListener('input', nameMe);
myName.addEventListener('keydown', (event) => { event.stopPropagation(); if (event.key === 'Enter') myName.blur(); });

let laid = '';
function drawHand(seen) {
  const now = seen.picker < 0 ? '' : `${seen.picker} ${seen.cards}`;
  if (now !== laid) {
    laid = now;
    pointed = -1;
    hand.hidden = now === '';
    document.body.classList.toggle('choosing', now !== '');
    if (now !== '') {
      const title = document.createElement('h2');
      title.textContent = `${seen.count < 2 ? '' : `${callOf(seen.picker)}: `}CHOOSE A CARD`;
      title.style.color = COLOURS[seen.picker];
      hand.replaceChildren(title, ...seen.cards.map((card, place) => {
        const { name, rare, text, lines } = cardText(card);
        const box = document.createElement('div');
        box.className = `card ${rare}`;
        box.style.setProperty('--theme', THEMES[THEME[card]]);
        // A long name is written smaller, so that it stays over its card.
        box.style.setProperty('--fits', Math.min(1, 12 / name.length));
        const picture = Object.assign(document.createElement('img'), { src: `/rounds/art/cards/${card}.webp`, alt: '', width: 480, height: 377 });
        box.append(picture, ...['corners', 'frame'].map((piece) => Object.assign(document.createElement('i'), { className: piece })));
        const add = (tag, words, kind = '') => { if (words) box.append(Object.assign(document.createElement(tag), { textContent: words, className: kind })); };
        add('h3', name);
        add('p', text);
        for (const line of lines) {
          // How much, in green or red, and then of what.
          const [, much, what] = /^(\S+)\s*(.*)$/.exec(line.slice(1)) ?? ['', line.slice(1), ''];
          const row = Object.assign(document.createElement('p'), { className: 'stat' });
          row.append(Object.assign(document.createElement('b'), { textContent: much, className: line[0] === '+' ? 'good' : 'bad' }), ` ${what}`);
          box.append(row);
        }
        add('small', rare);
        // (Only when the mouse moves: a card that is laid under a mouse at rest isn't pointed at.)
        box.addEventListener('pointermove', (event) => { if (event.movementX || event.movementY) pointed = place; });
        box.addEventListener('pointerleave', () => { if (pointed === place) pointed = -1; });
        return box;
      }));
    }
  }
  [...hand.querySelectorAll('.card')].forEach((box, place) => {
    box.classList.toggle('chosen', place === seen.chosen);
    box.classList.toggle('taken', seen.taken === 1 && place === seen.chosen);
    box.classList.toggle('left', seen.taken === 1 && place !== seen.chosen);
  });
}

function frame(now) {
  requestAnimationFrame(frame);
  // It waits: nothing moves and next to nothing is drawn, so that what lies over it has the computer.
  if (paused()) {
    owed = 0;
    last = now;
    if (now - drawnAt > 250) draw(now);
    return;
  }
  // Ahead of the other side: a little slower, so that both guess equally much.
  const slower = far ? 1 - Math.min(Math.max(far.lead, 0), 10) / 200 : 1;
  owed = Math.min(owed + ((now - last) / 1000) * FRAMES * slower, MOST_AT_ONCE);
  last = now;
  while (owed >= 1) {
    owed -= 1;
    input();
    if (!game.advance()) { owed = 0; break; }
    const many = game.noted();
    if (many) {
      const marks = numbersAt(game.marks(), many * PER_MARK).slice();
      effects.note(marks, many, scene?.skins ?? []);
      sound.note(marks, many);
    }
    tapped.clear();
    if (far) far.moved = now;
  }
  if (far) talk(now);
  draw(now);
}

/** Tells the other side what was pressed here, and the reader how the line is. */
function talk(now) {
  if (far.over) return;
  if (now - far.sent >= SEND_EVERY && far.channel.readyState === 'open') {
    far.sent = now;
    far.channel.send(bytesAt(game.packet(), game.packet_for(1 - far.side)).slice());
    // (Again and again: on this line something may get lost.)
    if (now - far.named > 1000) { far.named = now; far.channel.send(JSON.stringify({ name: called[far.side] })); }
  }
  far.lead += (game.lead() - far.lead) * 0.05;
  if (game.parted_at() >= 0) { far.over = true; far.channel.close(); far.says = 'THE TWO GAMES NO LONGER AGREE. START A NEW ONE.'; }
  else far.says = now - far.moved > PATIENCE ? 'WAITING FOR THE OTHER SIDE' : '';
}

/** Side 0 calls, side 1 answers. What is played here goes on until they have met. */
async function beginFar(side, passes) {
  const servers = [{ urls: 'stun:stun.cloudflare.com:3478' }];
  const gone = () => { if (far && !far.over) { far.over = true; far.says = 'THE OTHER SIDE HAS LEFT'; host.state(); } };
  const terms = { map: Math.floor(Math.random() * game.maps()), seed: (Math.random() * 2 ** 32) >>> 0 };
  const line = await call({ side, passes, servers, terms, gone });
  players = 2;
  invite.hidden = true;
  menu.hidden = true;
  // Who was still writing their name plays now: the keys belong to the game.
  myName.blur();
  game.start_far(line.terms.map, line.terms.seed, players, side, DELAY);
  far = { side, channel: line.channel, lead: 0, sent: 0, named: 0, moved: performance.now(), says: '', over: false };
  globalThis.ROUNDS = { game, look, far, sound, drawn: scene ? 'look' : 'plain' };
  sound.hush(false);
  host.state();
  host.settings();
  says.textContent = '';
  who.hidden = false;
  nameMe();
  setTimeout(() => { who.hidden = true; }, NAME_FOR);
  line.channel.onmessage = (event) => {
    if (typeof event.data === 'string') {
      if (event.data.length < 200) try { called[1 - side] = tidy(JSON.parse(event.data).name ?? ''); } catch { /* Not a name. */ }
      return;
    }
    const packet = new Uint8Array(event.data);
    if (packet.length > 2048) return;
    bytesAt(game.packet(), packet.length).set(packet);
    game.receive(packet.length);
  };
}

try {
  const answer = await fetch(`/rounds/rounds.wasm${new URL(import.meta.url).search}`);
  if (!answer.ok) throw new Error(`the game's file: ${answer.status}`);
  game = (await WebAssembly.instantiate(await answer.arrayBuffer())).instance.exports;
  const asked = new URLSearchParams(location.search);
  const link = asked.get('meet');
  // (`?plain`: the plain shapes, for a slow computer or to compare.)
  if (!asked.has('plain')) { try { scene = await makeLook(canvas); canvas.addEventListener('webglcontextlost', () => { if (!far) location.reload(); }); } catch (error) { console.warn('ROUNDS in plain shapes:', error); } }
  // A canvas that has been asked for WebGL gives no pen any more.
  pen = scene ? null : canvas.getContext('2d', { alpha: false });
  if (!scene && !pen) { const plain = canvas.cloneNode(); canvas.replaceWith(plain); canvas = plain; pen = canvas.getContext('2d', { alpha: false }); }
  begin(0);
  draw(performance.now());
  host.ready();
  if (link || asked.has('far')) {
    // Who follows a link comes second; `?far=` is for the page this one is framed in, which says who is who.
    menu.hidden = true;
    says.textContent = 'LOOKING FOR THE OTHER SIDE';
    who.hidden = false;
    const passes = link ? byLink(link.slice(0, 64)) : (take) => messenger(null, take);
    await beginFar(link || asked.get('far') === '1' ? 1 : 0, passes);
  } else says.textContent = '';
  setTimeout(() => { help.classList.add('away'); menu.classList.add('quiet'); }, HELP_FOR);
  last = performance.now();
  requestAnimationFrame(frame);
  // For the drive (scripts/drive-rounds.cjs): the game as it is running.
  globalThis.ROUNDS ??= { game, look, far, sound, drawn: scene ? 'look' : 'plain' };
} catch (error) {
  says.textContent = `The game did not load (${error.message}). Reload the page to try again.`;
  host.cannot(error.message);
}
