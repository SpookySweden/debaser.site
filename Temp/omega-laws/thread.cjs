/*
 * THE LAWS AS A CHECK, the half that lives in the sky's own thread (`Temp/check-omega-laws.cjs` is the check). Nothing in the site's
 * code is changed: the script the BROWSER is given is patched on its way, as LOOK AT IT's own tool does (`Temp/look-at-it/omega.cjs`).
 *   more(source)   that patch: what each piece draws is caught as it draws it, and the sky's thread can be held and stepped by hand
 *   install()      run in the thread: `globalThis.__laws`, the hands (go in, fly, come down, roll out) and the eyes (one measure a law)
 * Held, the page's own loop neither steps nor draws the sky: only this does, a sixtieth of a second a step on a clock of its own and
 * with dice of its own. So a cell's numbers are the same on a quick machine and a slow one.
 */

/** Each piece whose own cells are caught: its name in the code, and which argument is the picture. */
const PIECES = [['drawSmall', 0, 'far'], ['drawFarGalaxies', 3, 'far'], ['drawMoments', 4, 'star'], ['drawJets', 0, 'star'], ['drawField', 0, 'star'], ['drawBody', 0, 'body'], ['drawGrand', 0, 'dark'], ['holeDisc', 0, 'dark'], ['drawHole', 1, 'dark']];

/** Which laws each catch is the eye of ('*': all of them: the hands). One that is missing blinds its own laws, which say so; the others go on. */
const FAR = ['near', 'many', 'before'];
const EYES = { drawSmall: FAR, drawFarGalaxies: FAR, drawMoments: ['before'], drawJets: ['before'], drawField: ['before'], drawBody: ['before'], drawGrand: ['dark'], holeDisc: ['dark'], drawHole: ['dark'], stepOmega: ['*'], renderOmega: ['*'], drawSystems: ['before', 'jump', 'dark'], renderCyclical: ['dark'], terrainDraw: ['steady', 'dark'], layDiscs: ['dark'] };
/** The catches put in place so far, in every script the page was given, and the lines that weren't where they were. */
const FOUND = new Set();
const MISSED = new Map();
/** What is blind: { what, laws } for each catch that found no place. */
const lost = () => [...Object.keys(EYES).filter((name) => !FOUND.has(name)).map((name) => ({ what: name, laws: EYES[name] })), ...[...MISSED].map(([what, laws]) => ({ what, laws }))];

function more(source) {
  let out = source;
  const named = (name) => out.match(new RegExp(`\\(0, ([\\w$]+\\["${name}"\\])\\)`))?.[1] ?? 'undefined';
  /** A thing of another file, as this file's code says it. */
  const whole = (name) => out.match(new RegExp(`[\\w$]+\\["${name}"\\]`))?.[0] ?? name;
  const has = (name) => {
    // (Two are called `drawSmall`: the web's own, drawn small, is told from the far galaxies by its first word.)
    if (!new RegExp(`(\\n|\\*\\/ )function ${name}\\(${name === 'drawSmall' ? '(?!state)' : ''}`).test(out)) return false;
    FOUND.add(name);
    return true;
  };
  const put = (laws, what, find, to) => {
    const next = out.replace(find, to);
    if (next === out) MISSED.set(what, laws);
    out = next;
  };
  // (EVEN WHEEL goes by the page's clock, told once a picture. Held, no page tells it: a sixtieth of a second a step then, as everything here.)
  if (/(?:\n|\*\/ )function wheelStep\(\) ?\{/.test(out)) put(['*'], 'wheelStep', /(?:\n|\*\/ )function wheelStep\(\) ?\{/, (m) => `${m} if (globalThis.__laws?.held === true) CLOCK.told = null;`);
  if (has('stepOmega')) {
    // (Drawn as the page draws it, by the engine's own `render`: that puts on the way of seeing his COLOURS name. `renderOmega` alone, as it was till
    // 2026-12-23, drew a TRUE sky with no way of seeing on: white suns, and all of a ground another colour as its galaxy passed half its life.)
    const fns = ['middleCell', 'zoomMost', 'dotAt', 'galaxySeed', 'specOfDot', 'goTo'].map((n) => `${n}: ${named(n)}`).join(', ');
    put(['*'], 'stepOmega', /(?:\n|\*\/ )function stepOmega\(state, values, env\) \{/, (m) => `${m}\n const __l = globalThis.__laws; if (__l !== undefined) { __l.fn ??= { step: stepOmega, render: (...a) => omegaEngine.render(...a), act: actOmega, valuesOf: galaxyValues, share: shareNow, place: dotPlace, depth: depthOf, scale: scaleOf, held: dotHeld, press: (...a) => omegaEngine.press(...a), ${fns} }; if (__l.held && !__l.mine) return; }`);
    if (has('renderOmega')) put(['*'], 'renderOmega', /(?:\n|\*\/ )function renderOmega\(state, values, pixels, palette, env\) \{/, (m) => `${m}\n const __l = globalThis.__laws; if (__l !== undefined) { __l.palette = palette; if (__l.held && !__l.mine) return; }`);
    // (What the sky is really handed, whatever the code hands it.)
    put(['moment'], 'the hour the sky is handed', /([\w$]+\["farSky"\]\.hour) = (?!undefined)[^;\n]+;/, (m, at) => `${m} if (globalThis.__laws !== undefined) globalThis.__laws.skyHour = ${at};`);
  }
  // A piece that draws: the picture before it and after it, so its cells are known (and nothing else's).
  for (const [name, at, kind] of PIECES) {
    // (The build leaves a function on the line its comment ends on.)
    const find = new RegExp(`(\\n|\\*\\/ )function ${name}\\(${name === 'drawSmall' ? '(?!state)' : ''}`);
    if (!has(name)) continue;
    put(EYES[name], name, find, (_, before) => `${before}function ${name}(...a) { const l = globalThis.__laws; if (l === undefined || l.watch !== true || !(a[${at}] instanceof Uint32Array)) return __laws_${name}(...a); const was = a[${at}].slice(); const said = __laws_${name}(...a); l.caught(${JSON.stringify(name)}, ${JSON.stringify(kind)}, was, a[${at}]);${kind === 'far' ? ` if (l.round === true) l.allRound(${JSON.stringify(name)}, __laws_${name}, a);` : ''} return said; }\nfunction __laws_${name}(`);
  }
  if (has('drawSystems')) {
    // Where every sun is on the screen, and every body the picture has (kind 0 a sun, 1 a planet, 2 a moon, 3 a hole, 4 the heart).
    put(['jump'], 'where every sun is (drawSystems)', /\n(\s*)const gd = depth \/ gearG;/, (m) => `${m} globalThis.__laws?.suns?.push(k, ${whole('where')}.sx, ${whole('where')}.sy, depth);`);
    put(['before', 'dark'], 'the bodies of the picture (drawSystems)', /\n(\s*)for \(const n of order\)\s?\{/, (m) => `${m} if (globalThis.__laws?.watch === true) globalThis.__laws.bodies.push([s.kind[n], s.sx[n], s.sy[n], s.rad[n], terrainNow !== null && s.kind[n] === 1 && s.system[n] === visiting ? 1 : 0]);`);
    // The far suns of a galaxy's sky, one by one: lit ones in a galaxy with none lit yet are before their time.
    put(['before'], 'the far suns (drawSystems)', /\n(\s*)pixels\[i\] = (?=[^\n]*Math\.min\(0\.95, 0\.14)/, (m) => `\n if (globalThis.__laws?.watch === true) globalThis.__laws.stars.push(i);${m}`);
    put(['before'], 'the faint far suns (drawSystems)', /\n(\s*)pixels\[Math\.floor\(sy\) \* w \+ Math\.floor\(sx\)\] = (?=[^\n]*\(0\.15 \+ 0\.4)/, (m) => `\n if (globalThis.__laws?.watch === true) globalThis.__laws.stars.push(Math.floor(sy) * w + Math.floor(sx));${m}`);
  }
  // The web's own holes when the universe is still or drawing in (`cyclical/sim.ts` drawSmall draws them itself).
  if (has('renderCyclical')) put(['dark'], "the web's own holes (renderCyclical)", /\n(\s*)const xa = Math\.max\(0, Math\.floor\(cx - reach\)\);/, (m) => `\n { const l = globalThis.__laws; if (l?.env !== undefined) { if (l.holesOf !== l.nth) [l.holesOf, l.holes] = [l.nth, []]; l.holes.push([cx, cy, r]); } }${m}`);
  // ONE BLACK HOLE's: each disc as it is laid, by what the code was told to lay and not by what it laid.
  if (has('layDiscs')) put(['dark'], "ONE BLACK HOLE's discs (layDiscs)", /(?:\n|\*\/ )function layDiscs\(pixels, w, h, discs, neck = 0\) \{/, (m) => `${m}\n { const l = globalThis.__laws; if (l?.env !== undefined) { if (l.holesOf !== l.nth) [l.holesOf, l.holes] = [l.nth, []]; for (const d of discs) l.holes.push([d.x, d.y, d.r * d.long]); } }`);
  if (has('terrainDraw')) {
    // The ground under each sample of the picture (TERRAIN READABLE's meter, `flicker.cjs` on claude/terrain-readable).
    put(['steady', 'dark'], 'the ground (terrainDraw)', /\n(\s*)let drawn = 0;\n\s*const perSN = 1 \/ SN;/, (m) => ` if (globalThis.__laws?.watch === true && !warming) globalThis.__laws.ground = { sHit, sQx, sQy, sQz, sH, sBiome, CE, M, w: width, at: { GW, SN, k: camK, lift: rayLift, cx, cy, r } };${m}`);
  }
  return out;
}

/* ------------------------------------------------------------------ in the sky's thread */

function install({ epoch, length }) {
  const K = globalThis.__look;
  const L = globalThis.__laws;
  const STEP = 1000 / 60;
  let seed = 20261222;
  const dice = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  Math.random = dice;
  // (OMEGA sheds detail by how long its work took: here every work is quick.)
  let ticked = performance.now();
  const realNow = performance.now.bind(performance);
  performance.now = () => (ticked += 0.002);
  L.real = realNow;
  L.held = true;
  L.suns = null;
  L.bodies = [];
  L.stars = [];
  L.holes = [];
  L.pieces = [];
  L.watch = false;
  const { fn } = L;
  const st = () => K.state;
  const env = { w: K.env.w, h: K.env.h, pointer: { x: K.env.w / 2, y: K.env.h / 2, down: false }, solids: [], random: dice, ground: K.ground };
  L.env = env;
  /** His own knobs; for a measure with the camera at rest, those that move by themselves off (they are meant to go on when time is stopped). */
  L.v = { ...K.values };
  const calm = () => ({ ...L.v, twinkle: 0, drift: 0, dust: 0, moments: 0, music: 0, crowd: 0, spin: -50 / 3 }); // (LOOK AROUND there: the slow turn of 0.05 a second round what is followed, undone.)
  const mine = (act) => {
    L.mine = true;
    try {
      return act();
    } finally {
      L.mine = false;
    }
  };
  const now = () => globalThis.__held;
  L.clock = (n, f) => (globalThis.__held = epoch + (n + f) * length);
  L.step = (n, values = L.v, tick = true) =>
    mine(() => {
      for (let k = 0; k < n; k += 1) {
        if (tick) globalThis.__held += STEP;
        fn.step(st(), values, env);
      }
    });
  L.act = (name) => mine(() => fn.act(st(), name, L.v, env));
  L.draw = (values = L.v) =>
    mine(() => {
      L.nth = (L.nth ?? 0) + 1;
      [L.bodies, L.stars, L.ground, L.sphere] = [[], [], null, []];
      if (L.keep !== true) L.pieces = [];
      const { pixels } = K;
      fn.render(st(), values, pixels, L.palette, env);
      for (let i = 0; i < pixels.length; i += 1) if (pixels[i] === 0) pixels[i] = env.ground;
      return pixels;
    });
  /** `n` pictures, a step each. */
  L.run = (n, values = L.v) => {
    for (let k = 0; k < n; k += 1) {
      L.step(1, values);
      L.draw(values);
    }
  };

  /* ---------------- what the pieces draw */

  /** The patches of cells a piece changed: how long the longest is, and how many are over four cells. */
  const patches = (was, px) => {
    const { w, h } = env;
    const seen = new Uint8Array(px.length);
    const out = [];
    for (let i = 0; i < px.length; i += 1) {
      if (seen[i] !== 0 || px[i] === was[i]) continue;
      const todo = [i];
      seen[i] = 1;
      let [x0, x1, y0, y1] = [w, 0, h, 0];
      while (todo.length > 0) {
        const at = todo.pop();
        const x = at % w;
        const y = (at - x) / w;
        [x0, x1, y0, y1] = [Math.min(x0, x), Math.max(x1, x), Math.min(y0, y), Math.max(y1, y)];
        for (const [nx, ny] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) {
          const k = ny * w + nx;
          if (nx >= 0 && nx < w && ny >= 0 && ny < h && seen[k] === 0 && px[k] !== was[k]) {
            seen[k] = 1;
            todo.push(k);
          }
        }
      }
      out.push(Math.max(x1 - x0 + 1, y1 - y0 + 1));
    }
    return out;
  };
  L.caught = (name, kind, was, px) => {
    if (px.length !== env.w * env.h) return;
    if (kind === 'far') L.pieces.push({ name, kind, longs: patches(was, px) });
    else {
      const cells = [];
      for (let i = 0; i < px.length; i += 1) if (px[i] !== was[i] && (kind !== 'dark' || (px[i] & 0xffffff) === 0)) cells.push(i);
      L.pieces.push({ name, kind, cells });
    }
  };

  /**
   * The far galaxies all round, not only where you look, each as long as it is DRAWN: the piece itself (whatever its lines say) draws again on an
   * empty picture that only listens, turned to sixty sides of the sky in turn, and each galaxy counts on the side it is nearest the middle of.
   * One ends where the piece asks what stands before the next (`look.before`), or where a cell is written well away from it.
   */
  const WAYS = 60;
  /** The dots of one galaxy's faint edge stand up to so many cells apart. */
  const GAP_IN = 4;
  const sides = Array.from({ length: WAYS }, (_, k) => {
    const y = 1 - (2 * k + 1) / WAYS;
    const turn = k * Math.PI * (3 - Math.sqrt(5));
    const r = Math.sqrt(1 - y * y);
    const f = [r * Math.cos(turn), y, r * Math.sin(turn)];
    // (Right and up, square to it: none of them looks straight up.)
    const right = [f[2] / r, 0, -f[0] / r];
    return { f, right, up: [f[1] * right[2] - f[2] * right[1], f[2] * right[0] - f[0] * right[2], f[0] * right[1] - f[1] * right[0]] };
  });
  const drawnRound = (draw, a) => {
    const [px, cam, look] = [a.findIndex((x) => x instanceof Uint32Array && x.length === env.w * env.h), a.findIndex((x) => typeof x?.focal === 'number' && typeof x.fx === 'number'), a.findIndex((x) => typeof x?.before === 'function')];
    const [w, h] = [a.indexOf(env.w), a.indexOf(env.h)];
    if ([px, cam, w, h].includes(-1)) throw new Error('its picture, its camera or its size is no longer handed to it');
    const { focal } = a[cam];
    // (As far as the sky is from the nearest side's middle at the most, 0.36, and a galaxy's length more.)
    const size = 2 * Math.ceil(focal * Math.tan(0.36) + 40);
    const longs = [];
    sides.forEach(({ f, right, up }, k) => {
      let one = null;
      const end = () => {
        if (one === null) return;
        const [x, y] = [((one.x0 + one.x1 + 1) / 2 - size / 2) / focal, (size / 2 - (one.y0 + one.y1 + 1) / 2) / focal];
        const way = [0, 1, 2].map((c) => f[c] + right[c] * x + up[c] * y);
        const near = (s) => s.f[0] * way[0] + s.f[1] * way[1] + s.f[2] * way[2];
        const own = near(sides[k]);
        if (sides.every((s) => near(s) <= own)) longs.push(Math.max(one.x1 - one.x0, one.y1 - one.y0) + 1);
        one = null;
      };
      const heard = (i) => {
        const [x, y] = [i % size, Math.floor(i / size)];
        if (one !== null && (x < one.x0 - GAP_IN || x > one.x1 + GAP_IN || y < one.y0 - GAP_IN || y > one.y1 + GAP_IN)) end();
        if (one === null) one = { x0: x, x1: x, y0: y, y1: y };
        else Object.assign(one, { x0: Math.min(one.x0, x), x1: Math.max(one.x1, x), y0: Math.min(one.y0, y), y1: Math.max(one.y1, y) });
      };
      const listens = new Proxy(new Uint32Array(0), {
        get: (_, key) => {
          if (key === 'length') return size * size;
          if (typeof key === 'string' && key >= '0' && key <= '9~') return 0;
          throw new Error(`it draws by ${String(key)}, which nobody hears`);
        },
        set: (_, key, value) => (Number.isInteger(+key) && value !== 0 && heard(+key), true),
        getPrototypeOf: () => Uint32Array.prototype,
      });
      const b = [...a];
      b[px] = listens;
      [b[w], b[h]] = [size, size];
      b[cam] = { ...a[cam], fx: f[0], fy: f[1], fz: f[2], rx: right[0], ry: right[1], rz: right[2], ux: up[0], uy: up[1], uz: up[2] };
      if (look >= 0) b[look] = { ...a[look], before: (...way) => (end(), a[look].before(...way)) };
      draw(...b);
      end();
    });
    return longs;
  };
  L.allRound = (name, draw, a) => {
    try {
      const longs = drawnRound(draw, a);
      if (longs.length === 0 && L.pieces.some((p) => p.name === name && p.longs?.length > 0)) throw new Error('it drew some on the screen, and none was heard');
      L.sphere.push(...longs);
      L.heard.add(name);
    } catch (error) {
      L.deaf = `${name}: ${error.message}`;
    }
  };

  /* ---------------- the hands */

  globalThis.__debaserDriveSeen ??= {};
  const away = () => (visit()?.terrain ? 1 + Math.exp(visit().terrain.c.lh) : null);
  const visit = () => st().galaxy?.visit ?? null;
  L.scale = () => ['COSMOS', 'GALAXY', 'SYSTEM', 'PLANET'][fn.scale(st())];
  L.away = away;
  const middle = () => Object.assign(env.pointer, { x: env.w / 2, y: env.h / 2, down: false });

  /** Every dot of the web and its stage at (n, f), the clock left there. */
  L.census = (n, f) => {
    L.clock(n, f);
    L.step(2);
    const { cosmos } = st();
    const { matter } = cosmos.cycle;
    const count = { unlit: 0, young: 0, burning: 0, fading: 0, spent: 0, swallowed: 0 };
    const stages = [];
    for (let i = 0; i < matter.n; i += 1) {
      const place = fn.place(cosmos, i, L.v);
      const stage = cosmos.rails.matterIn[i] === 1 ? 'swallowed' : place.stage;
      count[stage] += 1;
      stages.push(stage);
    }
    L.count = count;
    return { count, stages };
  };
  /** A galaxy to go into: of `stage` at the clock's moment, of `kind`, alive at share `alive` too and near the middle of the web. HOME never. */
  L.find = ({ n, f, stage, kind, alive, until = 0, nth = 0 }) => {
    let left = nth;
    const { stages } = L.census(n, f);
    const { cosmos } = st();
    const { matter, swallow, ignite } = cosmos.cycle;
    L.clock(n, alive);
    L.step(2);
    const list = [];
    for (let i = 0; i < matter.n; i += 1) {
      if (stages[i] !== stage || cosmos.rails.matterIn[i] === 1 || swallow[i] < (until || alive + 0.06)) continue;
      // (One that is gone: long enough ago that the way out, 4 seconds of dark, is over by then. THE DRAWING IN's dates had one gone half a second before.)
      if (stage === 'swallowed' && swallow[i] > f - 5000 / length) continue;
      // (Not one that lights while you are on your way in it.)
      if (stage === 'unlit' && ignite[i] < f + 0.06) continue;
      // (Nor one that is taken before you are out again, up to 0.063 of a cycle later: then the way out's dark puts you on the web, rightly, and it reads as a jump.)
      if (stage === 'unlit' && swallow[i] < f + 0.08) continue;
      const own = fn.galaxySeed(cosmos.u, cosmos.n, matter, i);
      if (own === 1998) continue;
      const p = fn.dotAt(cosmos, i, env);
      list.push({ i, off: Math.hypot(p.x - env.w / 2, p.y - env.h / 2), own, ignite: ignite[i], swallow: swallow[i] });
    }
    list.sort((a, b) => a.off - b.off);
    let first = null;
    for (const g of list.slice(0, 3000)) {
      g.kind = fn.specOfDot(cosmos.cycle, matter, g.i, g.own).kind;
      first ??= g;
      if (g.kind === kind && left-- <= 0) return g;
    }
    return first;
  };
  /** The web slid until galaxy `dot` is in the middle of the screen, as a drag slides it. */
  L.centre = (dot) => {
    const { cosmos } = st();
    for (let k = 0; k < 4; k += 1) {
      const [x, y] = [cosmos.rails.matterX[dot], cosmos.rails.matterY[dot]];
      Object.assign(cosmos.root.cam, { x, y });
      Object.assign(cosmos.root.camTo, { x, y });
      L.step(2);
    }
    const p = fn.dotAt(cosmos, dot, env);
    return Math.hypot(p.x - env.w / 2, p.y - env.h / 2);
  };
  /** Out on the web, whole, whatever was open. */
  L.home = () => {
    for (let n = 0; n < 4000 && st().rung !== 'cosmos'; n += 1) {
      if (n % 3 === 0) L.act('wheel-out');
      L.step(1);
    }
    for (let n = 0; n < 60 && st().cosmos.root.camTo.z > 1.01; n += 1) {
      L.act('wheel-out');
      L.step(2);
    }
    L.step(60);
    return st().rung;
  };

  /* ---------------- NO JUMP: every drawn thing followed from one picture to the next */

  const trail = (L.trail = []);
  /** Where each drawn thing stands: inside, every sun in front of you (on the screen or off it); on the web, one galaxy in seven. */
  const spots = () => {
    const s = st();
    const at = new Map();
    if (s.rung === 'galaxy') for (let n = 0; n < L.suns.length; n += 4) {
      if (L.suns[n + 3] > 0) at.set(L.suns[n], [L.suns[n + 1], L.suns[n + 2], L.suns[n + 3]]);
    }
    else
      for (let i = 0; i < s.cosmos.cycle.matter.n; i += 7) {
        if (s.cosmos.rails.matterIn[i] === 1) continue;
        const p = fn.dotAt(s.cosmos, i, env);
        at.set(i, [p.x, p.y]);
      }
    return at;
  };
  /** Where you stand in the galaxy's own numbers, which way you look, what is followed (null at a world), and every sun's place. */
  const standing = () => {
    const g = st().galaxy;
    const { camera: c, ruler, systems, sb, visit: v } = g;
    const place = (k) => [systems[k].x + sb.off[k * 3], systems[k].y + sb.off[k * 3 + 1], systems[k].z + sb.off[k * 3 + 2]];
    let cam = [c.x, c.y, c.z];
    if (ruler.of >= 0 && ruler.g !== 1) {
      const f = place(ruler.of).map((x, n) => x + [ruler.ox, ruler.oy, ruler.oz][n]);
      cam = cam.map((x, n) => f[n] + (x - f[n]) / ruler.g);
    }
    const to = v === null || v.planet >= 0 ? null : (v.spot ?? v.heart) !== undefined ? [(v.spot ?? v.heart).x, (v.spot ?? v.heart).y, (v.spot ?? v.heart).z] : place(v.system);
    return { cam, ahead: [c.fx, c.fy, c.fz], to, place };
  };
  let shown = null;
  /** One picture of a journey: a step, the picture, and where everything in it is. */
  const frame = () => {
    L.suns = [];
    L.step(1);
    L.draw();
    const px = K.pixels;
    let changed = 0;
    if (shown !== null) for (let i = 0; i < px.length; i += 1) if (far(px[i], shown[i])) changed += 1;
    shown = px.slice();
    const s = st();
    const inside = s.rung === 'galaxy';
    const at = spots();
    L.suns = null;
    const g = s.galaxy;
    // (Your galaxy's own middle: what the web's picture of it and its own have in common.)
    const mid = inside ? (visit() === null || Number.isNaN(g.aim.x) ? null : { ...fn.middleCell(g) }) : s.dot >= 0 && fn.held(s) ? { ...fn.dotAt(s.cosmos, s.dot, env) } : null;
    trail.push({ inside, stood: inside ? standing() : null, at, mid, depth: fn.depth(s, L.v), scale: L.scale(), system: visit()?.system ?? -1, planet: visit()?.planet ?? -1, ground: away() !== null, changed: (100 * changed) / px.length, black: px.every((one) => one === px[0]), f: s.cosmos.rails.f });
  };
  /**
   * The biggest jump of a journey, in cells: how much farther a thing went in one picture than it went itself in any of the seven
   * before or the seven after. So neither a fast roll nor a sun you pass close by is a jump; a cut is, and a lurch.
   */
  const NEAR = 7;
  const MOST = env.w;
  const jumps = (way) => {
    const none = { cells: 0, at: null };
    const worst = { in: { ...none }, hand: { ...none }, cut: { ...none } };
    const on = ([x, y]) => x >= 0 && y >= 0 && x < env.w && y < env.h;
    const went = (n, k) => {
      const [p, q] = [trail[n - 1]?.at.get(k), trail[n]?.at.get(k)];
      return p === undefined || q === undefined || trail[n - 1].inside !== trail[n].inside || trail[n - 1].ground !== trail[n].ground ? null : Math.min(MOST, Math.hypot(q[0] - p[0], q[1] - p[1]));
    };
    /**
     * How much farther off, as a share, picture n shows what you look at than the one before: what is followed, or the middle one of the suns on the
     * screen, whichever says more. (Not the galaxy's MIDDLE, as it was till 2026-12-23: past it, on the way to a star beyond, the middle falls behind
     * though nothing on the screen goes back. The five cells that were red by it: docs/lanes/loose-ends/REPORT.md.)
     */
    const receded = (n, back = 1) => {
      const [a, b] = [trail[n - 1], trail[n]];
      const off = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
      const says = [];
      const { to, place } = b.stood;
      if (to !== null) says.push((off(to, b.stood.cam) / Math.max(1e-9, off(to, a.stood.cam))) ** back - 1);
      const grew = [];
      for (const [k, q] of b.at) {
        if (!on(q) || !a.at.has(k)) continue;
        const p = place(k);
        const deep = ({ cam, ahead }) => (p[0] - cam[0]) * ahead[0] + (p[1] - cam[1]) * ahead[1] + (p[2] - cam[2]) * ahead[2];
        const [was, is] = [deep(a.stood), deep(b.stood)];
        if (was > 0 && is > 0) grew.push((is / was) ** back - 1);
      }
      if (grew.length >= 5) says.push(grew.sort((x, y) => x - y)[grew.length >> 1]);
      return Math.max(0, ...says);
    };
    /** The same of your galaxy as a whole: its middle, and how much it grew at half the screen's height from it. */
    const flow = (n) => {
      const [a, b] = [trail[n - 1], trail[n]];
      if (a === undefined || b === undefined) return 0;
      const slid = a.mid === null || b.mid === null || a.system !== b.system ? 0 : Math.hypot(b.mid.x - a.mid.x, b.mid.y - a.mid.y);
      return slid + Math.abs(b.depth / a.depth - 1) * (env.h / 2);
    };
    const told = (n, cells, what = '') => ({ cells: +cells.toFixed(1), at: `${what}${trail[n - 1].scale} to ${trail[n].scale}${trail[n].system !== trail[n - 1].system ? ', another star picked' : ''}, picture ${n} of ${trail.length} at ${trail[n].f.toFixed(4)}${trail[n - 1].black || trail[n].black ? ', in the dark' : ''}`, zoomed: +(trail[n].depth / trail[n - 1].depth).toFixed(3) });
    let thrown = 0;
    for (let n = 2; n < trail.length - 1; n += 1) {
      const [a, b] = [trail[n - 1], trail[n]];
      if (a.inside !== b.inside) {
        // (Its galaxy taken while you roll out of it: you are put out in full dark, `way-out.ts`, and nobody sees the one give way to the other.)
        if (a.black && b.black) continue;
        // (The web's galaxies and yours are two drawings of one place: what they have in common is followed.)
        let beside = 0;
        for (let m = n - NEAR; m <= n + NEAR; m += 1) if (m !== n) beside = Math.max(beside, flow(m));
        const by = flow(n) - beside;
        if (by > worst.hand.cells) worst.hand = told(n, by);
        continue;
      }
      // The view thrown back the way it came, while the wheel only goes one way.
      if (b.inside && way !== 0 && !a.ground && !b.ground) {
        const against = receded(n, way) * (env.h / 2);
        thrown = Math.max(thrown, against);
        if (against > worst.in.cells) worst.in = told(n, against, 'thrown back against the wheel, ');
      }
      // (Down on a world its ground is the picture, and no sun may be in it.)
      if (a.ground || b.ground) {
        // How much more of the picture changes at once than in the pictures beside it: a cut, as you come down to a world's ground or leave it.
        // (Beside the second most of them: one picture of something else changes twice, going and coming back.)
        const near = [];
        for (let m = Math.max(1, n - NEAR); m <= Math.min(trail.length - 1, n + NEAR); m += 1) if (m !== n) near.push(trail[m].changed);
        const beside = near.sort((x, y) => y - x)[1] ?? 0;
        if (b.changed - beside > worst.cut.cells) worst.cut = told(n, b.changed - beside, a.ground !== b.ground ? 'as the ground takes over or lets go, ' : '');
        continue;
      }
      const leapt = [];
      for (const [k, q] of b.at) {
        const p = a.at.get(k);
        if (p === undefined || (!on(p) && !on(q))) continue;
        // (A sun close by, that you go past, whisks away by right: its own distance changes by a seventh in the picture.)
        if (b.inside && a.scale === b.scale && Math.abs(q[2] / p[2] - 1) > 0.15 && Math.abs(b.depth / a.depth - 1) < 0.15) continue;
        const by = went(n, k);
        if (by === null || by <= worst.in.cells) continue;
        let beside = 0;
        let known = 0;
        for (let m = n - NEAR; m <= n + NEAR; m += 1) {
          const w = m === n ? null : went(m, k);
          if (w === null) continue;
          known += 1;
          beside = Math.max(beside, w);
        }
        if (known < NEAR || by - beside <= worst.in.cells) continue;
        // (The web goes round: one galaxy that leaves by the left and comes in by the right is no jump. A cut moves many.)
        if (b.inside) worst.in = told(n, by - beside);
        else leapt.push(by - beside);
      }
      if (leapt.length >= 8) {
        leapt.sort((x, y) => y - x);
        if (leapt[7] > worst.in.cells) worst.in = told(n, leapt[7]);
      }
    }
    // (Said too where something else is worse: `plants.cjs` asks this measure by itself.)
    if (thrown > 15 && worst.in.at !== null) worst.in.at += `, and thrown back ${thrown.toFixed(1)} cells at the most`;
    return worst;
  };
  /** `way`: the wheel's, 1 in and -1 out. */
  const journey = (way, act) => {
    trail.length = 0;
    shown = null;
    act();
    return { ...jumps(way), pictures: trail.length };
  };

  /** A roll every four pictures: 15 a second, a hand in a hurry. */
  const GAP = 4;
  /** In to galaxy `dot` with the wheel, the pointer on it. */
  L.into = (dot) => {
    const told = journey(1, () => {
      for (let n = 0; n < 2400 && st().rung !== 'galaxy'; n += 1) {
        if (st().rung === 'cosmos') {
          const p = fn.dotAt(st().cosmos, dot, env);
          Object.assign(env.pointer, { x: Math.max(1, Math.min(env.w - 2, p.x)), y: Math.max(1, Math.min(env.h - 2, p.y)) });
        }
        if (n % GAP === 0 && st().rung === 'cosmos') L.act('wheel-in');
        frame();
      }
      for (let n = 0; n < 12; n += 1) frame();
    });
    middle();
    return { ...told, rung: st().rung, dot: st().dot };
  };
  /** Rolled on in, the pointer in the middle, until a system fills the view. */
  L.rollIn = () => {
    const told = journey(1, () => {
      for (let n = 0; n < 1500 && L.scale() !== 'SYSTEM'; n += 1) {
        if (n % GAP === 0) L.act('wheel-in');
        frame();
      }
      for (let n = 0; n < 30; n += 1) frame();
    });
    return { ...told, scale: L.scale() };
  };
  /** From a world's orbit down to its ground by the wheel, every picture looked at. */
  L.rollDown = (to) => {
    middle();
    const told = journey(1, () => {
      for (let n = 0; n < 1500 && !((away() ?? 9) <= to); n += 1) {
        if (n % 6 === 0) L.act('wheel-in');
        frame();
      }
      for (let n = 0; n < 20; n += 1) frame();
    });
    return { ...told, away: away() };
  };
  /** From where you are, the wheel out and out, to the web. */
  L.rollOut = () => {
    const told = journey(-1, () => {
      for (let n = 0; n < 3000 && st().rung !== 'cosmos'; n += 1) {
        if (n % 6 === 0) L.act('wheel-out'); // (Ten a second: a quicker flick stops at the world by design.)
        frame();
      }
      for (let n = 0; n < 12; n += 1) frame();
    });
    return { ...told, rung: st().rung };
  };

  /** Worlds with ground: the first of the kinds asked for. */
  L.world = (kinds) => {
    const g = st().galaxy;
    L.step(1);
    let first = null;
    const whole = g.systems.map((s, k) => ({ k, s })).filter(({ k, s }) => g.sb.how[k] === 0 && s.planets.length >= 2).slice(0, 60);
    // (SUNS LIVE AND DIE: a world whose sun is not born yet, or is out, lies in the dark: no ground is drawn there. So one is asked for whose sun shines, where there is
    // any. The galaxy's book is read a little a step, and says nothing till it is.)
    const sun = (k) => globalThis.__lookSun?.(g, k) ?? null;
    for (let n = 0; n < 900 && globalThis.__lookSun !== undefined && whole.length > 0 && sun(whole[0].k) === null; n += 1) L.step(1);
    const lit = whole.filter(({ k }) => (sun(k)?.state ?? 'shining') === 'shining');
    const list = lit.length > 0 ? lit : whole;
    for (const kind of kinds)
      for (const { k, s } of list)
        for (let p = 0; p < s.planets.length; p += 1) {
          if (s.planets[p].radius > 0.36) continue;
          const is = globalThis.__lookWorld?.(g, k, p)?.kind ?? null;
          if (is === null) continue;
          first ??= { system: k, planet: p, kind: is };
          if (is === kind) return { system: k, planet: p, kind: is };
        }
    return first;
  };
  L.fly = (system, planet) => {
    mine(() => fn.goTo(st().galaxy, system, fn.valuesOf(st(), L.v), planet));
    let n = 0;
    for (; n < 2400 && (visit()?.arrive ?? 0) < 1; n += 1) L.step(1);
    // (Everything far draws off a fiftieth of its way a PICTURE at the most, `faraway.ts` AWAY.pace: a second of them, and a bit.)
    L.step(100);
    L.run(70);
    return { scale: L.scale(), steps: n };
  };
  /** The camera set `share` of the way (in rolls) from a system filling the view to the galaxy's far end. */
  L.stand = (share) => {
    const g = st().galaxy;
    const v = visit();
    const most = fn.zoomMost(g, v, fn.valuesOf(st(), L.v));
    v.zoom = v.shown = Math.exp(Math.log(8) + (Math.log(most * 0.999) - Math.log(8)) * share);
    L.step(90);
    return { zoom: visit()?.zoom, most, scale: L.scale() };
  };
  /** Down with the wheel until the ground is `to` radii off its middle. */
  L.down = (to) => {
    middle();
    for (let n = 0; n < 2000; n += 1) {
      const a = away();
      if (a !== null && a <= to) break;
      if (n % 8 === 0) L.act('wheel-in');
      L.step(1);
      if (n % 8 === 0) L.draw(); // (The ground's own pieces are asked for by the pictures.)
    }
    L.step(60);
    return away();
  };

  /* ---------------- the eyes */

  const parts = (c) => [c & 255, (c >>> 8) & 255, (c >>> 16) & 255];
  /** BEFORE ITS TIME: the far galaxies this picture drew, the suns, the bodies; and `round`, TOO NEAR and TOO MANY: every far galaxy all round. */
  L.look = (values = L.v, round = false) => {
    L.deaf = null;
    [L.watch, L.round, L.heard] = [true, round !== false, new Set()];
    L.draw(values);
    [L.watch, L.round] = [false, false];
    // (Still in the code but drawing no more: something else does, that nobody hears. At a star or nearer both are asked in every picture.)
    // (In the thick of a storm the sky far behind is not worked out, as none of it is seen: `inside.ts` farSkyShut. Nothing of it is there then, too near or too many.)
    if (round === 'near' && st().rung === 'galaxy' && st().galaxy?.storms?.inside?.far?.drawn !== false) for (const name of ['drawSmall', 'drawFarGalaxies']) if (!L.heard.has(name)) L.deaf ??= `${name} is in the code and nothing calls it`;
    const s = st();
    const longs = L.pieces.filter((p) => p.kind === 'far').flatMap((p) => p.longs);
    const stars = new Set(L.stars);
    for (const p of L.pieces) if (p.kind === 'star') for (const i of p.cells) stars.add(i);
    const on = L.bodies.filter(([, x, y, r]) => x >= -r && y >= -r && x < env.w + r && y < env.h + r);
    return { deaf: L.deaf, farMost: Math.max(0, ...L.sphere), sphere: L.sphere.filter((n) => n > 1).length, meeting: L.meeting(), farOver4: L.sphere.filter((n) => n > 4).length, far: longs.length, stars: stars.size, pieces: Object.fromEntries(L.pieces.map((p) => [p.name, p.longs?.length ?? p.cells.length])), suns: on.filter((b) => b[0] === 0).length, worlds: on.filter((b) => b[0] === 1 || b[0] === 2).length, holes: on.filter((b) => b[0] >= 3).length, body: L.pieces.filter((p) => p.kind === 'body').reduce((sum, p) => sum + p.cells.length, 0), inside: s.rung === 'galaxy' };
  };
  /** What a measure that broke off may have left on. */
  L.tidy = () => {
    [L.watch, L.round, L.keep, L.suns] = [false, false, false, null];
    L.act(`sandbox ${JSON.stringify({ on: false, clock: { own: false, anchorReal: now(), anchorSim: now(), speed: 1, paused: false, watch: null, glide: null, pace: 0, world: 0, length }, tool: 'look' })}`);
  };
  /** Whether another galaxy is meeting yours at this moment. */
  L.meeting = () => {
    const s = st();
    const f = fn.share(s.cosmos, L.v);
    let list = null;
    for (let k = 0; k < 40 && list === null; k += 1) list = globalThis.__lookMeetings?.(s.cosmos.cycle) ?? null;
    return (list ?? []).some((m) => (m.i === s.dot || m.j === s.dot) && f >= m.start && f <= m.start + m.len);
  };
  /** Stayed on, untouched, to (n, f): a picture every third of a second. Of those from share `from` on: how many the galaxy's own engine drew, and the most cells. */
  L.stay = (n, f, from) => {
    const to = epoch + (n + f) * length;
    const since = epoch + from * length;
    let [pictures, drew, cells] = [0, 0, 0];
    while (now() < to) {
      L.step(20);
      if (now() < since) continue;
      L.draw();
      pictures += 1;
      if (st().rung !== 'galaxy') continue;
      drew += 1;
      let lit = 0;
      for (const p of K.pixels) if (p !== env.ground) lit += 1;
      cells = Math.max(cells, lit);
    }
    const { root } = st().cosmos;
    return { pictures, drew, cells, zoom: +root.cam.z.toFixed(3), to: +root.camTo.z.toFixed(3), rung: st().rung, n: st().cosmos.n };
  };
  /** The most cells of lit suns in any picture of the next `s` seconds (a shooting star or a flare comes when it comes). */
  L.lit = (s) => {
    let most = 0;
    let what = {};
    // (MOMENTS at its most, a setting of his: so that one comes in every place, not in this one and not in that.)
    const v = { ...L.v, moments: 100 };
    for (let k = 0; k < s * 5; k += 1) {
      L.step(12, v);
      const is = L.look(v);
      if (is.stars + is.suns > most) [most, what] = [is.stars + is.suns, is.pieces];
    }
    return { most, what };
  };
  /** NEVER DARKER, on a page Luke's themes really have: cells under half the page's light in every colour that no hole, body or ground is in. */
  L.dark = (page) => {
    const ground = env.ground;
    env.ground = page;
    // (At POINT B the web is drawn once and kept: its holes are caught as the page changes under them.)
    [L.watch, L.keep, L.pieces] = [true, true, []];
    L.run(3);
    [L.watch, L.keep] = [false, false];
    env.ground = ground;
    const { w, h } = env;
    const off = new Uint8Array(w * h);
    const disc = (cx, cy, r) => {
      for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(h - 1, cy + r); y += 1) for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(w - 1, cx + r); x += 1) if ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= r * r) off[y * w + x] = 1;
    };
    let whole = false;
    for (const [, x, y, r, terra] of L.bodies) {
      if (terra === 1) whole = true;
      if (r > 0.7) disc(x, y, r * 1.15 + 2);
    }
    for (const p of L.pieces) if (p.kind === 'dark') for (const i of p.cells) off[i] = 1;
    const s = st();
    // (Of the last picture the web really made: at POINT B it makes one and keeps it.)
    if (s.rung !== 'galaxy') for (const [x, y, r] of L.holes) disc(x, y, r + 1);
    if (whole && L.ground !== null) for (const i of groundCells()) off[i] = 1;
    const own = parts(page);
    let n = 0;
    let [x0, y0, x1, y1] = [w, h, -1, -1];
    for (let i = 0; i < K.pixels.length; i += 1) {
      if (off[i] === 1 || !parts(K.pixels[i]).every((v, c) => v < own[c] * 0.45)) continue;
      n += 1;
      [x0, y0, x1, y1] = [Math.min(x0, i % w), Math.min(y0, Math.floor(i / w)), Math.max(x1, i % w), Math.max(y1, Math.floor(i / w))];
    }
    L.draw();
    return { cells: n, share: +((100 * n) / (w * h)).toFixed(2), box: n === 0 ? null : [x0, y0, x1, y1] };
  };
  const far = (p, q) => p !== q && Math.abs((p & 255) - (q & 255)) + Math.abs(((p >>> 8) & 255) - ((q >>> 8) & 255)) + Math.abs(((p >>> 16) & 255) - ((q >>> 16) & 255)) >= 24;
  /** STILL MEANS STILL: SANDBOX's own clock at `pace` world seconds a second, PAUSED, the camera held: the cells that differ four seconds later (the clouds go in steps: one second can fall between two). */
  /* (`again`: over so much of it, it is watched on: six seconds more, and then as long again. Not one cell another in that time, and it had only been coming to rest: that is
   * said, and nought is the number. One cell, and the first number stands: what goes on, or comes back, is no rest.) */
  L.still = (pace, frames = 240, again = Infinity) => {
    const { root } = st().cosmos;
    const was = root.sandbox;
    const t = now();
    const clock = { own: true, anchorReal: t, anchorSim: t, speed: 1, paused: true, watch: null, glide: null, pace, world: 0, length };
    L.act(`sandbox ${JSON.stringify({ on: true, clock, tool: 'look' })}`);
    const v = calm();
    const one = () => L.step(1, v);
    for (let k = 0; k < 90; k += 1) one();
    for (let k = 0; k < 30; k += 1) {
      one();
      L.draw(v);
    }
    const a = K.pixels.slice();
    for (let k = 0; k < frames; k += 1) {
      one();
      if (k > frames - 20) L.draw(v);
    }
    const b = K.pixels;
    L.pair = [a, b.slice()];
    let n = 0;
    for (let i = 0; i < b.length; i += 1) if (far(a[i], b[i])) n += 1;
    let came = '';
    if ((100 * n) / b.length > again) {
      let moved = 0;
      for (let k = 0; k < 360; k += 1) { one(); if (k > 340) L.draw(v); }
      let was0 = K.pixels.slice();
      for (let part = 0; part < 6; part += 1) {
        for (let k = 0; k < 60; k += 1) { one(); if (k > 40) L.draw(v); }
        for (let i = 0; i < was0.length; i += 1) if (far(was0[i], K.pixels[i])) moved += 1;
        was0 = K.pixels.slice();
      }
      came = `${n} cells in its first 4 seconds, ${moved} from 10 to 16 seconds`;
      if (moved === 0) n = 0;
    }
    globalThis.__held = t;
    L.act(`sandbox ${JSON.stringify({ on: false, clock: { ...clock, own: false, paused: false, pace: 0 }, tool: 'look' })}`);
    root.sandbox = was;
    L.step(30);
    return { cells: n, percent: +((100 * n) / b.length).toFixed(3), came };
  };

  /* ---------------- STEADY: TERRAIN READABLE's meter (flicker.cjs), on the page's own ground */

  const groundCells = () => {
    const { sHit, sBiome, at } = L.ground;
    const out = [];
    for (let y = 0; y < env.h; y += 1)
      for (let x = 0; x < env.w; x += 1) {
        const s = ((y / at.SN) | 0) * at.GW + ((x / at.SN) | 0);
        if ([s, s + 1, s + at.GW, s + at.GW + 1].some((k) => sHit[k] === 1 && sBiome[k] !== 255)) out.push(y * env.w + x);
      }
    return out;
  };
  const keep = () => {
    const { sHit, sQx, sQy, sQz, sH, sBiome, CE, M, at } = L.ground;
    const { w, h } = env;
    const P = new Float32Array(w * h * 3).fill(NaN);
    for (let y = 0; y < h; y += 1)
      for (let x = 0; x < w; x += 1) {
        const gi = (x / at.SN) | 0;
        const gj = (y / at.SN) | 0;
        const s = gj * at.GW + gi;
        const c = [s, s + 1, s + at.GW, s + at.GW + 1];
        if (c.some((k) => sBiome[k] === 255 || sHit[k] !== 1)) continue;
        const u = x / at.SN - gi;
        const v = y / at.SN - gj;
        const m = [(1 - u) * (1 - v), u * (1 - v), (1 - u) * v, u * v];
        const mix = (a) => a[c[0]] * m[0] + a[c[1]] * m[1] + a[c[2]] * m[2] + a[c[3]] * m[3];
        const q = [mix(sQx), mix(sQy), mix(sQz)];
        const k = (1 + mix(sH) * at.lift) / Math.hypot(...q);
        for (let i = 0; i < 3; i += 1) P[(y * w + x) * 3 + i] = q[i] * k;
      }
    return { px: K.pixels.slice(), P, C: Float64Array.from(CE), M: Float64Array.from(M), at: { ...at }, w, h };
  };
  /** Point (x, y, z) of the world on frame a's screen: the world's own turning (M) first, for on the page it goes on turning. */
  const seenIn = ({ C, M, at }, x, y, z, out) => {
    const [dx, dy, dz] = [0, 1, 2].map((c) => M[c] * x + M[3 + c] * y + M[6 + c] * z - C[c]);
    const d = dx * C[9] + dy * C[10] + dz * C[11];
    out[0] = ((dx * C[3] + dy * C[4] + dz * C[5]) / d / at.k) * at.r + at.cx - 0.5;
    out[1] = ((dx * C[6] + dy * C[7] + dz * C[8]) / d / at.k) * at.r + at.cy - 0.5;
    out[2] = d;
    return d > 0;
  };
  const [NOW, THEN] = [[0, 0, 0], [0, 0, 0]];
  const whereIn = (a, b, i) => {
    const [x, y, z] = [b.P[i * 3], b.P[i * 3 + 1], b.P[i * 3 + 2]];
    if (!seenIn(b, x, y, z, NOW) || !seenIn(a, x, y, z, THEN)) return -1;
    const fx = (i % b.w) + THEN[0] - NOW[0];
    const fy = ((i / b.w) | 0) + THEN[1] - NOW[1];
    const [cx, cy] = [Math.round(fx), Math.round(fy)];
    if (Math.abs(fx - cx) > 0.15 || Math.abs(fy - cy) > 0.15) return -1;
    if (cx < 0 || cy < 0 || cx >= a.w || cy >= a.h) return -1;
    const j = cy * a.w + cx;
    const e = Math.hypot(a.P[j * 3] - x, a.P[j * 3 + 1] - y, a.P[j * 3 + 2] - z);
    return e < ((THEN[2] * a.at.k) / a.at.r) * 6 ? j : -1;
  };
  /** The meter's own zero: the ground painted over with two-tone squares fixed to the world, each about `wide` cells across where it is seen. */
  const painted = (a, wide = 9) => {
    const { C, M, at } = a;
    for (let i = 0; i < a.px.length; i += 1) {
      const [x, y, z] = [a.P[i * 3], a.P[i * 3 + 1], a.P[i * 3 + 2]];
      if (Number.isNaN(x)) continue;
      const off = Math.hypot(...[0, 1, 2].map((c) => M[c] * x + M[3 + c] * y + M[6 + c] * z - C[c]));
      const per = 2 ** Math.floor(Math.log2(at.r / (off * at.k * wide)));
      a.px[i] = (Math.floor(x * per) + Math.floor(y * per) + Math.floor(z * per)) & 1 ? 0xffffffff : 0xff000000;
    }
  };
  /** How many cells of ground the last picture had. */
  L.land = () => {
    L.look();
    return L.ground === null ? 0 : groundCells().length;
  };
  /** `frames` pictures running while the ground is dragged slowly: ground cells whose colour changed though the same ground is under them. */
  L.steady = (frames = 12, paint = false) => {
    let last = null;
    // (Off gently first: the spring's own start is not a slow drag.)
    for (let n = 0; n < 72; n += 1) {
      if (n % 24 === 0) L.act('right');
      L.step(1);
      if (n % 6 === 0) L.draw();
    }
    let [asked, changed] = [0, 0];
    // (As many pictures as it takes to have asked 20,000 cells: how many stand square on one goes by how fast it slides.)
    for (let n = 0; n < 40 + frames || (n < 100 && asked < 20_000); n += 1) {
      // (An arrow key held: a quarter of the screen a press, carried along slowly by the camera's own spring.)
      if (n % 24 === 0) L.act('right');
      L.step(1);
      L.watch = n >= 40;
      L.draw();
      L.watch = false;
      if (n < 40 || L.ground === null) continue;
      const is = keep();
      if (paint) painted(is);
      if (last !== null)
        for (let i = 0; i < is.px.length; i += 1) {
          if (Number.isNaN(is.P[i * 3])) continue;
          const j = whereIn(last, is, i);
          if (j < 0) continue;
          asked += 1;
          const [p, q] = [parts(is.px[i]), parts(last.px[j])];
          if ((Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2])) / 3 >= 4) changed += 1;
        }
      last = is;
    }
    L.step(60);
    return { percent: asked === 0 ? null : +((100 * changed) / asked).toFixed(2), cells: asked };
  };

  /** ONE MOMENT: what the thread knows, to be laid beside the page's words. */
  L.moment = () => {
    const s = st();
    const f = fn.share(s.cosmos, L.v);
    return { n: s.cosmos.n, f: Number.isFinite(f) ? f : 'past the end', skyHour: s.rung !== 'galaxy' || L.skyHour === undefined ? null : Number.isFinite(L.skyHour) ? L.skyHour : 'past the end', stage: s.phase?.place.stage ?? null, age: s.phase?.place.age ?? null, years: s.phase?.place.years ?? null, laidAge: s.phase?.age ?? null, drawnAge: s.galaxy?.age ?? null, held: s.rung !== 'galaxy' || fn.held(s), scale: L.scale() };
  };
  L.map = () => {
    const { cosmos } = st();
    let lit = 0;
    let left = 0;
    for (let i = 0; i < cosmos.cycle.matter.n; i += 1) {
      if (cosmos.rails.matterIn[i] === 1) continue;
      left += 1;
      if (['young', 'burning', 'fading', 'spent'].includes(fn.place(cosmos, i, L.v).stage)) lit += 1;
    }
    return { lit, left, n: cosmos.n };
  };
  return Object.entries(fn).filter(([, f]) => f === undefined).map(([k]) => k);
}

module.exports = { more, install, lost };
