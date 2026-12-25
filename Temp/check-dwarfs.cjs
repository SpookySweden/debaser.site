/**
 * UV1b DWARFS, TWO WAYS (cyclical/dwarfs.ts and its hook in cyclical/sim.ts). The real sky (`renderCyclical` on a real cycle) as Luke
 * sees it: 600 by 323 cells, DETAIL HIGH, the signal theme's ground and the site's dyes. Each frame is drawn twice, the dwarfs off (the
 * picture as it was) and on, and a third time with each dwarf painted its own number, so which cell shows which is never worked out. TypeScript turned to plain JS in memory, no
 * build. Run: node Temp/check-dwarfs.cjs. Its plants, and the first version (5f5d7f71) shown red: node Temp/cyclical/mutate-dwarfs.cjs. Held:
 *   who      a dwarf is a void's galaxy and nothing else (places.ts), about half of them; off, every cell is its colour table's;
 *   blue     IT SPARKLES BLUE-WHITE: over 24 seconds nearly every burning dwarf peaks with blue above red, clearly brighter than it rests;
 *   field    THE WEB IS NO DARKER: together the dwarfs give the light they did, at six moments from dawn to EVENT HORIZON;
 *   rest     a resting burning dwarf is never dimmer against its own colour than a spent one;
 *   spent    a spent dwarf is one steady ink, red;
 *   swell    it swells: at its own pace no dwarf's light moves far in a tenth of a second;
 *   x10, x100, watch, glide   sped up, in WATCH THE CYCLE and in the glide back to NOW no dwarf's light moves between two frames;
 *   pause    paused, the picture stands;
 *   still    reduced motion: steady, and none lit;
 *   stir     stirring with FRICTION turns no dwarf's light on or off;
 *   same     two visitors at the same moment see the same dwarfs lit, however they got there;
 *   others   every cell that changes is a dwarf's: giants, spirals, holes and the dark matter are as they were;
 *   cost     a frame with them costs under twice one without (both printed).
 */
process.env.NEXT_PUBLIC_OMEGA_HOME = 'on'; // HOME is switched off on the site (home-switch.ts): held here as it is with the switch on
const assert = require('node:assert/strict');
const { inTime } = require('./speed.cjs');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const ROOT = path.join(__dirname, '..');
const BD = path.join(ROOT, 'app', 'lib', 'backdrops');
const plain = new Map();
const toJs = (text, file) => ts.transpileModule(text, { fileName: file, compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;

/** The backdrops' code, loaded afresh; `instead`: other text for some files (`cyclical/sim.ts`: the text), for the plants. */
function loadLib(instead = {}) {
  const made = new Map();
  const load = (file) => {
    if (made.has(file)) return made.get(file).exports;
    const name = path.relative(BD, file).replace(/\\/g, '/');
    if (instead[name] === undefined && !plain.has(file)) plain.set(file, toJs(fs.readFileSync(file, 'utf8'), file));
    const js = instead[name] === undefined ? plain.get(file) : toJs(instead[name], file);
    const mod = { exports: {} };
    made.set(file, mod);
    new Function('module', 'exports', 'require', js)(mod, mod.exports, (spec) => (spec.startsWith('.') ? load(path.resolve(path.dirname(file), `${spec}.ts`)) : require(spec)));
    return mod.exports;
  };
  const of = (name) => load(path.join(BD, name));
  return { S: of('cyclical/sim.ts'), D: of('cyclical/dwarfs.ts'), P: of('cyclical/places.ts'), C: of('cyclical/cycle.ts'), B: of('cyclical/sandbox.ts'), DEF: of('cyclical/def.ts'), DM: of('cyclical/darkmatter.ts'), E: of('engine.ts'), K: of('knobs.ts'), F: of('cyclical/fate.ts') };
}

const W = 600;
const H = 323;
const LEN = 60 * 60_000;
const CYCLE = 1169;
const r = (p) => p & 255;
const g = (p) => (p >>> 8) & 255;
const b = (p) => (p >>> 16) & 255;
const luma = (p) => 0.3 * r(p) + 0.59 * g(p) + 0.11 * b(p);
const median = (list) => [...list].sort((x, y) => x - y)[list.length >> 1];

/** A sky on a clock the caller moves: `at(f)` the moment at share `f` of the cycle, `frame(real)` one step and its two pictures. */
let retaken = 0;
function skyOf(lib) {
  const { S, D, P, C, DEF, E, K } = lib;
  S.AUTO.on = false;
  const tokens = fs.readFileSync(path.join(ROOT, 'app', 'theme', 'tokens.css'), 'utf8');
  const palette = {};
  for (const name of E.DYES) palette[name] = E.pixelFromHex(new RegExp(`--dye-${name}:\\s*(#[0-9a-fA-F]{6})`).exec(tokens)[1]);
  const ground = E.pixelFromHex(/signalGround: '(#[0-9a-f]{6})'/.exec(fs.readFileSync(path.join(ROOT, 'app', 'lib', 'ui', 'themes.ts'), 'utf8'))[1]);
  const values = { ...K.parseValues(DEF.CYCLICAL_DEF, {}), detail: 'high' };
  const env = { w: W, h: H, pointer: null, solids: [], random: () => 0.5, ground };
  const at = (f) => C.CYCLE_EPOCH + (CYCLE + f) * LEN;
  const now = (real) => {
    S.CYCLICAL_CLOCK.now = () => real;
    S.CYCLICAL_CLOCK.perf = () => real;
  };
  const start = (real, more = {}) => {
    now(real);
    const own = { ...env, ...more };
    const state = S.cyclicalEngine.init(own, values);
    const off = new Uint32Array(W * H);
    const on = new Uint32Array(W * H);
    const ids = new Uint32Array(W * H);
    const again = new Uint32Array(W * H);
    const draw = (pixels, sparkling) => {
      D.DWARFS.on = sparkling;
      S.cyclicalEngine.render(state, values, pixels, palette, own);
      D.DWARFS.on = true;
      return pixels;
    };
    /** The colour table's ink for a dot: what the web drew before there were dwarfs. */
    const tableInk = (i) => state.matterLut[Math.round(state.rails.potential[i] * 31) * 8 + Math.round(Math.min(1, Math.sqrt(state.rails.friction[i] / 0.6)) * 7)];
    /** The picture with each dwarf painted its number (and one): through the same drawing, a hole's bending too. */
    const number = () => {
      const inkOf = D.dwarfInk;
      D.dwarfInk = (_ink, _of, dot) => (0xff000000 | (dot + 1)) >>> 0;
      draw(ids, true);
      D.dwarfInk = inkOf;
      return ids;
    };
    const dotAt = (c) => (ids[c] >= 0xff000001 && ids[c] <= 0xff000000 + state.cycle.matter.n ? ids[c] - 0xff000001 : -1);
    const frame = (moment) => {
      now(moment);
      S.cyclicalEngine.step(state, values, own);
      // (Meeting galaxies are made a slice at each drawing, GALAXIES MEET, 2026-12-24: one that arrives between OFF and ON is no dwarf's light. So OFF is drawn once more at
      // the end, and a moment in which it changed is taken again.)
      for (let k = 0; k < 400; k += 1) {
        draw(off, false);
        draw(on, true);
        number();
        draw(again, false);
        if (again.every((ink, c) => ink === off[c])) break;
        retaken += 1;
      }
      const seen = new Map();
      for (let c = 0; c < ids.length; c += 1) {
        const i = dotAt(c);
        if (i >= 0 && off[c] === tableInk(i)) seen.set(i, { was: off[c], ink: on[c] });
      }
      return seen;
    };
    const tell = (sandbox) => S.cyclicalEngine.action(state, lib.B.sandboxAction(sandbox), values, own);
    return { state, frame, draw, number, dotAt, tableInk, tell, on, off, ids, env: own, values };
  };
  const kindOf = (cycle) => {
    const places = P.placesOf(cycle);
    return Uint8Array.from({ length: cycle.matter.n }, (_, i) => places.kind[P.patchIndexOf(cycle.matter.qx[i], cycle.matter.qy[i])]);
  };
  return { at, start, kindOf, now };
}

/** Every claim against `lib`: what failed, by name, and the figures. */
function run(lib) {
  const { D, B, S } = lib;
  const failed = {};
  const facts = [];
  const must = (claim, ok, words) => {
    if (!ok && failed[claim] === undefined) failed[claim] = words;
  };
  const sky = skyOf(lib);
  const t0 = sky.at(0.45);
  const s = sky.start(t0);
  const kinds = sky.kindOf(s.state.cycle);
  const is = D.dwarfClassOf(s.state.cycle);
  const share = is.reduce((n, v) => n + (v !== 0), 0) / is.length;
  must('who', is.length === kinds.length && kinds.every((k, i) => (k === 0) === (is[i] !== 0)) && share > 0.4 && share < 0.6, `a dwarf is a void's galaxy, about half of them (${(share * 100).toFixed(0)}%)`);
  const { potential, friction } = s.state.rails;
  const dwarf = (i) => kinds[i] === 0;
  const burning = (i) => dwarf(i) && potential[i] > 0.32 && friction[i] > 0.001;

  // blue, rest, spent: 24 seconds, a look every 800 ms.
  {
    const seen = new Map();
    for (let k = 0; k <= 30; k += 1) {
      for (const [i, look] of s.frame(t0 + k * 800)) {
        if (!dwarf(i)) continue;
        if (!seen.has(i)) seen.set(i, []);
        seen.get(i).push(look);
      }
    }
    let watched = 0;
    let sparkled = 0;
    let wrong = '';
    let restPart = Infinity;
    let spentPart = 0;
    let spentSeen = 0;
    const rises = [];
    const blues = [];
    for (const [i, looks] of seen) {
      if (looks.length < 28) continue;
      if (burning(i)) {
        watched += 1;
        const byLight = [...looks].sort((x, y) => luma(x.ink) - luma(y.ink));
        const low = byLight[0];
        const peak = byLight[byLight.length - 1];
        const rise = luma(peak.ink) - luma(low.ink);
        if (rise >= 40 && b(peak.ink) >= r(peak.ink) + 20 && b(peak.ink) >= g(peak.ink)) sparkled += 1;
        else if (rise > 5) wrong = `a dwarf of (${[r, g, b].map((c) => c(low.was))}) rests at (${[r, g, b].map((c) => c(low.ink))}) and peaks at (${[r, g, b].map((c) => c(peak.ink))})`;
        rises.push(rise);
        blues.push(b(peak.ink) - r(peak.ink));
        if (luma(low.was) < 140) restPart = Math.min(restPart, luma(low.ink) / luma(low.was));
      }
    }
    // SPENT. Since THE LONG RED GLOW (3c3b1af8, 2026-12-22) a dwarf runs down so far only late: none at 0.45, about one in ten of those still there at 0.75. So
    // they are watched there, as long, in as many cycles one after the other as it takes to have seen more than 50 on the screen.
    let skies = 0;
    for (; skies < 12 && spentSeen <= 50; skies += 1) {
      const late = sky.at(0.75 + skies);
      const old = sky.start(late);
      const sort = sky.kindOf(old.state.cycle);
      // (Spent from the first look on: what it has left falls as the check watches.)
      const first = Float32Array.from(old.state.rails.potential);
      const looked = new Map();
      for (let k = 0; k <= 30; k += 1) {
        for (const [i, look] of old.frame(late + k * 800)) {
          if (sort[i] !== 0 || !(first[i] < 0.19)) continue;
          if (!looked.has(i)) looked.set(i, []);
          looked.get(i).push(look);
        }
      }
      for (const looks of looked.values()) {
        if (looks.length < 28) continue;
        spentSeen += 1;
        for (const look of looks) {
          spentPart = Math.max(spentPart, luma(look.ink) / Math.max(1, luma(look.was)));
          const steady = look.was !== looks[0].was || look.ink === looks[0].ink;
          must('spent', steady && r(look.ink) >= b(look.ink) - 6, `a spent dwarf is one steady red (${[r, g, b].map((c) => c(looks[0].ink))} then ${[r, g, b].map((c) => c(look.ink))})`);
        }
      }
    }
    sky.now(t0);
    facts.push(`${watched} burning dwarfs watched 24 s, ${((100 * sparkled) / watched).toFixed(0)}% sparkled (the middle one up ${median(rises).toFixed(0)} of 255 in brightness, blue ${median(blues)} above red); ${spentSeen} spent, seen at 0.75 of ${skies} cycles`);
    must('blue', watched > 500 && sparkled > watched * 0.85, `burning dwarfs swell to blue-white, clearly brighter than at rest (${sparkled} of ${watched}; ${wrong})`);
    must('spent', spentSeen > 50 && spentPart < 0.95, `there are spent dwarfs and they are dim (${spentSeen}, at most ${spentPart.toFixed(2)} of their colour)`);
    must('rest', restPart > spentPart, `a resting burning dwarf is not dimmer against its colour than a spent one (${restPart.toFixed(2)} against ${spentPart.toFixed(2)})`);
  }

  /** The dwarfs whose ink moved between two looks while their own colour did not, and the furthest one went in brightness. */
  const moved = (before, after) => {
    let n = 0;
    let of = 0;
    let far = 0;
    for (const [i, look] of after) {
      const last = before.get(i);
      if (!dwarf(i) || last === undefined || last.was !== look.was) continue;
      of += 1;
      const by = Math.abs(luma(look.ink) - luma(last.ink));
      far = Math.max(far, by);
      // (A step or two of 255 is a dwarf going out as it is spent, not its sparkle.)
      if (by > 3) n += 1;
    }
    return { n, of, far };
  };
  const strip = (one, from, frames, ms) => {
    let last = one.frame(from);
    const out = { n: 0, of: 0, far: 0 };
    for (let k = 1; k <= frames; k += 1) {
      const next = one.frame(from + k * ms);
      const m = moved(last, next);
      out.n += m.n;
      out.of += m.of;
      out.far = Math.max(out.far, m.far);
      last = next;
    }
    return out;
  };

  // swell: at its own pace, ten looks a second for five seconds.
  {
    const m = strip(s, t0 + 60_000, 50, 100);
    facts.push(`at its own pace ${((100 * m.n) / m.of).toFixed(0)}% are swelling at any moment, none by more than ${m.far.toFixed(1)} of 255 in a tenth of a second`);
    must('swell', m.n > 0 && m.far < 18, `it swells, never blinks (${m.n} of ${m.of} looks moved, the furthest by ${m.far.toFixed(1)})`);
    // One that has just lit swells up as well (until 2026-12-22 it was there at a stroke, by 107 to 123 of 255, about twice a minute: seldom inside those five
    // seconds). Held on the ink itself, over 400 dwarfs' first 20 seconds, at the quickest burn there is and the quickest CYCLE he uses.
    const { F } = lib;
    const dwarfs = D.dwarfsOf?.(s.state.cycle);
    let [jump, up] = [0, 0];
    for (let dot = 0, n = 0; dwarfs !== undefined && n < 400; dot += 1) {
      if (dwarfs.is[dot] !== 1) continue;
      n += 1;
      let was = null;
      let most = 0;
      for (let k = 0; k <= 200; k += 1) {
        const x = (k * 0.1) / (0.056 * 600);
        const burn = Math.min(1, Math.sqrt((F.burnAt(x) * 0.05) / 0.056 / 0.6));
        const now = luma(D.dwarfInk((255 << 24) | (120 << 16) | (90 << 8) | 60, dwarfs, dot, F.leftAt(x), burn, 0, t0 + n * 7000 + k * 100, false));
        if (was !== null) jump = Math.max(jump, Math.abs(now - was));
        most = Math.max(most, now);
        was = now;
      }
      if (most > 150) up += 1;
    }
    must('swell', dwarfs === undefined || (up > 50 && jump < 18), `one that has just lit swells up too (${up} of 400 lit in their first 20 seconds, the furthest by ${jump.toFixed(1)} in a tenth of a second)`);
  }

  // Time not at its own pace: the light stands still between frames.
  {
    const own = B.setSpeed(B.SHARED, t0, 1);
    const paces = {
      x10: { on: true, clock: B.setSpeed(own, t0, 10), tool: 'look' },
      x100: { on: true, clock: B.setSpeed(own, t0, 100), tool: 'look' },
      watch: { on: true, clock: B.watchCycle(B.SHARED, t0 - 0.45 * B.WATCH_MS, 60), tool: 'look' },
      glide: { on: false, clock: B.backToNow(B.scrubTo(own, t0, t0 - 20_000), t0, 60), tool: 'look' },
      pause: { on: true, clock: B.togglePause(own, t0), tool: 'look' },
    };
    for (const [claim, sandbox] of Object.entries(paces)) {
      const one = sky.start(t0);
      one.tell(sandbox);
      // (The glide is 2 seconds: from a third of a second in to its end.)
      const m = strip(one, t0 + 330, claim === 'glide' ? 40 : 10, 33);
      if (claim === 'x100') {
        // And where dwarfs go out, late in the hour since the long red glow (none does at 0.45): their light must go down without a step.
        const late = sky.at(0.66);
        const other = sky.start(late);
        other.tell({ on: true, clock: B.setSpeed(B.setSpeed(B.SHARED, late, 1), late, 100), tool: 'look' });
        const before = Float32Array.from(other.state.rails.potential);
        const l = strip(other, late + 330, 30, 33);
        const out = other.state.rails.potential.reduce((n, p, i) => n + (before[i] > D.DWARFS.spentBelow && p <= D.DWARFS.spentBelow ? 1 : 0), 0);
        must(claim, out > 20, `dwarfs go out while it is watched (${out})`);
        m.n += l.n;
        m.of += l.of;
        m.far = Math.max(m.far, l.far);
        // One going out in the sky is dimmer than `rest` by then, so its cap can't show there: held on the ink itself, a bright one run down in fine steps.
        // (The first version, a plant of mutate-dwarfs.cjs, has no `dwarfsOf`: red there by the pace alone.)
        const dwarfs = D.dwarfsOf?.(other.state.cycle);
        const dot = dwarfs?.is.indexOf(1);
        let step = 0;
        let was = null;
        for (let p = 0.32; dwarfs !== undefined && p > 0.18; p -= 0.0005) {
          const now = luma(D.dwarfInk((255 << 24) | (200 << 16) | (235 << 8) | 255, dwarfs, dot, p, 0.5, 0, late, true));
          if (was !== null) step = Math.max(step, Math.abs(now - was));
          was = now;
        }
        must(claim, step <= 3, `a bright dwarf goes out without a step (${step.toFixed(1)} of 255 at once)`);
      }
      must(claim, m.of > 2000 && m.n === 0, `${claim}: no dwarf's light moves between two frames (${m.n} of ${m.of} did, by up to ${m.far.toFixed(0)})`);
      if (claim === 'glide') must(claim, B.gliding(one.state.root.sandbox.clock, t0 + 330 + 40 * 33), 'the glide is still on at the last frame looked at');
    }
  }

  const blueWhite = D.DWARFS.blueWhite;
  const lit = (ink) => Math.abs(r(ink) - r(blueWhite)) <= 40 && Math.abs(g(ink) - g(blueWhite)) <= 40 && Math.abs(b(ink) - b(blueWhite)) <= 40;
  // still: reduced motion.
  {
    const one = sky.start(t0, { still: true });
    const m = strip(one, t0, 8, 1000);
    let on = 0;
    for (const [i, look] of one.frame(t0 + 9000)) if (burning(i) && luma(look.was) < 140 && lit(look.ink)) on += 1;
    must('still', m.of > 2000 && m.n === 0 && on === 0, `reduced motion: steady and none lit (${m.n} of ${m.of} moved, ${on} lit)`);
  }

  // stir: paused, so only the stroke changes the picture.
  {
    const one = sky.start(t0);
    one.tell({ on: true, clock: B.togglePause(B.setSpeed(B.SHARED, t0, 1), t0), tool: 'friction' });
    const before = one.frame(t0);
    S.cyclicalEngine.press(one.state, 60, 60, one.values, one.env);
    for (let k = 1; k <= 60; k += 1) {
      one.env.trail = [{ x: 60 + (k - 1) * 8, y: 160 + 90 * Math.sin(k / 3) }];
      one.env.pointer = { x: 60 + k * 8, y: 160 + 90 * Math.sin((k + 1) / 3), down: true };
      sky.now(t0 + k * 16);
      S.cyclicalEngine.step(one.state, one.values, one.env);
    }
    one.draw(one.off, false);
    one.draw(one.on, true);
    one.number();
    let stirred = 0;
    let turned = 0;
    let shown = 0;
    for (let c = 0; c < one.on.length; c += 1) {
      const i = one.dotAt(c);
      const was = before.get(i);
      if (i < 0 || was === undefined || one.off[c] === one.tableInk(i)) continue;
      stirred += 1;
      // (Read on the warm ones, where blue above red can only be the light: the stroke brightens a young blue one's own colour.)
      if (r(was.was) < b(was.was) + 40) continue;
      const before2 = b(was.ink) - r(was.ink);
      const after = b(one.on[c]) - r(one.on[c]);
      if (before2 >= 20) shown += 1;
      if ((before2 >= 20 && after < -20) || (before2 < -20 && after >= 20)) turned += 1;
    }
    facts.push(`a stroke of FRICTION brightened ${stirred} dwarfs, ${shown} of the warm ones lit; ${turned} lights turned on or off`);
    must('stir', stirred > 100 && shown > 5 && turned === 0, `stirring turns no light on or off (${turned} of ${stirred} did; ${shown} were lit)`);
  }

  // same: one who has watched for a minute, and one who arrives at the moment.
  {
    const t = t0 + 130_000;
    const one = sky.start(t - 60_000);
    for (let k = 0; k < 6; k += 1) one.frame(t - 60_000 + k * 9000);
    const here = one.frame(t);
    const there = sky.start(t).frame(t);
    let of = 0;
    let apart = 0;
    for (const [i, look] of here) {
      const other = there.get(i);
      if (!dwarf(i) || other === undefined) continue;
      of += 1;
      if (other.ink !== look.ink) apart += 1;
    }
    must('same', of > 500 && apart === 0, `two visitors see the same dwarfs lit (${apart} of ${of} apart)`);
  }

  // others, field: a moment at each of six points, by the dwarfs' numbers.
  {
    const parts = [];
    const one = sky.start(sky.at(0.3));
    for (const f of [0.3, 0.36, 0.42, 0.5, 0.6, 0.7]) {
      // (Twice: two galaxies that meet are made in the first picture after a jump, so that one differs from the next with no dwarf in it. On the map that gathers gently two meet at 0.3.)
      one.frame(sky.at(f));
      one.frame(sky.at(f));
      let outside = 0;
      let mixed = 0;
      let changed = 0;
      let was = 0;
      let is2 = 0;
      for (let c = 0; c < one.on.length; c += 1) {
        if (one.dotAt(c) >= 0) {
          was += luma(one.off[c]);
          is2 += luma(one.on[c]);
        }
        if (one.on[c] === one.off[c]) continue;
        changed += 1;
        if (one.dotAt(c) >= 0) continue;
        // (A cell where a dwarf's light is mixed with another's, as where things are drawn in toward a great hole, since THE ENDING of 2026-12-23: no number can be read there. But
        // painting the dwarfs their numbers changes it, and that moves nothing else: a cell with no dwarf in it is the same in both.)
        if (one.ids[c] === one.on[c]) outside += 1;
        else mixed += 1;
      }
      must('others', changed > 20 && outside === 0, `every cell that changes is a dwarf's (${outside} of ${changed} at ${f} are not)`);
      if (mixed > 0) facts.push(`at ${f}: ${mixed} of the ${changed} cells that change hold a dwarf's light mixed with another's`);
      parts.push(`${f}: ${(is2 / was).toFixed(2)}`);
      must('field', is2 >= was * 0.92, `the dwarfs together give the light they did (${(is2 / was).toFixed(2)} of it at ${f})`);
    }
    facts.push(`the dwarfs' own light against today's, by moment: ${parts.join(', ')}`);
    facts.push(`${retaken} moments taken again, a meeting's slice having arrived in them`);
  }

  // cost: the same frame, turn about.
  {
    const times = { on: [], off: [] };
    for (let k = 0; k < 24; k += 1) for (const which of ['off', 'on']) {
      const from = process.hrtime.bigint();
      s.draw(which === 'on' ? s.on : s.off, which === 'on');
      times[which].push(Number(process.hrtime.bigint() - from) / 1e6);
    }
    facts.push(`a frame's picture ${median(times.off).toFixed(2)} ms without, ${median(times.on).toFixed(2)} ms with`);
    must('cost', inTime(median(times.on) < 2 * median(times.off) + 1), `a frame with them costs under twice one without (${median(times.on).toFixed(2)} against ${median(times.off).toFixed(2)} ms)`);
  }
  return { failed, facts };
}

module.exports = { loadLib, run, skyOf, W, H };
if (require.main === module) {
  const { failed, facts } = run(loadLib());
  for (const fact of facts) console.log(`  ${fact}`);
  assert.deepEqual(failed, {}, `check-dwarfs: ${Object.entries(failed).map(([claim, words]) => `\n  ${claim}: ${words}`).join('')}`);
  console.log('check-dwarfs: OK (who; blue-white and brighter; the web no darker; rest, spent; a swell; still at x10, x100, WATCH, the glide, paused and reduced motion; stirring; the same for everyone; nothing else touched; cost)');
}
