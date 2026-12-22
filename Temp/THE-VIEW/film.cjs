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
const e = engine();
const { S, O, V, C, E, D, clock, palette } = e;
const { mix, pixel } = E;
const { H, W } = e.lib('cyclical/rails.ts');
const { wordCells, wordWidth } = e.lib('cyclical/map-words.ts');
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
    O.dive(state, S.homeDotOf(state.cosmos.cycle), values, env);
    run.step(20);
    for (let k = 0; k < 15; k += 1) {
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
  soup: () => beside(soupToday(), soup(), 'TODAY', 'THE SOUP', soupAt, 18),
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
/** The clip's moments: 2:42 to 5:06 of an hour's cycle in twelve seconds, then on to 9:36, quicker. */
const soupAt = (t) => (t < 12 ? 0.045 + (t / 12) * 0.04 : 0.085 + ((t - 12) / 6) * 0.075);
/** Where the white comes up, where it is all of it (1,000 years, were the clock given room for it: today that is 4:30), and where it clears (380,000 years, 4:48). */
const SOUP = { from: 0.05, whole: 0.059, clears: 0.08, gone: 0.083 };
const soupToday = () => openingSky();
function soup() {
  // The colours by age, and how much light, are NIGHT SKY's (its first glow, seen from close up): one sky, near and wide.
  const G = borrow('starfieldplus/nightsky-first-glow.ts', fs.readFileSync(path.join(__dirname, 'nightsky-first-glow.txt'), 'utf8'));
  // (Brighter than its own 0.8 and 0.5: over a whole screen those made its gold khaki and its orange brown. Asked of NIGHT SKY.)
  Object.assign(G.HOURS, { fog: 0.95, first: 0.74 });
  const { fOfYears } = e.lib('cyclical/cosmology.ts');
  const hourAt = (f) => {
    const u = clamp((f - SOUP.whole) / (SOUP.clears - SOUP.whole));
    return G.skyHour(f >= SOUP.clears ? f : fOfYears(1000 * 380 ** u));
  };
  // (The opening's own colours give way to it: gone by about its beginning, where today they last until 4:48.)
  const had = { ...D.OPENING };
  const inside = openingSky();
  const pour = D.pourOf(sky(0.0001).state.cosmos.cycle, 60_000);
  const out = new Uint32Array(CW * CH);
  const base = CH / H;
  // The threads under the glow, softened, where the web will be.
  const under = new Float32Array(CW * CH);
  const [pw, ph] = [768, 384];
  for (let y = 0; y < CH; y += 1)
    for (let x = 0; x < CW; x += 1) {
      const gx = Math.floor((((W / 2 + (x + 0.5 - CW / 2) / base) / W) % 1) * pw);
      const gy = Math.floor(((y + 0.5) / CH) * ph);
      let sum = 0;
      for (let dy = -2; dy <= 2; dy += 1) for (let dx = -2; dx <= 2; dx += 1) sum += pour.level[((gy + dy + ph) % ph) * pw + ((gx + dx + pw) % pw)];
      under[y * CW + x] = sum / 25;
    }
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  return (f, t) => {
    Object.assign(D.OPENING, { full: 0.044, gone: 0.06 });
    const there = inside(f, t);
    Object.assign(D.OPENING, { full: had.full, gone: had.gone });
    const come = ease((f - SOUP.from) / (SOUP.whole - SOUP.from));
    if (come <= 0) return there;
    const hour = hourAt(f);
    const ink = G.glowInk(hour, palette);
    if (f > SOUP.clears) {
      // Clear: what was gathering under it is there at once, and gives way to the web as it is drawn today; the glow goes on behind it all, redder and fainter.
      const stays = 1 - ease((f - SOUP.gone) / 0.03);
      for (let i = 0; i < there.length; i += 1) {
        const lit = clamp((under[i] - 0.3) * 1.5) * stays;
        if (0.75 * lit > luckAt(i + 7) + 0.03) there[i] = mix(GROUND, dye('light-blue'), 0.2 + 0.35 * lit);
        else if (there[i] === GROUND) there[i] = 0;
      }
      G.drawGlow(there, CW, CH, GROUND, ink, hour.glow, true);
      for (let i = 0; i < there.length; i += 1) if (there[i] === 0) there[i] = GROUND;
    }
    const clear = ease((f - SOUP.clears) / (SOUP.gone - SOUP.clears));
    if (clear >= 1) return there;
    const u = clamp((f - SOUP.from) / (SOUP.clears - SOUP.from));
    const threads = 0.03 + 0.34 * ease(u);
    for (let y = 0; y < CH; y += 1)
      for (let x = 0; x < CW; x += 1) {
        const i = y * CW + x;
        const own = luckAt(i);
        const dither = (BAYER[((y & 3) << 2) | (x & 3)] + 0.5) / 16;
        // Seething, softly: long slow swells, never a blotch.
        const swell = 0.016 * Math.sin(x * 0.05 + t * 1.7) * Math.sin(y * 0.06 - t * 1.3) + 0.01 * Math.sin((x + y) * 0.021 - t);
        const glow = mix(GROUND, ink, Math.floor((hour.glow + swell - threads * 0.42 * under[i]) / 0.03 + dither) * 0.03);
        // (The knots go white-hot first, and it runs out from them.)
        const up = come * 1.02 > 0.7 * (1 - Math.min(1, under[i] * 1.6)) + 0.3 * own;
        out[i] = up && clamp(1.35 - clear * 2.35 - (under[i] - 0.4) * clear) > own ? glow : there[i];
      }
    return out;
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
