/*
 * SOUP 2's clip: OMEGA's own engine (soup.ts switched on) at Luke's setup (600 by 323 cells, CYCLE 10, DETAIL HIGH, SIGNAL's ground),
 * the map alone, at the real pace, large words over it.
 *   node Temp/SOUP-2/film.cjs --still out.png --at 3:00,3:30      moments of the default hour, two across, half size
 *   node Temp/SOUP-2/film.cjs --sheet out.png --at ... --say "a|b" one large picture under another, with its words
 *   node Temp/SOUP-2/film.cjs --mp4 out.mp4                       needs ffmpeg
 *   node Temp/SOUP-2/film.cjs --prove                             the frames before and after against the engine with the soup off
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { engine, png, random } = require('./load.cjs');
const opt = (name) => (process.argv.includes(`--${name}`) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : null);
const [CW, CH] = [600, 323];
const FPS = 30;
const N = Number(opt('cycle') ?? 40);

function start(on) {
  const e = engine();
  const { SOUP } = e.lib('cyclical/soup.ts');
  SOUP.on = on;
  e.lib('cyclical/map-marks.ts').MAP_MARKS.on = false;
  const ground = e.lib('theme.ts').themeGround('signal', true);
  const values = e.values();
  e.clock.now = e.moment(N, 0.03);
  const env = { w: CW, h: CH, pointer: null, solids: [], random: random(7), ground };
  const state = e.O.omegaEngine.init(env, values);
  e.D.pourOf(state.cosmos.cycle, 60_000);
  return { e, SOUP, frame: (f) => {
    const pixels = new Uint32Array(CW * CH);
    const was = e.clock.now;
    e.clock.now = e.moment(N, f);
    const dt = e.clock.now - was;
    e.O.omegaEngine.step(state, values, env, dt);
    e.O.omegaEngine.render(state, values, pixels, e.palette, env);
    for (let i = 0; i < pixels.length; i += 1) if (pixels[i] === 0) pixels[i] = ground;
    return pixels;
  } };
}
const minuteOf = (text) => { const [m, s] = text.split(':').map(Number); return (m + s / 60) / 60; };
/** The clip: 2:44 to 5:13 of the hour, at the pace of his ten-minute cycle (25 seconds). */
const [FROM, TO] = [0.0455, 0.087];
const SECONDS = (TO - FROM) * 600;
const luma = (p) => 0.2126 * (p & 255) + 0.7152 * ((p >>> 8) & 255) + 0.0722 * ((p >>> 16) & 255);

if (opt('still') !== null) {
  const run = start(!process.argv.includes('--off'));
  const at = opt('at').split(',').map(minuteOf);
  const cols = Number(opt('cols') ?? 2);
  const sheet = new Uint32Array(CW * cols * CH * Math.ceil(at.length / cols));
  at.forEach((f, n) => {
    const p = run.frame(f);
    let sum = 0;
    for (const c of p) sum += luma(c);
    console.log(opt('at').split(',')[n], 'mean light', (sum / p.length / 255).toFixed(3));
    for (let y = 0; y < CH; y += 1) sheet.set(p.subarray(y * CW, y * CW + CW), (Math.floor(n / cols) * CH + y) * CW * cols + (n % cols) * CW);
  });
  png(opt('still'), sheet, CW * cols, CH * Math.ceil(at.length / cols));
}
/* ---------------------------------------------------------------- the clip: the map three dots a cell, a band of large words over it */
const BY = 3;
const BAND = 243;
const [WIDE, TALL] = [CW * BY, CH * BY + BAND];
/** From (the hour's minute): its name, what goes on, how old the universe is. */
const SAYS = [
  ['0:00', 'THE RAINBOW', 'THE OPENING AS IT IS NOW', ''],
  ['3:00', 'THE COLOURS COME LOOSE', 'EACH OPENS INTO THE WHOLE SPECTRUM', 'A SPLIT SECOND'],
  ['3:25', 'IT BUBBLES INTO WHITE', 'ALL COLOURS BOUND TOGETHER ARE WHITE', 'A SPLIT SECOND'],
  ['3:50', 'THE FIRST ELEMENTS', 'FOUR JOIN: HELIUM. SINGLE: HYDROGEN', '3 MINUTES'],
  ['4:07', 'SOUND', 'A WAVE RUNS OUT FROM EVERY THICK PLACE', 'TO 100 000 YEARS'],
  ['4:27', 'IT COOLS', 'WHITE, CREAM, GOLD, ORANGE', 'TO 380 000 YEARS'],
  ['4:44', 'FIRST LIGHT', 'IT CLEARS. THE OLDEST LIGHT WE CAN SEE', '380 000 YEARS'],
  ['4:59', 'THE DARK', 'THE WEB WAS THERE ALL ALONG', ''],
].map(([at, ...rest]) => [minuteOf(at), ...rest]);
function painter(run) {
  const { wordCells, wordWidth } = run.e.lib('cyclical/map-words.ts');
  const dye = (name) => run.e.palette[name];
  const black = run.e.E.pixel(0, 0, 0);
  const cells = new Map();
  const words = (frame, text, x, y, by, ink) => {
    const tw = wordWidth(text) + 4;
    if (!cells.has(text)) {
      // (The site's letters have no stops: a full stop, a comma and a colon are put in as their dots, in a letter's own room.)
      const own = new Set(wordCells(text.replace(/[.,:]/g, ' '), 2, 2, tw, 12));
      const step = wordWidth('AA') - wordWidth('A');
      [...text].forEach((c, k) => {
        const at = 2 + k * step + (c === ':' ? 1 : 0);
        if ('.,:'.includes(c)) own.add(6 * tw + at);
        if (c === ',') own.add(7 * tw + at);
        if (c === ':') own.add(6 * tw + at).add(3 * tw + at);
      });
      if (text.includes(':')) own.delete(-1);
      cells.set(text, own);
    }
    for (const c of cells.get(text)) {
      const [px, py] = [Math.round(x) + ((c % tw) - 2) * by, Math.round(y) + (Math.floor(c / tw) - 2) * by];
      for (let dy = 0; dy < by; dy += 1) for (let dx = 0; dx < by; dx += 1) if (px + dx >= 0 && px + dx < WIDE && py + dy < TALL) frame[(py + dy) * WIDE + px + dx] = ink;
    }
  };
  const right = (text, by) => WIDE - 30 - wordWidth(text) * by;
  return (f, pixels) => {
    const frame = new Uint32Array(WIDE * TALL).fill(black);
    const now = SAYS.reduce((a, b) => (f >= b[0] ? b : a));
    const s = Math.floor(f * 3600 + 1e-6);
    words(frame, now[1], 30, 24, 13, dye('white'));
    words(frame, now[2], 30, 111, 9, dye('daffodil'));
    const clock = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    words(frame, clock, right(clock, 13), 24, 13, dye('white'));
    if (now[3] !== '') words(frame, `AGE: ${now[3]}`, 30, 177, 9, dye('light-blue'));
    for (let y = 0; y < CH * BY; y += 1) {
      const from = Math.floor(y / BY) * CW;
      const to = (y + BAND) * WIDE;
      for (let x = 0; x < WIDE; x += 1) frame[to + x] = pixels[from + Math.floor(x / BY)];
    }
    return frame;
  };
}

/** Large pictures in order, one under another (a phone's width), each with its words. */
if (opt('sheet') !== null) {
  const run = start(true);
  const paint = painter(run);
  const at = opt('at').split(',').map(minuteOf);
  const rows = at.length;
  const gap = 30;
  const [sw, sh] = [WIDE, (TALL + gap) * rows - gap];
  const sheet = new Uint32Array(sw * sh).fill(run.e.E.pixel(70, 70, 78));
  // (Stepped there, as the page would be.)
  for (let f = 0.045, n = 0; n < at.length; f += 1 / 9000) {
    const p = run.frame(Math.min(f, at[n]));
    if (f < at[n]) continue;
    const frame = paint(at[n], p);
    for (let y = 0; y < TALL; y += 1) sheet.set(frame.subarray(y * WIDE, y * WIDE + WIDE), (n * (TALL + gap) + y) * sw);
    n += 1;
  }
  png(opt('sheet'), sheet, sw, sh);
}

/** Every tenth of a second of the clip small, in order, many across: what is looked at for jumps. */
if (opt('contact') !== null) {
  const run = start(true);
  const [a, b] = (opt('span') ?? '2:58,5:02').split(',').map(minuteOf);
  const every = Number(opt('every') ?? 0.25) / 600;
  const count = Math.floor((b - a) / every) + 1;
  const cols = 5;
  const [tw, th] = [CW / 2, Math.floor(CH / 2)];
  const sheet = new Uint32Array(tw * cols * th * Math.ceil(count / cols));
  for (let n = 0; n < count; n += 1) {
    const p = run.frame(a + n * every);
    for (let y = 0; y < th; y += 1) for (let x = 0; x < tw; x += 1) sheet[(Math.floor(n / cols) * th + y) * tw * cols + (n % cols) * tw + x] = p[y * 2 * CW + x * 2];
  }
  png(opt('contact'), sheet, tw * cols, th * Math.ceil(count / cols));
}

if (opt('mp4') !== null) {
  const run = start(true);
  const paint = painter(run);
  const total = Math.round(SECONDS * FPS);
  fs.mkdirSync(path.dirname(opt('mp4')), { recursive: true });
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${WIDE}x${TALL}`, '-r', String(FPS), '-i', '-', '-vf', 'format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', opt('crf') ?? '23', '-maxrate', '7000k', '-bufsize', '14000k', '-movflags', '+faststart', opt('mp4')], { stdio: ['pipe', 'inherit', 'inherit'] });
  const BLOCK = 30;
  const [bw, bh] = [CW / BLOCK, Math.floor(CH / BLOCK)];
  const lights = [];
  const blocks = [];
  (async () => {
    for (let k = 0; k < total; k += 1) {
      const f = FROM + k / FPS / 600;
      const p = run.frame(f);
      const own = new Float32Array(bw * bh);
      let sum = 0;
      for (let y = 0; y < CH; y += 1) for (let x = 0; x < CW; x += 1) {
        const v = luma(p[y * CW + x]) / 255;
        sum += v;
        if (y < bh * BLOCK) own[Math.floor(y / BLOCK) * bw + Math.floor(x / BLOCK)] += v / BLOCK / BLOCK;
      }
      lights.push(sum / p.length);
      blocks.push(own);
      const ready = ff.stdin.write(Buffer.from(paint(f, p).buffer));
      if (!ready) await new Promise((go) => ff.stdin.once('drain', go));
    }
    ff.stdin.end();
    ff.on('close', (code) => {
      const sec = (k) => { const s = (FROM + k / FPS / 600) * 3600; return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`; };
      let most = 0;
      for (let k = 1; k < total; k += 1) if (Math.abs(lights[k] - lights[k - 1]) > Math.abs(lights[most + 1] - lights[most])) most = k - 1;
      const top = lights.indexOf(Math.max(...lights));
      console.log(`${opt('mp4')}: ${total} frames, ${(fs.statSync(opt('mp4')).size / 1e6).toFixed(1)} MB`);
      console.log(`mean light, 1 a flat white: most ${lights[top].toFixed(3)} at ${sec(top)}; most changed from one picture to the next ${Math.abs(lights[most + 1] - lights[most]).toFixed(4)} at ${sec(most)}`);
      console.log(`every second: ${lights.filter((_, k) => k % FPS === 0).map((v) => v.toFixed(2)).join(' ')}`);
      // A flash: a tenth of full light up and a tenth down (or down and up) within a second. The largest share of the picture that does it in any second.
      let worst = [0, 0];
      for (let k = 0; k + FPS < total; k += 3) {
        let n = 0;
        for (let b = 0; b < bw * bh; b += 1) {
          let [low, high, fell, rose, both] = [2, -1, false, false, false];
          for (let j = k; j <= k + FPS; j += 1) {
            const v = blocks[j][b];
            if (high - v >= 0.1) { if (rose) both = true; fell = true; low = v; high = v; }
            if (v - low >= 0.1) { if (fell) both = true; rose = true; high = v; low = v; }
            low = Math.min(low, v);
            high = Math.max(high, v);
          }
          if (both) n += 1;
        }
        if (n / (bw * bh) > worst[0]) worst = [n / (bw * bh), k];
      }
      console.log(`flash: at most ${(100 * worst[0]).toFixed(1)}% of the picture goes a tenth of full light up and down within a second (at ${sec(worst[1])}; the usual limit for safety is 25%, three times a second)`);
      process.exitCode = code;
    });
  })();
}

/** The soup on against off, cell for cell: all the same up to 3:00 and from `SOUP.to`, all through the rest of the cycle; and not the same between (or this proves nothing). */
if (process.argv.includes('--prove')) {
  let bad = 0;
  const [on, off] = [start(true), start(false)];
  const to = on.SOUP.to;
  const at = [];
  for (let f = 0.00002; f < 0.004; f += 0.00002) at.push(f);
  for (let f = 0.004; f < 0.05; f += 1 / 7200) at.push(f);
  at.push(0.05);
  for (let f = 0.0501; f < to; f += 1 / 3600) at.push(f);
  at.push(to);
  for (let f = to + 1e-6; f < 0.12; f += 1 / 7200) at.push(f);
  for (let f = 0.12; f < 1; f += 0.01) at.push(f);
  let [same, differ] = [0, 0];
  for (const f of at) {
    const [a, b] = [on.frame(f), off.frame(f)];
    let n = 0;
    for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) n += 1;
    const inside = f > 0.05 && f < to;
    if (inside) differ += n > 0 ? 1 : 0;
    else if (n === 0) same += 1;
    else { bad += 1; if (bad < 9) console.log(`FAIL at ${(f * 60).toFixed(3)} min: ${n} cells differ`); }
  }
  const inside = at.filter((f) => f > 0.05 && f < to).length;
  console.log(`cycle ${N}: ${same} pictures outside the soup the same cell for cell, ${bad} not; ${differ} of ${inside} inside it differ`);
  // The same moment drawn on a page opened just then.
  let odd = 0;
  const [ran, plain] = [start(true), start(false)];
  const moments = [0.0525, 0.056, 0.0625, 0.0655, 0.069, 0.073, 0.0765, 0.0805];
  for (let f = 0.045, n = 0; n < moments.length; f += 1 / 3600) {
    if (f < moments[n]) { ran.frame(f); plain.frame(f); continue; }
    const [a, b] = [ran.frame(moments[n]), start(true).frame(moments[n])];
    const cells = a.filter((v, i) => v !== b[i]).length;
    // (The far light behind the web settles by the frame, soup or no soup: what differs without it is not the soup's.)
    const [c, d] = [plain.frame(moments[n]), start(false).frame(moments[n])];
    const own = c.filter((v, i) => v !== d[i]).length;
    console.log(`a page opened at ${(moments[n] * 60).toFixed(2)} min against one that ran there: ${cells} cells differ (with the soup off: ${own})`);
    odd += Math.max(0, cells - own);
    n += 1;
  }
  if (bad > 0 || differ < inside * 0.98 || odd > 0) process.exitCode = 1;
}
