/*
 * The page of ROUNDS: it listens to the keys, keeps the game's clock and draws what the game says. What happens in the game
 * is decided in rounds.wasm alone (built from rounds/, see its README). For now one player and the moving alone: the game
 * underneath already has the gun, the block and the score, which this page neither sends nor shows. Plain shapes, no art.
 */
/** The game counts 180 frames a second, whatever this screen does. */
const FRAMES = 180;
/** After a stall it goes on from here instead of catching up. */
const MOST_AT_ONCE = FRAMES / 10;
/** What the game's camera sees: to its edge, where one is thrown back. */
const VIEW = { x: 35.56, y: 20 };
const COLOUR = '#ff8a3c';
/** Where the player's numbers stand in the picture, and how many of them are the body. */
const [HEAD, BODY] = [4, 13];
const JUMP = 1;

const canvas = document.getElementById('game');
const pen = canvas.getContext('2d', { alpha: false });
const says = document.getElementById('says');
const help = document.getElementById('help');
/** How long the line of keys stays, ms. H brings it back, and takes it away. */
const HELP_FOR = 15_000;

const held = new Set();
/** Pressed since the last frame of the game: a key that is already up again still counts for one. */
const tapped = new Set();
const KEYS = { KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', KeyS: 'down', ArrowDown: 'down', KeyW: 'up', ArrowUp: 'up', Space: 'jump' };

let game;
let drawnMap = -1;
let ground;
let owed = 0;
let last = 0;

function begin(map) {
  game.start((map + game.maps()) % game.maps(), 1, 1);
}

function press(code, key) { held.add(code); tapped.add(key); }
addEventListener('keydown', (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  const key = KEYS[event.code];
  if (key) {
    event.preventDefault();
    if (!event.repeat) press(event.code, key);
  } else if (game && !event.repeat) {
    if (event.code === 'KeyN') begin(look().map + 1);
    else if (event.code === 'KeyR') begin(look().map);
    else if (event.code === 'KeyH') help.classList.toggle('away');
  }
});
addEventListener('keyup', (event) => held.delete(event.code));
addEventListener('blur', () => held.clear());

const pressing = (key) => tapped.has(key) || [...held].some((code) => KEYS[code] === key);

/** The picture as the game gives it: see rounds-web/src/lib.rs, `picture`. */
function look() {
  const head = new Float32Array(game.memory.buffer, game.picture(), HEAD);
  return { map: head[0], player: () => new Float32Array(game.memory.buffer, head.byteOffset + 4 * HEAD, BODY) };
}

/** The keys, or the first gamepad when it is used. */
function input() {
  let x = pressing('right') - pressing('left');
  let y = pressing('up') - pressing('down');
  let jump = pressing('jump');
  const pad = (navigator.getGamepads?.() ?? []).find((one) => one?.connected);
  if (pad) {
    const [sx, sy] = pad.axes;
    if (Math.hypot(sx, sy) > 0.2) { x = sx; y = -sy; }
    if (pad.buttons[14]?.pressed) x = -1;
    if (pad.buttons[15]?.pressed) x = 1;
    jump ||= pad.buttons[0].pressed;
  }
  game.set_input(0, x, y, 0, jump ? JUMP : 0);
}

function circle(x, y, radius, from = 0, to = 2 * Math.PI) { pen.beginPath(); pen.arc(x, y, radius, from, to); }

function drawPlayer(numbers) {
  const [up, x, y, radius, health, hx, hy, kx, ky, fx, fy, gx, gy] = numbers;
  if (!up) return;
  pen.strokeStyle = pen.fillStyle = COLOUR;
  pen.lineWidth = 0.19;
  pen.lineCap = 'round';
  pen.beginPath();
  for (const [ax, ay, bx, by] of [[hx, hy, fx, fy], [kx, ky, gx, gy]]) { pen.moveTo(ax, ay); pen.lineTo(bx, by); }
  pen.stroke();
  circle(x, y, radius);
  pen.fill();
  if (health < 100) {
    // What is lost is emptied from the top.
    const angle = Math.asin(2 * (Math.max(health, 0) / 100) - 1);
    pen.fillStyle = '#17151f';
    circle(x, y, radius * 0.8, angle, Math.PI - angle);
    pen.fill();
  }
}

function draw() {
  const scale = devicePixelRatio || 1;
  const [wide, high] = [Math.round(canvas.clientWidth * scale), Math.round(canvas.clientHeight * scale)];
  if (canvas.width !== wide || canvas.height !== high) { canvas.width = wide; canvas.height = high; }
  const unit = Math.min(wide / VIEW.x, high / VIEW.y) / 2;
  const seen = look();
  if (seen.map !== drawnMap) {
    drawnMap = seen.map;
    ground = new Float32Array(game.memory.buffer, game.ground(drawnMap), game.ground_boxes(drawnMap) * 8).slice();
  }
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
  pen.fillStyle = '#8d889c';
  pen.beginPath();
  for (let i = 0; i < ground.length; i += 8) {
    pen.moveTo(ground[i], ground[i + 1]);
    for (let j = 2; j < 8; j += 2) pen.lineTo(ground[i + j], ground[i + j + 1]);
    pen.closePath();
  }
  pen.fill();
  drawPlayer(seen.player());
  pen.restore();
}

function frame(now) {
  requestAnimationFrame(frame);
  owed = Math.min(owed + ((now - last) / 1000) * FRAMES, MOST_AT_ONCE);
  last = now;
  while (owed >= 1) {
    owed -= 1;
    input();
    tapped.clear();
    game.advance();
  }
  draw();
}

try {
  const answer = await fetch('/rounds/rounds.wasm');
  if (!answer.ok) throw new Error(`the game's file: ${answer.status}`);
  game = (await WebAssembly.instantiate(await answer.arrayBuffer())).instance.exports;
  begin(0);
  says.textContent = '';
  setTimeout(() => help.classList.add('away'), HELP_FOR);
  last = performance.now();
  requestAnimationFrame(frame);
  // For the drive (scripts/drive-rounds.cjs): the game as it is running.
  globalThis.ROUNDS = { game, look };
} catch (error) {
  says.textContent = `The game did not load (${error.message}). Reload the page to try again.`;
}
