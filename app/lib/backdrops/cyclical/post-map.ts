/**
 * THE POSTS, POST 1 (docs/lanes/the-posts/BRIEF.md): a galaxy from outside, and its map. Rest there and it comes by itself; the first roll puts it out. No key, no mode.
 *   the bed    who stops within two rolls of the post's middle, coming to it, glides the rest of the way in half a second, under what he points at. Rolling away from it nobody is held.
 *   the map    what `skeleton.ts` and `chart.ts` have worked out for every galaxy: the great suns, the roads between them along the arms, the part nobody has charted and why, the arms' names, the heart, a ruler.
 * The dots of it are laid into the picture here, worked out once a stand, a little a picture, while one waits; the words go to the page (`../post-names.ts`, `PostNames.tsx`), each at its own thing.
 */
import { dye, mix, type EngineEnv, type Palette } from '../engine';
import type { Values } from '../knobs';
import type { PostName, PostSays } from '../post-names';
import { SEEING } from '../seeing/looking';
import { gone } from '../starfieldplus/loose';
import { HEARTH } from '../starfieldplus/hearth';
import { GALAXY_MAP, POST } from '../starfieldplus/posts';
import { zoomMost } from '../starfieldplus/framing';
import type { StarState } from '../starfieldplus/state';
import { sunHere } from '../starfieldplus/sun-now';
import { galaxyCameraOf } from '../starfieldplus/whereabouts';
import type { Camera } from '../starfieldplus/universe';
import { TIER, type Chart } from './chart';
import { lyText } from './chart-lines';
import { unitOf } from './hearth-map';
import { armAngle, LY_PER_UNIT, type Kind } from './layout';
import { CAUSE_WORD, type Skeleton } from './skeleton';

/** When it comes (seconds): so long after the view stands still; the great suns and the heart in so long, the rest in so much more; and out. */
export const COMES = { after: 0.8, suns: 0.4, rest: 0.8, out: 0.15 };
/** How much of the light steps back, and how much of it in the part nobody has charted. */
const BACK = { all: 0.2, dark: 1 / 3 };
/** The rings of dots round a great sun (cells), and the road's place in its arm: in the dark lane, a little inside the line the suns stand on. */
export const MARKED = { rings: [5, 7], lane: 0.075, near: 7 } as const;
/** Under this many cells a picture between two steps, the view stands still. */
const STILL = 0.08;
/** The bed's glide (seconds); it begins when no roll has come for so long (a slow hand goes on by itself) and the last is as good as over. */
export const BED = { long: 0.5, after: 0.6, over: 0.02, down: 0.35 };
/** So long (ms) a picture may work at the map while one waits for it. */
const WORK_MS = 1;

export type Asked = { readonly galaxy: StarState; readonly kind: Kind; readonly chart: Chart; readonly skeleton: () => Skeleton; readonly values: Values; /** The galaxy lives by its light now: some sun is lit. */ readonly lit: boolean };
type Dots = { readonly at: number[]; readonly ink: number[]; readonly much: number[] };
type Sheet = { suns: Dots; rest: Dots; dark: Uint8Array; says: PostSays; done: boolean; work: Generator<void, void, void> | null };
type Post = {
  last: Float64Array; stands: number; still: number;
  /** How much of the suns' part and of the rest is there. */ suns: number; more: number; sheet: Sheet | null;
  rolled: boolean; since: number; before: number; glide: { from: number; to: number; t: number } | null;
  /** What the page was last told. */ told: string;
};
const AT = new WeakMap<StarState, Post>();
const postOf = (galaxy: StarState): Post => {
  let post = AT.get(galaxy);
  if (post === undefined) AT.set(galaxy, (post = { last: new Float64Array(6), stands: 0, still: 0, suns: 0, more: 0, sheet: null, rolled: false, since: 0, before: 0, glide: null, told: '' }));
  return post;
};
/** What shows of the map now (the checks). */
export const mapNow = (galaxy: StarState): { suns: number; rest: number; says: PostSays | null } => {
  const post = AT.get(galaxy);
  return { suns: post?.suns ?? 0, rest: post?.more ?? 0, says: post?.sheet?.done === true ? post.sheet.says : null };
};

/** How far off its middle one stands at the post, in the galaxy's own one: one that is round, or no shape at all, is as high as it is wide, and seen whole from farther. */
const middleOf = (kind: Kind): number => (kind === 'spiral' ? POST.at : POST.round);
/** How many rolls from the post's middle, outward over nothing. */
function rollsOff(galaxy: StarState, kind: Kind): number {
  const c = galaxyCameraOf(galaxy);
  return Math.log(Math.max(1e-9, Math.hypot(c.x, c.y, c.z)) / unitOf(kind, galaxy.portrait?.radius ?? 1) / middleOf(kind)) / Math.log(POST.step);
}
/** Whether there is a post here at all: natural light, a lit galaxy seen from outside, nothing else holding the view. */
function onPost({ galaxy, lit }: Asked): boolean {
  const { visit } = galaxy;
  return GALAXY_MAP.on && HEARTH.on && lit && SEEING.lens === null && (SEEING.layer === 'natural' || SEEING.layer === 'off') && galaxy.portrait !== null && !galaxy.rushing && visit !== null && visit.planet < 0 && visit.arrive >= 1;
}
/** The whole disc is in the picture (but for its last thin edge). */
const EDGE = 0.95;
function allIn(galaxy: StarState, kind: Kind, camera: Camera): boolean {
  const r = EDGE * unitOf(kind, galaxy.portrait?.radius ?? 1);
  const { w, h } = galaxy;
  for (let n = 0; n < 24; n += 1) {
    const p = onScreen(camera, r * Math.cos((n * Math.PI) / 12), 0, r * Math.sin((n * Math.PI) / 12), w, h);
    if (p === null || p.x < 1 || p.y < 1 || p.x > w - 1 || p.y > h - 1) return false;
  }
  return true;
}
function onScreen(c: Camera, X: number, Y: number, Z: number, w: number, h: number): { x: number; y: number; d: number } | null {
  const [x, y, z] = [X - c.x, Y - c.y, Z - c.z];
  const d = x * c.fx + y * c.fy + z * c.fz;
  return d <= 1e-6 ? null : { x: w / 2 + ((x * c.rx + y * c.ry + z * c.rz) * c.focal) / d, y: h / 2 - ((x * c.ux + y * c.uy + z * c.uz) * c.focal) / d, d };
}

/** A roll of the wheel or a key, before it is acted on: the map goes, and a glide with it. */
export function postRoll(asked: Asked): void {
  if (!GALAXY_MAP.on || asked.galaxy.portrait === null) return;
  const post = postOf(asked.galaxy);
  post.stands = 0;
  if (post.glide !== null && asked.galaxy.visit !== null) asked.galaxy.visit.zoom = asked.galaxy.visit.shown;
  post.glide = null;
  post.since = 0;
  if (!post.rolled) post.before = rollsOff(asked.galaxy, asked.kind);
  post.rolled = true;
}

/** Before the galaxy's step: the bed's glide goes on, or begins. */
export function postBefore(asked: Asked, env: EngineEnv): void {
  if (!GALAXY_MAP.on) return;
  const { galaxy, kind, values } = asked;
  const post = postOf(galaxy);
  const { visit } = galaxy;
  if (!onPost(asked) || visit === null || env.pointer?.down === true) {
    post.glide = null;
    if (env.pointer?.down === true) post.rolled = false;
    return;
  }
  post.since += 1 / 60;
  if (post.glide === null && post.rolled && (post.since >= BED.after || env.still === true) && Math.abs(Math.log(visit.zoom / visit.shown)) < BED.over) {
    const now = rollsOff(galaxy, kind);
    post.rolled = false;
    // (Only who was coming to it: nearer its middle than before the rolls, or past it.)
    // (And nobody who has come down toward the gas already: that is the way, not the post.)
    if (Math.abs(now) > POST.rolls || (visit.low?.now ?? 0) > BED.down || Math.abs(now) < 0.02 || (Math.abs(now) >= Math.abs(post.before) && now * post.before > 0) || Math.abs(post.before) < 0.05) return;
    const c = galaxyCameraOf(galaxy);
    const s = visit.heart ?? visit.spot ?? galaxy.systems[visit.system];
    const [x, y, z] = [c.x - s.x, c.y - s.y, c.z - s.z];
    const away = Math.hypot(x, y, z);
    const r = middleOf(kind) * unitOf(kind, galaxy.portrait?.radius ?? 1);
    // (How far off what is followed one is where the post's middle is, on the line one is on.)
    const b = (s.x * x + s.y * y + s.z * z) / away;
    const root = b * b - (s.x * s.x + s.y * s.y + s.z * s.z - r * r);
    if (root <= 0) return;
    const to = (visit.shown * (Math.sqrt(root) - b)) / away;
    // (And within two rolls of the hand's own as well: from beside a sun near the rim the middle of the post is many, over the disc and out.)
    if (!(to > 0) || Math.abs(Math.log(to / visit.shown)) > Math.log(POST.step) * (POST.rolls + 0.3)) return;
    if (to < zoomMost(galaxy, visit, values)) post.glide = { from: visit.shown, to, t: env.still === true ? 1 : 0 }; // (Motion off, at once.)
  }
  const { glide } = post;
  if (glide === null) return;
  glide.t = Math.min(1, glide.t + 1 / 60 / BED.long);
  // (Slowly off and slowly in. What it is and where it goes are the same number, so the wheel's own easing has nothing to add.)
  visit.zoom = visit.shown = glide.from * (glide.to / glide.from) ** (glide.t * glide.t * (3 - 2 * glide.t));
  if (glide.t >= 1) post.glide = null;
}

/** After it: whether the view stands still, and how much of the map is there. */
export function postAfter(asked: Asked, env: EngineEnv): void {
  if (!GALAXY_MAP.on) return;
  const { galaxy, kind } = asked;
  const post = postOf(galaxy);
  const c = galaxyCameraOf(galaxy);
  const far = Math.max(1e-6, Math.hypot(c.x, c.y, c.z));
  const now = [c.x / far, c.y / far, c.z / far, c.fx, c.fy, c.fz];
  const size = far / c.focal;
  let moved = Math.abs(size / post.still - 1) * galaxy.w * 0.5;
  for (let n = 0; n < 6; n += 1) moved = Math.max(moved, Math.abs(now[n] - post.last[n]) * c.focal);
  post.last.set(now);
  post.still = size;
  const stands = moved < STILL && post.glide === null && !post.rolled && onPost(asked) && Math.abs(rollsOff(galaxy, kind)) <= POST.rolls + 0.05 && allIn(galaxy, kind, c);
  post.stands = stands ? post.stands + 1 / 60 : 0;
  if (!stands && post.suns === 0) post.sheet = null;
  if (env.still === true) {
    // (Motion off it is there or it is not. Two steps go to a picture: in the second the bed has had its say.)
    const there = onPost(asked) && Math.abs(rollsOff(galaxy, kind)) <= POST.rolls + 0.05 && allIn(galaxy, kind, c);
    post.suns = post.more = there ? 1 : 0;
    post.sheet = null;
    return;
  }
  if (stands) {
    post.sheet ??= newSheet(galaxy.w * galaxy.h);
    const on = post.sheet.done ? Math.max(0, post.stands - COMES.after) : 0;
    if (on > 0) {
      post.suns = Math.min(1, post.suns + 1 / 60 / COMES.suns);
      if (post.suns >= 1) post.more = Math.min(1, post.more + 1 / 60 / COMES.rest);
    }
  } else {
    post.suns = Math.max(0, post.suns - 1 / 60 / COMES.out);
    post.more = Math.max(0, Math.min(post.more, post.suns) - 1 / 60 / COMES.out);
  }
}

const newSheet = (cells: number): Sheet => ({ suns: { at: [], ink: [], much: [] }, rest: { at: [], ink: [], much: [] }, dark: new Uint8Array(cells), says: { names: [], heart: null }, done: false, work: null });
/** Two great suns are no nearer each other than this (the galaxy's own units). */
const APART = 600;
/**
 * The great suns there are to read: the chart's own, those that shine now and are not in the part nobody has charted. In an old galaxy, or a very young one, many of those are burnt out or not born: then the living suns of its
 * roads stand in, the farthest from the others first, till there are as many as the chart has.
 */
export function greatSuns(asked: Asked): number[] {
  const { galaxy, chart } = asked;
  const shines = (k: number): boolean => !chart.hidden.includes(k) && galaxy.systems[k] !== undefined && !gone(galaxy.sb, k) && sunHere(galaxy, k)?.light !== 0;
  const out = chart.anchors.filter(shines);
  const others: number[] = [];
  for (let k = 0; k < chart.tier.length; k += 1) if (chart.tier[k] === TIER.hub && shines(k)) others.push(k);
  while (out.length < chart.anchors.length) {
    let [best, gap] = [-1, APART];
    for (const k of others) {
      const s = galaxy.systems[k];
      const near = Math.min(Infinity, ...out.map((o) => Math.hypot(galaxy.systems[o].x - s.x, galaxy.systems[o].y - s.y, galaxy.systems[o].z - s.z)));
      if (near > gap) [best, gap] = [k, near];
    }
    if (best < 0) break;
    out.push(best);
  }
  return out;
}

function* drawn(asked: Asked, sheet: Sheet, palette: Palette): Generator<void, void, void> {
  const { galaxy, kind } = asked;
  const { w, h } = galaxy;
  const c = { ...galaxyCameraOf(galaxy) };
  const sk = asked.skeleton();
  const r = galaxy.portrait?.radius ?? 1;
  const [gold, red, cream, blue] = [dye(palette, 'daffodil'), dye(palette, 'light-red'), dye(palette, 'vellum'), dye(palette, 'light-blue')];
  const see = (x: number, y: number, z: number): { x: number; y: number; d: number } | null => {
    const p = onScreen(c, x, y, z, w, h);
    return p === null || p.x < 0 || p.y < 0 || p.x >= w || p.y >= h ? null : p;
  };
  const put = (to: Dots, x: number, y: number, ink: number, much: number): void => {
    const [X, Y] = [Math.floor(x), Math.floor(y)];
    if (X < 0 || Y < 0 || X >= w || Y >= h) return;
    to.at.push(Y * w + X);
    to.ink.push(ink);
    to.much.push(much);
  };
  const names: PostName[] = [];
  const lines: number[] = [];
  // The great suns, the nearest first: each two rings of dots, itself a little brighter.
  const near = (k: number): number => Math.hypot(galaxy.systems[k].x - c.x, galaxy.systems[k].y - c.y, galaxy.systems[k].z - c.z);
  for (const k of greatSuns(asked).sort((a, b) => near(a) - near(b))) {
    const s = galaxy.systems[k];
    const p = see(s.x, s.y, s.z);
    if (p === null) continue;
    const ink = mix(cream, s.heat > 0.6 ? blue : gold, 0.35);
    for (let j = -3; j <= 3; j += 1) for (let i = -3; i <= 3; i += 1) {
      const d = Math.hypot(i, j);
      if (d < 3.3) put(sheet.suns, p.x + i, p.y + j, ink, d === 0 ? 1 : (i === 0 || j === 0 ? 0.85 : 0.5) * Math.exp(-d * 0.62));
    }
    MARKED.rings.forEach((ring, n) => {
      const many = Math.round((2 * Math.PI * ring) / 3);
      for (let q = 0; q < many; q += 1) put(sheet.suns, p.x + ring * Math.cos(((q + n / 2) / many) * 2 * Math.PI), p.y + ring * Math.sin(((q + n / 2) / many) * 2 * Math.PI), gold, 0.9);
    });
    names.push({ id: `sun-${k}`, text: s.name, kind: 'sun', star: k, x: p.x, y: p.y, room: MARKED.rings[1] + 2 });
  }
  yield;
  const middle = see(0, 0, 0);
  const heart = middle === null || kind === 'dwarf' ? null : { x: middle.x, y: middle.y, r: Math.max(5, (0.09 * r * c.focal) / middle.d) };
  if (heart !== null) names.push({ id: 'heart', text: 'THE HEART', kind: 'heart', x: heart.x, y: heart.y, room: heart.r + 2 });
  // The part nobody has charted: hatched, a dotted border, less of its light. (Asked at every second cell; evenly between.)
  const rough = new Float32Array((Math.floor(w / 2) + 2) * (Math.floor(h / 2) + 2));
  const wide = Math.floor(w / 2) + 2;
  const [reach, inner] = [1.02 * unitOf(kind, r), kind === 'dwarf' ? 0 : 0.2 * r];
  let [sx, sz, many] = [0, 0, 0];
  // (Places in it for its name: any that has room will do.)
  const inIt: { x: number; y: number }[] = [];
  if (sk.uncharted !== null) {
    for (let j = 0; j < rough.length / wide; j += 1) {
      if (j % 4 === 3) yield;
      for (let i = 0; i < wide; i += 1) {
        const [a, b] = [(i * 2 - w / 2) / c.focal, (h / 2 - j * 2) / c.focal];
        const [dx, dy, dz] = [c.fx + a * c.rx + b * c.ux, c.fy + a * c.ry + b * c.uy, c.fz + a * c.rz + b * c.uz];
        const t = -c.y / dy;
        if (!(t > 0)) continue;
        const [x, z] = [c.x + dx * t, c.z + dz * t];
        const out = Math.hypot(x, z);
        if (out > reach || out < inner) continue;
        const u = sk.roughAt(x, 0, z);
        rough[j * wide + i] = u;
        if (u > 0.6) {
          [sx, sz, many] = [sx + x, sz + z, many + 1];
          if (many % 97 === 1) inIt.push({ x: i * 2, y: j * 2 });
        }
      }
    }
    const at = (x: number, y: number): number => {
      const [i, j] = [x >> 1, y >> 1];
      const [p, q] = [(x & 1) / 2, (y & 1) / 2];
      const n = j * wide + i;
      return (rough[n] * (1 - p) + rough[n + 1] * p) * (1 - q) + (rough[n + wide] * (1 - p) + rough[n + wide + 1] * p) * q;
    };
    for (let y = 0; y < h - 1; y += 1) {
      if (y % 40 === 39) yield;
      for (let x = 0; x < w - 1; x += 1) {
        const here = at(x, y) > 0.5;
        if (here) sheet.dark[y * w + x] = 1;
        if (here !== at(x + 1, y) > 0.5 || here !== at(x, y + 1) > 0.5) {
          if ((x + 2 * y) % 3 === 0) {
            put(sheet.rest, x, y, red, 0.9);
            lines.push(x, y);
          }
        } else if (here && (x + y) % 8 === 0) put(sheet.rest, x, y, red, 0.2);
      }
    }
    yield;
    if (many > 0) {
      const p = see(sx / many, 0, sz / many);
      if (p !== null) names.push({ id: 'uncharted', text: sk.cause === null ? 'UNCHARTED' : `UNCHARTED · ${CAUSE_WORD[sk.cause]}`, kind: 'dark', x: p.x, y: p.y, room: 0, places: [{ x: p.x, y: p.y }, ...inIt] });
    }
  }
  // The roads: from seat to seat along the arm, in its dark lane; none through what nobody has charted. And the arms' names.
  if (kind === 'spiral') {
    let gap = 0;
    for (const trunk of sk.trunks) for (const run of trunk.runs) for (let i = 0; i + 1 < run.length; i += 1) {
      const [a, b] = [sk.seats[run[i]], sk.seats[run[i + 1]]];
      const [ra, rb] = [Math.hypot(a.x, a.z), Math.hypot(b.x, b.z)];
      let was: { x: number; y: number } | null = null;
      for (let n = 0; n <= 24; n += 1) {
        const out = ra + ((rb - ra) * n) / 24;
        const th = armAngle(sk.arms, trunk.arm, Math.max(1, out), 1) + MARKED.lane;
        const [x, z] = [out * Math.cos(th), out * Math.sin(th)];
        const p = sk.roughAt(x, 0, z) > 0.5 && out > inner ? null : see(x, 0, z);
        if (p !== null && was !== null) {
          const long = Math.hypot(p.x - was.x, p.y - was.y);
          for (; gap < long; gap += 2.4) {
            const [X, Y] = [was.x + ((p.x - was.x) * gap) / long, was.y + ((p.y - was.y) * gap) / long];
            put(sheet.rest, X, Y, gold, trunk.arm === sk.lead ? 1 : 0.8);
            lines.push(Math.round(X), Math.round(Y));
          }
          gap -= long;
        } else gap = 0;
        was = p;
      }
    }
    yield;
    const words = ['SECOND ARM', 'THIRD ARM', 'FOURTH ARM', 'FIFTH ARM'];
    let next = 0;
    sk.arms.each.forEach((each, k) => {
      const text = k === sk.lead ? 'LEAD ARM' : (words[next++] ?? 'OUTER ARM');
      // (Anywhere along it does: the first place there is room.)
      const places = [0.8, 0.7, 0.9, 0.6, 0.5].flatMap((part) => {
        const out = part * each.reach * r;
        const th = armAngle(sk.arms, k, out, 1);
        if (sk.roughAt(out * Math.cos(th), 0, out * Math.sin(th)) > 0.5) return [];
        const p = see(out * Math.cos(th), 0, out * Math.sin(th));
        return p === null ? [] : [{ x: p.x, y: p.y }];
      });
      if (places.length > 0) names.push({ id: `arm-${k}`, text, kind: 'arm', x: places[0].x, y: places[0].y, room: 1, places });
    });
  }
  // The ruler: a round number of light-years at the heart's distance, a tenth of the picture or a little more.
  const cell = Math.hypot(c.x, c.y, c.z) / c.focal * LY_PER_UNIT;
  const about = cell * w * 0.09;
  const ten = 10 ** Math.floor(Math.log10(about));
  const ly = [1, 2, 5, 10].map((n) => n * ten).find((n) => n >= about) ?? 10 * ten;
  const long = Math.round(ly / cell);
  const [x0, y0] = [Math.round(w * 0.71), Math.round(h * 0.9)];
  for (let x = 0; x < long; x += 1) for (let y = 0; y < 2; y += 1) put(sheet.rest, x0 + x, y0 + y, cream, 1);
  names.push({ id: 'ruler', text: lyText(ly), kind: 'ruler', x: x0, y: y0, room: 3 });
  sheet.says = { names, heart, lines };
}

/** Lays the map's dots into the picture (after everything else of the galaxy), and works at them while one waits. */
export function drawPostMap(asked: Asked, pixels: Uint32Array, palette: Palette, ground: number, still: boolean): void {
  if (!GALAXY_MAP.on) return;
  const post = AT.get(asked.galaxy);
  if (post === undefined) return;
  if (still && post.suns > 0) post.sheet ??= newSheet(pixels.length);
  const { sheet } = post;
  if (sheet === null) return;
  if (!sheet.done) {
    sheet.work ??= drawn(asked, sheet, palette);
    const until = performance.now() + WORK_MS;
    do sheet.done = sheet.work.next().done === true;
    while (!sheet.done && (still || performance.now() < until));
    if (!sheet.done) return;
  }
  if (post.suns <= 0) return;
  // The light steps back: toward the page, never darker than it.
  const [a, b] = [Math.round(256 * (1 - BACK.all * post.suns)), Math.round(256 * (1 - BACK.all * post.suns - (BACK.dark - BACK.all) * post.more))];
  const [grb, gg] = [ground & 0xff00ff, ground & 0xff00];
  const { dark } = sheet;
  for (let i = 0; i < pixels.length; i += 1) {
    const p = pixels[i];
    if (p === 0 || p === ground) continue;
    const k = dark[i] === 1 ? b : a;
    pixels[i] = (0xff000000 | ((((p & 0xff00ff) * k + grb * (256 - k)) >>> 8) & 0xff00ff) | ((((p & 0xff00) * k + gg * (256 - k)) >>> 8) & 0xff00)) >>> 0;
  }
  for (const [dots, share] of [[sheet.rest, post.more], [sheet.suns, post.suns]] as const) {
    if (share <= 0) continue;
    for (let n = 0; n < dots.at.length; n += 1) {
      const i = dots.at[n];
      pixels[i] = mix(pixels[i] === 0 ? ground : pixels[i], dots.ink[n], dots.much[n] * share);
    }
  }
}

/** The great sun a press is on: itself or its rings. -1: none, or no map. */
export function postSunAt(galaxy: StarState, x: number, y: number): number {
  const post = AT.get(galaxy);
  if (!GALAXY_MAP.on || post === undefined || post.suns <= 0 || post.sheet?.done !== true) return -1;
  let [best, gap] = [-1, MARKED.near + 1];
  for (const name of post.sheet.says.names) if (name.star !== undefined) {
    const d = Math.hypot(name.x - x, name.y - y);
    if (d < gap) [best, gap] = [name.star, d];
  }
  return best;
}

/** What the page is told: only when it changes. Undefined: nothing new. */
export function postSays(galaxy: StarState | null, shown: boolean, memory: { told: string }): PostSays | undefined {
  const post = galaxy === null ? undefined : AT.get(galaxy);
  const there = GALAXY_MAP.on && shown && post !== undefined && post.sheet?.done === true && post.suns > 0 && (post.stands > 0 || post.more >= 1);
  const says = !there || post?.sheet == null ? null : { ...post.sheet.says, all: post.more > 0 };
  const told = says === null ? '' : `${says.all ? 2 : 1}|${says.names.map((n) => `${n.id}${Math.round(n.x)},${Math.round(n.y)}`).join()}`;
  if (told === memory.told) return undefined;
  memory.told = told;
  return says ?? { names: [], heart: null };
}
