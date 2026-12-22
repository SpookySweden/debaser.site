/*
 * THE-VIEW's clips for Luke, drawn by OMEGA's own engine at his setup (600 by 323 cells of 4, CYCLE 10, DETAIL HIGH, SIGNAL's
 * ground). Nothing here is in the site: the inside opening and the soup are drawn here, over the engine's picture, for him to
 * judge first.
 *   node Temp/THE-VIEW/film.cjs <survey|edges|opening|soup> [--strip out.png [--at 0,0.2,...]] [--mp4 out.mp4]
 * --strip: a few moments of it as one picture (what is looked at before a film is made). --mp4 needs ffmpeg.
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { borrow, engine, png, random } = require('./load.cjs');

const opt = (name) => (process.argv.includes(`--${name}`) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : null);
const scene = process.argv[2];
const FPS = 30;
const [CW, CH] = [600, 323];
// NIGHT SKY's first glow (branch claude/first-glow-1222, not on main): its colours and light by age, near and wide. Softened for
// Luke's eyes, asked of NIGHT SKY: never near white, a warm cream first, then gold and orange; and drawn seething (`seethe`, below).
const soft = (text, pairs) =>
  pairs.reduce((t, [from, to]) => {
    if (t.split(from).length !== 2) throw new Error(`not there once: ${from}`);
    return t.replace(from, () => to);
  }, text.replace(/\r\n/g, '\n'));
const theirs = (name) => fs.readFileSync(path.join(__dirname, `${name}-first-glow.txt`), 'utf8');
if (scene === 'soup') {
  borrow('starfieldplus/draw-last.ts', theirs('draw-last'));
  borrow(
    'starfieldplus/nightsky.ts',
    soft(theirs('nightsky'), [
      ['first: 0.74, fog: 0.95', 'first: 0.68, fog: 0.74'],
      ["const orange = dye(palette, 'tangerine');", "const orange = mix(dye(palette, 'tangerine'), dye(palette, 'daffodil'), 0.12);"],
      ["const white = dye(palette, 'vellum');", "const white = mix(dye(palette, 'vellum'), mix(dye(palette, 'tangerine'), dye(palette, 'daffodil'), 0.45), 0.72);"],
      ["const gold = mix(mix(white, dye(palette, 'daffodil'), 0.5), orange, 0.25);", "const gold = mix(dye(palette, 'tangerine'), dye(palette, 'daffodil'), 0.36);"],
      ['  if (glow <= 0.004) return;', '  if (glow <= 0.004) return;\n  const own = (globalThis as { SEETHE?: (...all: unknown[]) => void }).SEETHE;\n  if (own !== undefined) return own(pixels, w, h, ground, ink, glow, through);'],
    ]),
  );
}
const e = engine();
const { S, O, V, C, E, D, clock, palette } = e;
const { mix, pixel } = E;
const { H, W } = e.lib('cyclical/rails.ts');
const { wordCells, wordWidth } = e.lib('cyclical/map-words.ts');
// (HOME is being switched off for now: none of its marks.)
e.lib('cyclical/map-marks.ts').MAP_MARKS.on = false;
const GROUND = e.lib('theme.ts').themeGround('signal', true);
const values = e.values();
const dye = (name) => palette[name];
const N = 40;
const DT = 1000 / 60;
/** A cell's own luck, 0 to 1 (a full mix: a plain multiply stood in stripes). */
const luckAt = (i) => {
  let k = Math.imul(i ^ (i >>> 16), 0x7feb352d);
  k = Math.imul(k ^ (k >>> 15), 0x846ca68b);
  return ((k ^ (k >>> 16)) >>> 0) / 4294967296;
};
const clamp = (v) => Math.min(1, Math.max(0, v));
const ease = (u) => C.ease(clamp(u));

/** A sky at share `f` of a cycle, stepped and drawn by hand. */
function sky(f, w = CW, h = CH, solids = []) {
  clock.now = e.moment(N, f);
  const env = { w, h, pointer: null, solids, random: random(7), ground: GROUND };
  const state = V.surveyEngine.init(env, values);
  const pixels = new Uint32Array(w * h);
  return {
    env,
    state,
    step: (n = 1, dt = DT) => {
      for (let k = 0; k < n; k += 1) {
        clock.now += dt;
        V.surveyEngine.step(state, values, env);
      }
    },
    draw: () => {
      pixels.fill(0);
      V.surveyEngine.render(state, values, pixels, palette, env);
      for (let i = 0; i < pixels.length; i += 1) if (pixels[i] === 0) pixels[i] = GROUND;
      return pixels;
    },
    act: (name) => V.surveyEngine.action(state, name, values, env),
  };
}

/** A spiral that isn't HOME, at the stage of life `stage` at share `f`: its dot. */
function spiral(state, stage, f) {
  const { fateAt, fateOf, newFate, stageOf } = e.lib('cyclical/fate.ts');
  const { galaxySeed, HOME_SEED, specOfDot } = e.lib('cyclical/galaxies.ts');
  const { cosmos } = state;
  const q = cosmos.cycle.matter;
  for (let i = 0; i < q.n; i += 1) {
    const seed = galaxySeed(cosmos.u, cosmos.n, q, i);
    if (cosmos.rails.matterIn[i] !== 1 && seed !== HOME_SEED && specOfDot(cosmos.cycle, q, i, seed).kind === 'spiral' && stageOf(fateOf(fateAt(cosmos.cycle, i, newFate())), f).stage === stage) return i;
  }
  throw new Error(`no ${stage} spiral`);
}

/* ---------------------------------------------------------------- the film's frame: pictures side by side, big words over them */
/** Words in the site's cell letters, each cell `by` dots, on a dark plate. */
function words(frame, w, h, text, x, y, by, ink = dye('white')) {
  const [tw, th] = [wordWidth(text) + 4, 9];
  const cells = wordCells(text, 2, 2, tw, th);
  for (let cy = 0; cy < th; cy += 1)
    for (let cx = 0; cx < tw; cx += 1) {
      const c = cells.has(cy * tw + cx) ? ink : pixel(0, 0, 0);
      for (let dy = 0; dy < by; dy += 1)
        for (let dx = 0; dx < by; dx += 1) {
          const [px, py] = [Math.round(x) + cx * by + dx, Math.round(y) + cy * by + dy];
          if (px >= 0 && py >= 0 && px < w && py < h) frame[py * w + px] = c;
        }
    }
}
const wide = (text, by) => (wordWidth(text) + 4) * by;
/** A picture of cells put at (x, y), each cell `by` dots. */
function put(frame, w, pixels, pw, ph, x, y, by) {
  for (let py = 0; py < ph * by; py += 1) {
    const row = Math.floor(py / by) * pw;
    const at = (y + py) * w + x;
    for (let px = 0; px < pw * by; px += 1) frame[at + px] = pixels[row + Math.floor(px / by)];
  }
}

/** The page's own bar along the foot, as much of the sky as it covers on his screen (90 of 1290): a plain field, not its picture. */
const BAR = 23;
const SOLID = [{ x0: 0, y0: CH - BAR, x1: CW, y1: CH }];
function bar(pixels) {
  for (let i = (CH - BAR) * CW; i < pixels.length; i += 1) pixels[i] = dye('sepia-paper');
  return pixels;
}

/* ---------------------------------------------------------------- the four */
const SCENES = {
  /** One picture at his size: in a galaxy, the whole universe, and back. */
  survey: () => {
    const [w, h] = [CW * 2, CH * 2];
    const frame = new Uint32Array(w * h);
    const run = sky(0.52, CW, CH, SOLID);
    const { state, env } = run;
    O.dive(state, spiral(state, process.env.STAGE ?? 'burning', 0.52), values, env);
    run.step(20);
    for (let k = 0; k < Number(process.env.IN ?? 17); k += 1) {
      run.act('zoom-in');
      run.step(6);
    }
    for (let k = 0; k < 260; k += 1) {
      run.step();
      if (k > 215) run.draw();
    }
    const presses = [2.5, 9.5];
    let done = 0;
    return {
      w,
      h,
      seconds: 14,
      frame: (t) => {
        if (done < presses.length && t >= presses[done]) {
          run.act('survey');
          done += 1;
        }
        run.step(60 / FPS);
        put(frame, w, bar(run.draw()), CW, CH, 0, 0, 2);
        const line = t < 2.5 ? 'INSIDE A GALAXY' : t < 9.5 ? (t < 3.6 ? 'S PRESSED' : 'THE WHOLE UNIVERSE') : t < 10.6 ? 'S AGAIN' : 'THE SAME PLACE';
        words(frame, w, h, line, 24, 24, 6);
        return frame;
      },
    };
  },
  /** The widest moment: today's furthest zoom, then the two ways to treat what is left over. */
  edges: () => {
    const [w, h] = [CW * 2, CH * 2];
    const frame = new Uint32Array(w * h);
    const now = sky(0.6);
    const root = now.state.cosmos.root;
    const z = 1 / e.spreadAt(now.state.cosmos.rails.f);
    root.cam = { ...S.HOME_CAM, z };
    root.camTo = { ...root.cam };
    now.step(30);
    const today = bar(now.draw().slice());
    const run = sky(0.6, CW, CH, SOLID);
    run.act('survey');
    for (let k = 0; k < 100; k += 1) {
      run.step();
      if (k < 2) run.draw();
    }
    const above = bar(run.draw().slice());
    run.env.solids = [];
    for (let k = 0; k < 3; k += 1) run.step();
    const [round, bare] = ['round', 'bare'].map((is) => {
      V.STRIPS_SHOW.is = is;
      return run.draw().slice();
    });
    V.STRIPS_SHOW.is = 'round';
    const shows = [
      [today, 'TODAY  THE ENDS ARE OFF THE SCREEN'],
      [above, 'SURVEY  ALL OF IT  ABOVE THE BAR'],
      [round, 'BAR HIDDEN  A  IT GOES ON ROUND'],
      [bare, 'BAR HIDDEN  B  DARK STRIPS'],
    ];
    return {
      w,
      h,
      seconds: 16,
      frame: (t) => {
        const [pixels, line] = shows[Math.min(3, Math.floor(t / 4))];
        put(frame, w, pixels, CW, CH, 0, 0, 2);
        words(frame, w, h, line, 24, 60, 6);
        return frame;
      },
    };
  },
  opening: () => beside(openingToday(), openingInside(), 'TODAY', 'FROM INSIDE', openingAt, 16),
  soup: () => four([['TODAY', openingSky()], ['A  THE SOUP FROM 3 32', soup('moved')], ['B  THE SOUP FROM 4 30', soup('now')], ['A  CLOSE UP BESIDE A STAR', closeUp()]], soupAt, 19),
};

/** Two pictures of the same moments, side by side at two dots a cell, a bar of words over them. */
function beside(left, right, a, b, at, seconds) {
  const BAR = 74;
  const [w, h] = [CW * 4, CH * 2 + BAR];
  const frame = new Uint32Array(w * h);
  return {
    w,
    h,
    seconds,
    frame: (t) => {
      const f = at(t);
      frame.fill(pixel(0, 0, 0));
      put(frame, w, left(f, t), CW, CH, 0, BAR, 2);
      put(frame, w, right(f, t), CW, CH, CW * 2, BAR, 2);
      for (let y = 0; y < h; y += 1) for (let x = -2; x < 2; x += 1) frame[y * w + CW * 2 + x] = pixel(0, 0, 0);
      words(frame, w, h, a, 24, 10, 6);
      words(frame, w, h, b, CW * 2 + 24, 10, 6);
      const clockWords = `${String(Math.floor(f * 60)).padStart(2, '0')} ${String(Math.floor((f * 3600) % 60)).padStart(2, '0')}`;
      words(frame, w, h, clockWords, w - wide(clockWords, 6) - 24, 10, 6, dye('daffodil'));
      return frame;
    },
  };
}

/* ---------------------------------------------------------------- the opening, today's and from inside */
const FLIGHT = 5;
/** The clip's moments: the flight (0:00 to 0:14 of an hour's cycle) in five seconds, then to 5:06 in the rest. */
const openingAt = (t) => (t < FLIGHT ? (t / FLIGHT) * D.OPENING.flight : D.OPENING.flight + ((t - FLIGHT) / (16 - FLIGHT)) * (0.085 - D.OPENING.flight));

/** A sky put at any moment of the opening and drawn, its rings beating as they do at the real pace. */
function openingSky(camera) {
  const run = sky(0.0001);
  D.pourOf(run.state.cosmos.cycle, 60_000);
  return (f, t) => {
    clock.now = e.moment(N, f);
    // (The rings keep their own time: the clip is quicker than the hour.)
    D.OPENING.rings = 2750 * (clock.now / (1e9 + t * 1000));
    const { cosmos } = run.state;
    const cam = camera?.(f, t);
    if (cam !== undefined) Object.assign(cosmos.root, { cam: { ...cam }, camTo: { ...cam }, roamed: true });
    run.step(1, 0);
    if (cam !== undefined) cosmos.root.cam = { ...cam };
    return run.draw();
  };
}
const openingToday = () => openingSky();

/** Where you stand as it opens: off to one side of where it began, so that it is swept away too. */
const YOU = { x: 1.2, y: 0.2 };
/** How far in the view is once the stretch is over; it pulls back from there to the whole web. */
const INSIDE = 5;
const BREATH = 1.1;

function openingInside() {
  const cycle = sky(0.0001).state.cosmos.cycle;
  const { places, inks } = D.placesOf(cycle);
  const COLOURS = [['royal-blue', 'light-blue'], ['brilliant-pink', 'candy'], ['emerald', 'mint'], ['tangerine', 'daffodil'], ['rose', 'salmon'], ['orchid', 'carnation'], ['mint', 'moon-ink'], ['lime', 'flavine'], ['light-red', 'coral'], ['light-blue', 'moon-ink'], ['coral', 'candy']];
  // The camera after the stretch: held for a breath, then back, slower and slower, to the whole of it as the web shows.
  const engineSky = openingSky((f) => {
    const u = ease(((f - D.OPENING.flight) / (0.07 - D.OPENING.flight)) ** 0.8);
    const z = INSIDE ** (1 - u);
    const way = (1 / z - 1 / INSIDE) / (1 - 1 / INSIDE);
    return { x: YOU.x + (W / 2 - YOU.x) * way, y: YOU.y + (H / 2 - YOU.y) * way, z };
  });
  // What rushes past: the first light and matter everywhere, near and far.
  const luck = random(11);
  const grains = Array.from({ length: 5200 }, () => {
    // (All round you at every size: there is no outside to see it from.)
    const [ang, r] = [luck() * Math.PI * 2, Math.exp(-4.6 + 10 * luck())];
    const k = Math.floor((ang / (Math.PI * 2)) * places.length + luck() * 4) % places.length;
    return { x: Math.cos(ang) * r, y: Math.sin(ang) * r, ink: inks[k], near: 0.6 + 1.7 * luck() ** 3, pale: luck() < 0.35 };
  });
  const out = new Uint32Array(CW * CH);
  const base = CH / H;
  const near = (d, span) => d - span * Math.round(d / span);
  /** How far it has stretched `t` seconds in: near nothing, then faster and faster, easing as the heat comes. */
  const stretch = (t) => {
    const u = clamp((t - BREATH) / (FLIGHT - BREATH));
    return INSIDE * Math.exp(-6.2 * (1 - u) ** 1.35);
  };
  const dot = (x, y, r, ink) => {
    for (let cy = Math.floor(y - r); cy <= y + r; cy += 1)
      for (let cx = Math.floor(x - r); cx <= x + r; cx += 1)
        if (cx >= 0 && cy >= 0 && cx < CW && cy < CH && (cx + 0.5 - x) ** 2 + (cy + 0.5 - y) ** 2 <= Math.max(0.5, r * r)) out[cy * CW + cx] = ink;
  };
  return (f, t) => {
    const dark = mix(pixel(0, 0, 0), dye('nigrosine'), 0.45);
    if (t < FLIGHT) {
      const u = clamp((t - BREATH) / (FLIGHT - BREATH));
      const floor = t < BREATH ? dark : mix(dark, mix(dye('nigrosine'), dye('royal-blue'), 0.35), ease(u * 1.4));
      out.fill(floor);
      const [s, was] = [stretch(t) * base, stretch(Math.max(BREATH, t - 0.13)) * base];
      // (A breath: one grain of light, a little off to the side, and nothing else.)
      if (t < BREATH) {
        const [ox, oy] = [CW / 2 + (W / 2 - YOU.x) * s, CH / 2 + (H / 2 - YOU.y) * s];
        if (t > 0.35) dot(ox, oy, 0.6, mix(floor, dye('white'), ease((t - 0.35) / 0.7)));
        return out;
      }
      for (const g of grains) {
        const [dx, dy] = [g.x * g.near, g.y * g.near];
        const [x1, y1] = [CW / 2 + dx * s, CH / 2 + dy * s];
        const [x0, y0] = [CW / 2 + dx * was, CH / 2 + dy * was];
        if (Math.abs(x1 - CW / 2) > CW * 1.5 || Math.abs(y1 - CH / 2) > CH * 2) continue;
        const long = Math.min(60, Math.hypot(x1 - x0, y1 - y0));
        const [a, b] = COLOURS[g.ink];
        const ink = mix(floor, g.pale ? dye(b) : dye(a), (0.5 + 0.5 * Math.min(1, g.near / 1.6)) * ease(u * 2.2) * (1 - ease((u - 0.72) / 0.28)));
        const steps = Math.max(1, Math.ceil(long));
        for (let k = 0; k <= steps; k += 1) {
          const [x, y] = [Math.floor(x1 + ((x0 - x1) * k) / steps), Math.floor(y1 + ((y0 - y1) * k) / steps)];
          if (x >= 0 && y >= 0 && x < CW && y < CH) out[y * CW + x] = mix(ink, floor, (0.75 * k) / steps);
        }
      }
      // The old holes' own lights, as big as the engine draws them where the flight ends.
      for (let k = 0; k < places.length; k += 1) {
        const [dx, dy] = [near(places[k].x - YOU.x, W), near(places[k].y - YOU.y, H)];
        const [x, y] = [CW / 2 + dx * s, CH / 2 + dy * s];
        const [a, b] = COLOURS[inks[k]];
        const size = 1 + (24 * s) / (INSIDE * base);
        for (let r = size; r > 0; r -= Math.max(1, size / 7)) dot(x, y, r, mix(mix(floor, dye(a), 1 - r / (size * 1.15)), dye(b), clamp(1 - (2.6 * r) / size)));
      }
      // The engine's own picture comes up under the last of it.
      const come = ease((u - 0.72) / 0.28);
      if (come > 0) {
        const there = engineSky(D.OPENING.flight * 1.001, t);
        for (let i = 0; i < out.length; i += 1) if (luckAt(i) < come) out[i] = there[i];
      }
      return out;
    }
    return engineSky(f, t);
  };
}

/* ---------------------------------------------------------------- the soup */
/** The clip's moments: 2:42 to 5:06 of an hour's cycle in thirteen seconds, then on to 9:36, quicker. */
const soupAt = (t) => (t < 13 ? 0.045 + (t / 13) * 0.04 : 0.085 + ((t - 13) / 6) * 0.075);
/** The soup on two clocks: where 1,000 years is (today 4:30; moved to 3:32), where its glow begins to come up, and where today's colours have gone. It clears at 4:48 on both. */
const CLOCKS = { now: { from: 0.066, whole: 0.075, full: 0.058, gone: 0.077 }, moved: { from: 0.05, whole: 0.059, full: 0.044, gone: 0.06 } };
const CLEARS = 0.08;
const CLEARED = 0.083;
/** The universe's clock with 1,000 years there, for whatever is drawn in `draw`. */
function onClock(which, draw) {
  const { AGES } = e.lib('cyclical/cosmology.ts');
  const at = AGES.findIndex(([, years]) => years === 1000);
  const was = AGES[at];
  AGES[at] = [CLOCKS[which].whole, 1000];
  try {
    return draw();
  } finally {
    AGES[at] = was;
  }
}

/* The glow seethes: slow swells of hotter and cooler, big ones and small ones in them, always turning over. */
const LATTICE = Float32Array.from({ length: 64 * 64 * 64 }, (_, i) => luckAt(i + 977));
function noise(x, y, z) {
  const [ix, iy, iz] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  const [fx, fy, fz] = [x - ix, y - iy, z - iz].map((v) => v * v * (3 - 2 * v));
  const at = (a, b, c) => LATTICE[((((iz + c) & 63) * 64 + ((iy + b) & 63)) * 64) + ((ix + a) & 63)];
  const flat = (c) => {
    const [p, q] = [at(0, 0, c) + (at(1, 0, c) - at(0, 0, c)) * fx, at(0, 1, c) + (at(1, 1, c) - at(0, 1, c)) * fx];
    return p + (q - p) * fy;
  };
  const [u, v] = [flat(0), flat(1)];
  return u + (v - u) * fz;
}
const swell = { t: -1, size: 0, at: new Float32Array(((CW >> 1) + 1) * ((CH >> 1) + 1)) };
/** How much hotter or cooler than the rest each cell is now, -1 to 1 (worked out for two by two). */
function swells(t, size) {
  if (swell.t === t && swell.size === size) return swell.at;
  const wide = (CW >> 1) + 1;
  for (let y = 0; y <= CH >> 1; y += 1)
    for (let x = 0; x < wide; x += 1) {
      // (Each turned its own way and pushed about by a slower one, so that no square of the grid under it shows.)
      const [px, py] = [x / size, y / size];
      const [qx, qy] = [px + 26 * (noise(px / 31 + 5, py / 31, t * 0.22) - 0.5), py + 26 * (noise(px / 31, py / 31 + 17, t * 0.22 + 40) - 0.5)];
      const big = noise((qx * 0.8 + qy * 0.6) / 24, (qy * 0.8 - qx * 0.6) / 24, t * 0.3);
      const mid = noise((qx * 0.35 - qy * 0.94) / 11 + 7, (qy * 0.35 + qx * 0.94) / 11, t * 0.5 + 9);
      const small = noise((qx * 0.95 + qy * 0.31) / 5, (qy * 0.95 - qx * 0.31) / 5 + 31, t * 0.8 + 20);
      swell.at[y * wide + x] = Math.max(-1, Math.min(1, (0.5 * big + 0.32 * mid + 0.18 * small - 0.5) * 3.6));
    }
  Object.assign(swell, { t, size });
  return swell.at;
}
/** The same, close up: fixed to the sky, so that it turns with it. `camera`: the way it looks, from the galaxy's own. */
const skySwell = new Float32Array(((CW >> 1) + 1) * ((CH >> 1) + 1));
function skySwells(t, size, camera) {
  const wide = (CW >> 1) + 1;
  const { fx, fy, fz, rx, ry, rz, ux, uy, uz, focal } = camera;
  for (let y = 0; y <= CH >> 1; y += 1)
    for (let x = 0; x < wide; x += 1) {
      const [a, b] = [(x * 2 + 1 - CW / 2) / focal, (CH / 2 - y * 2 - 1) / focal];
      // (A place on a ball round you, as many cells across as the picture's own: what is noise there stays there.)
      const r = focal / size / Math.sqrt(1 + a * a + b * b);
      const [px, py, pz] = [(fx + a * rx + b * ux) * r, (fy + a * ry + b * uy) * r, (fz + a * rz + b * uz) * r];
      const push = 26 * (noise(px / 31 + 5, py / 31 + t * 0.2, pz / 31) - 0.5);
      const [qx, qy, qz] = [px + push, py - push, pz + push * 0.6];
      const big = noise(qx / 24, qy / 24, qz / 24 + t * 0.28);
      const mid = noise((qx * 0.8 + qy * 0.6) / 11 + t * 0.32, (qy * 0.8 - qx * 0.6) / 11, qz / 11 + 9);
      const small = noise((qx * 0.6 - qz * 0.8) / 5, qy / 5 + t * 0.5, (qz * 0.6 + qx * 0.8) / 5 + 20);
      skySwell[y * wide + x] = Math.max(-1, Math.min(1, (0.5 * big + 0.32 * mid + 0.18 * small - 0.5) * 3.6));
    }
  return skySwell;
}
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((n) => (n + 0.5) / 16);
/** One cell of it: `ink` at `glow`, hotter or cooler by `v`, `shade` of its light held back by what is gathering in front. */
function hot(ink, glow, v, shade, x, y) {
  const own = v >= 0 ? mix(ink, HOT, 0.3 * v) : mix(ink, COOL, -0.42 * v);
  const level = (glow * (1 + 0.1 * v) * (1 - shade)) / 0.04;
  return mix(GROUND, own, Math.min(1, Math.floor(level + BAYER[((y & 3) << 2) | (x & 3)]) * 0.04));
}
const HOT = mix(dye('vellum'), dye('daffodil'), 0.3);
const COOL = mix(mix(dye('tangerine'), dye('daffodil'), 0.1), dye('deep-red'), 0.35);
/** How much of its swell the glow has: calmer as it clears, none within about five seconds of the hour after. */
const lively = (f) => (0.35 + 0.65 * (1 - ease((f - 0.06) / 0.02))) * (1 - ease((f - CLEARS) / 0.0015));

const brightOf = (p) => Math.max(p & 255, (p >>> 8) & 255, (p >>> 16) & 255);
const brighter = (a, b) => (0xff000000 | Math.max(a & 0xff0000, b & 0xff0000) | Math.max(a & 0xff00, b & 0xff00) | Math.max(a & 0xff, b & 0xff)) >>> 0;

function soup(which) {
  const G = e.lib('starfieldplus/nightsky.ts');
  const { from, whole, full, gone } = CLOCKS[which];
  const had = { ...D.OPENING };
  const inside = openingSky();
  const pour = D.pourOf(sky(0.0001).state.cosmos.cycle, 60_000);
  const out = new Uint32Array(CW * CH);
  const base = CH / H;
  // The threads under the glow, where the web will be: spread wide, and drawn together by steps.
  const [pw, ph] = [768, 384];
  let field = Float32Array.from(pour.level);
  const softer = (a, r) => {
    for (const [step, count, run] of [[1, pw, ph], [pw, ph, pw]]) {
      const next = new Float32Array(a.length);
      for (let k = 0; k < run; k += 1) {
        const at = (i) => (step === 1 ? k * pw + ((i + count) % count) : ((i + count) % count) * pw + k);
        let sum = 0;
        for (let i = -r; i <= r; i += 1) sum += a[at(i)];
        for (let i = 0; i < count; i += 1) {
          next[at(i)] = sum / (2 * r + 1);
          sum += a[at(i + r + 1)] - a[at(i - r)];
        }
      }
      a = next;
    }
    return a;
  };
  const onScreen = (a) => {
    const seen = new Float32Array(CW * CH);
    for (let y = 0; y < CH; y += 1)
      for (let x = 0; x < CW; x += 1) seen[y * CW + x] = a[Math.floor(((y + 0.5) / CH) * ph) * pw + Math.floor((((W / 2 + (x + 0.5 - CW / 2) / base) / W) % 1) * pw)];
    return seen;
  };
  const steps = [];
  for (const r of [2, 5, 11, 22]) {
    field = softer(Float32Array.from(pour.level), r);
    steps.unshift(onScreen(softer(field, r)));
  }
  const under = steps[steps.length - 1];
  return (f, t) => {
    Object.assign(D.OPENING, { full, gone });
    const there = inside(f, t);
    Object.assign(D.OPENING, { full: had.full, gone: had.gone });
    const come = ease((f - from) / (whole - from));
    if (come <= 0) return there;
    const hour = onClock(which, () => G.skyHour(f));
    const ink = G.glowInk(hour, palette);
    const live = swells(t, 1);
    const wide = (CW >> 1) + 1;
    const calm = lively(f);
    if (f > CLEARS) {
      // Clear: what was gathering under it is there at once, and gives way to the web as it is drawn today; the glow goes on behind it all, redder and fainter.
      const stays = 1 - ease((f - CLEARED) / 0.03);
      for (let y = 0; y < CH; y += 1)
        for (let x = 0; x < CW; x += 1) {
          const i = y * CW + x;
          const lit = clamp((under[i] - 0.28) * 1.6) * stays;
          const was = 0.8 * lit > luckAt(i + 7) + 0.03 ? mix(GROUND, dye('light-blue'), 0.3 + 0.45 * lit) : there[i];
          const light = hour.glow > 0.004 ? hot(ink, hour.glow, live[(y >> 1) * wide + (x >> 1)] * calm, 0, x, y) : GROUND;
          there[i] = brightOf(was) > 40 ? brighter(was, light) : light;
        }
    }
    const clear = ease((f - CLEARS) / (CLEARED - CLEARS));
    if (clear >= 1) return there;
    // Drawn together: from wide and faint to thin and dark, all through it.
    const u = clamp((f - from) / (CLEARS - from));
    const at = u * (steps.length - 1);
    const [k, part] = [Math.min(steps.length - 2, Math.floor(at)), at - Math.min(steps.length - 2, Math.floor(at))];
    const dark = 0.34 + 0.4 * u;
    for (let y = 0; y < CH; y += 1)
      for (let x = 0; x < CW; x += 1) {
        const i = y * CW + x;
        const own = luckAt(i);
        const thread = steps[k][i] + (steps[k + 1][i] - steps[k][i]) * part;
        const glow = hot(ink, hour.glow, live[(y >> 1) * wide + (x >> 1)] * calm, Math.min(0.56, dark * thread), x, y);
        const up = come * 1.02 > 0.7 * (1 - Math.min(1, under[i] * 1.6)) + 0.3 * own;
        out[i] = up && clamp(1.35 - clear * 2.35 - (under[i] - 0.4) * clear) > own ? glow : there[i];
      }
    return out;
  };
}

/** NIGHT SKY's: the sky from beside one star of a galaxy not lit yet, on the moved clock. */
function closeUp() {
  const SP = e.lib('starfieldplus/sim.ts');
  const run = sky(soupAt(0));
  const { state, env } = run;
  O.dive(state, spiral(state, 'unlit', 0.16), values, env);
  run.step(12, 0);
  const g = state.galaxy;
  let [k, best] = [0, Infinity];
  g.systems.forEach((one, n) => {
    const off = Math.abs(Math.hypot(one.x, one.z) / g.portrait.radius - 0.5) + Math.abs(one.y) / 2000;
    if (off < best) [k, best] = [n, off];
  });
  SP.goTo(g, k, O.galaxyValues(state, values), -1);
  run.step(700, 0);
  const heart = g.holes.find((one) => one.giant) ?? { x: 0, y: 0, z: 0 };
  const s = g.systems[k];
  const [dx, dy, dz] = [heart.x - s.x, heart.y - s.y, heart.z - s.z];
  Object.assign(g.visit, { yaw: Math.atan2(dx, dz) + 0.35, pitch: Math.atan2(dy, Math.hypot(dx, dz)) + 0.12, zoom: 0.05, shown: 0.05 });
  delete g.visit.aside;
  run.step(3, 0);
  let now = { f: 0, t: 0 };
  const held = new Uint32Array(CW * CH);
  globalThis.SEETHE = (pixels, w, h, ground, ink, glow, through) => {
    const live = skySwells(now.t, 1.7, g.camera);
    // (NIGHT SKY's rule: one dark cell alone is a faint star's, and the glow shines through it; a hole's own black stays.)
    const dark = (x, y) => {
      const c = x < 0 || y < 0 || x >= w || y >= h ? 0 : held[y * w + x];
      return c !== 0 && brighter(c, ground) === ground ? 1 : 0;
    };
    held.set(pixels);
    const wide = (CW >> 1) + 1;
    const calm = lively(now.f);
    for (let y = 0; y < h; y += 1)
      for (let x = 0; x < w; x += 1) {
        const i = y * w + x;
        const was = pixels[i];
        if (was !== 0 && (!through || (dark(x, y) === 1 && dark(x - 1, y) + dark(x + 1, y) + dark(x, y - 1) + dark(x, y + 1) >= 2))) continue;
        const light = hot(ink, glow, live[(y >> 1) * wide + (x >> 1)] * calm, 0, x, y);
        pixels[i] = was === 0 ? light : brighter(was, light);
      }
  };
  return (f, t) => {
    now = { f, t };
    return onClock('moved', () => {
      clock.now = e.moment(N, f);
      run.step(2, 0);
      return run.draw();
    });
  };
}

/** Four pictures of the same moments. */
function four(parts, at, seconds) {
  const BAR = 74;
  const [pw, ph] = [CW * 2, CH * 2 + BAR];
  const [w, h] = [pw * 2, ph * 2];
  const frame = new Uint32Array(w * h);
  return {
    w,
    h,
    seconds,
    frame: (t) => {
      const f = at(t);
      frame.fill(pixel(0, 0, 0));
      parts.forEach(([title, draw], n) => {
        const [x, y] = [(n % 2) * pw, Math.floor(n / 2) * ph];
        put(frame, w, draw(f, t), CW, CH, x, y + BAR, 2);
        words(frame, w, h, title, x + 24, y + 10, 5);
      });
      for (let y = 0; y < h; y += 1) for (let x = -2; x < 2; x += 1) frame[y * w + pw + x] = pixel(0, 0, 0);
      const said = `${String(Math.floor(f * 60)).padStart(2, '0')} ${String(Math.floor((f * 3600) % 60)).padStart(2, '0')}`;
      words(frame, w, h, said, w - wide(said, 6) - 24, 10, 6, dye('daffodil'));
      return frame;
    },
  };
}

/* ---------------------------------------------------------------- out */
const film = SCENES[scene]();
const total = Math.round(film.seconds * FPS);
if (opt('strip') !== null) {
  const at = (opt('at') ?? '0.02,0.2,0.4,0.6,0.8,0.98').split(',').map(Number);
  // (Half its size, two across.)
  const [sw, sh] = [film.w >> 1, film.h >> 1];
  const cols = film.w > 1600 ? 1 : 2;
  const rows = Math.ceil(at.length / cols);
  const sheet = new Uint32Array(sw * cols * sh * rows);
  const want = at.map((u) => Math.min(total - 1, Math.round(u * total)));
  // SURVEY's is a run, each frame made after the one before; the others are drawn at any moment.
  const run = scene === 'survey' ? Array.from({ length: Math.max(...want) + 1 }, (_, k) => k) : want;
  for (const k of run) {
    const frame = film.frame(k / FPS);
    want.forEach((each, n) => {
      if (each !== k) return;
      const [ox, oy] = [(n % cols) * sw, Math.floor(n / cols) * sh];
      for (let y = 0; y < sh; y += 1) for (let x = 0; x < sw; x += 1) sheet[(oy + y) * sw * cols + ox + x] = frame[y * 2 * film.w + x * 2];
    });
  }
  png(opt('strip'), sheet, sw * cols, sh * rows);
}
if (opt('mp4') !== null) {
  const file = opt('mp4');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  // (One picture's dots are doubled for the big ones, so a cell stays a clean square on his screen.)
  const by = film.w <= 1200 ? 2 : 1;
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${film.w}x${film.h}`, '-r', String(FPS), '-i', '-', '-vf', `scale=iw*${by}:ih*${by}:flags=neighbor,format=yuv420p`, '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-movflags', '+faststart', file], { stdio: ['pipe', 'inherit', 'inherit'] });
  (async () => {
    for (let k = 0; k < total; k += 1) {
      const frame = film.frame(k / FPS);
      const ready = ff.stdin.write(Buffer.from(new Uint8Array(frame.buffer.slice(0))));
      if (!ready) await new Promise((go) => ff.stdin.once('drain', go));
    }
    ff.stdin.end();
    ff.on('close', (code) => {
      console.log(`${file}: ${total} frames, ${(fs.statSync(file).size / 1e6).toFixed(1)} MB`);
      process.exitCode = code;
    });
  })();
}
