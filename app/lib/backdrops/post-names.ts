/**
 * THE GALAXY'S MAP: the words of a galaxy's map, as the sky sends them, and where each goes: beside its own thing, off every other word and off the heart; where there is no room the lesser one stays away. Pure: the page
 * measures its own words (`PostNames.tsx`), a check or a film its own.
 */
export type PostName = {
  id: string; text: string; kind: 'sun' | 'heart' | 'arm' | 'dark' | 'ruler';
  /** The sun one sets off to with a click. */ star?: number;
  /** Where its thing is, and how far from it a word begins (cells). */ x: number; y: number; room: number;
  /** Other places that would do as well. */ places?: { x: number; y: number }[];
};
/** `lines`: the places of the map's roads and borders (x, y, x, y ...), for no word to lie on. `roads`: how many of the dots are roads'. `all`: the lesser words too. */
export type PostSays = { names: PostName[]; heart: { x: number; y: number; r: number } | null; lines?: number[]; roads?: number; all?: boolean };
export type Placed = { readonly name: PostName; /** Its top left corner and its size. */ readonly x: number; readonly y: number; readonly w: number; readonly h: number };

/** Which is asked first: the ruler has one place, the heart is what all the rest lies round, the suns are what one came for (the nearest first, as they are sent). */
const FIRST = ['ruler', 'heart', 'sun', 'dark', 'arm'] as const;
/** The room round a word that no other word comes into, in its own height; and none of the map's lines, rings or rulers. */
const ROOM = { x: 1, y: 0.4, line: 0.28 };
/** So many arms are named: the rest can be seen. */
const ARMS = 2;
/** Where round its thing a word is tried: beside it to the right, to the left, under it, over it, then between those; close by first, then a little farther off (in its own height). */
const SIDES: readonly (readonly [number, number])[] = [[1, 0], [-1, 0], [0, 1], [0, -1], [0.8, 0.7], [-0.8, 0.7], [0.8, -0.7], [-0.8, -0.7], [0.4, 1], [-0.4, 1], [0.4, -1], [-0.4, -1]];
const OFF = [0, 0.4, 0.9, 1.5] as const;
/** How high one line of a word is (`b`: all of it). */
const line1 = (name: PostName, b: number): number => b / name.text.split('\n').length;
/** How large the words are on the page (`--text-map-name`): their letters' height in cells, for a window of `w` cells of `cell` pixels; and a word of them, the site's face being 0.6 as wide as high. The sky goes by it to ring only suns whose names have room; the page measures. */
export const lettersOf = (w: number, cell: number): number => Math.max(20 / cell, 0.015 * w);
export function sizeOf(name: PostName, letters: number): { w: number; h: number } {
  const said = name.text.split('\n');
  return { w: Math.max(...said.map((t) => t.length)) * letters * 0.6, h: said.length * letters * 1.1 };
}
/** The lines' dots by the row they are in, kept while there are no more of them: a word asks only the rows it is in. */
const ROWS = new WeakMap<object, { many: number; rows: number[][] }>();
function rowsOf(lines: number[]): number[][] {
  const had = ROWS.get(lines);
  if (had !== undefined && had.many === lines.length) return had.rows;
  const rows: number[][] = [];
  for (let n = 0; n < lines.length; n += 2) (rows[lines[n + 1]] ??= []).push(lines[n]);
  ROWS.set(lines, { many: lines.length, rows });
  return rows;
}
const NO_LINES: number[] = [];
/** All that have room, in cells. `size`: a word's own (cells), `w`, `h`: the picture's, `foot`: how much of its foot is not to be written on, `kept`: what of the page's own stands over the sky (its corner words, its dock). */
export function placeNames(says: PostSays, size: (name: PostName) => { w: number; h: number }, w: number, h: number, foot = 0, kept: readonly { readonly x: number; readonly y: number; readonly w: number; readonly h: number }[] = []): Placed[] {
  const out: Placed[] = [];
  const { heart } = says;
  const rows = rowsOf(says.lines ?? NO_LINES);
  const things = says.names.filter((n) => n.kind === 'sun');
  const free = (x: number, y: number, a: number, b: number, own: PostName): boolean => {
    const [gx, gy, off1] = [ROOM.x * line1(own, b), ROOM.y * line1(own, b), ROOM.line * line1(own, b)];
    if (x < gx || y < gy || x + a > w - gx || y + b > h - gy - foot) return false;
    if ([...out, ...kept].some((o) => x < o.x + o.w + gx && x + a + gx > o.x && y < o.y + o.h + gy && y + b + gy > o.y)) return false;
    // (Nor on a road or a border.)
    for (let j = Math.max(0, Math.floor(y - off1)); j < y + b + off1; j += 1) for (const i of rows[j] ?? NO_LINES) if (i + 1 > x - off1 && i < x + a + off1) return false;
    // (Not on the heart, nor on a great sun and its rings.)
    const off = (cx: number, cy: number, r: number): boolean => Math.hypot(Math.max(x - cx, 0, cx - x - a), Math.max(y - cy, 0, cy - y - b)) >= r;
    const gone = (t: PostName): number => Math.hypot(Math.max(x - t.x, 0, t.x - x - a), Math.max(y - t.y, 0, t.y - y - b));
    if (heart !== null && !off(heart.x, heart.y, heart.r * 0.9)) return false;
    if (!things.every((t) => off(t.x, t.y, t.room - 1))) return false;
    // (And a sun's name is nearer its own sun than any other, by a good bit.)
    return own.kind !== 'sun' || things.every((t) => t === own || gone(t) > gone(own) + line1(own, b) * 0.8);
  };
  // (A road or a border between a sun and its name, and nobody knows whose it is: then the sun is not named there.)
  const straight = (n: PostName, x: number, y: number, a: number, b: number): boolean => {
    const [tx, ty] = [Math.max(x, Math.min(x + a, n.x)), Math.max(y, Math.min(y + b, n.y))];
    const long = Math.hypot(tx - n.x, ty - n.y);
    for (let d = n.room - 1; d < long; d += 1) {
      const [px, py] = [n.x + ((tx - n.x) * d) / long, n.y + ((ty - n.y) * d) / long];
      for (let j = Math.max(0, Math.floor(py - 2)); j <= py + 2; j += 1) for (const i of rows[j] ?? NO_LINES) if (Math.abs(i + 0.5 - px) < 2 && Math.abs(j + 0.5 - py) < 2) return false;
    }
    return true;
  };
  let arms = 0;
  const line = [...says.names].sort((p, q) => FIRST.indexOf(p.kind) - FIRST.indexOf(q.kind));
  for (const name of line) {
    const { w: a, h: b } = size(name);
    const places = name.places ?? [name];
    const put = (x: number, y: number): boolean => {
      if (!free(x, y, a, b, name) || (name.kind === 'sun' && !straight(name, x, y, a, b))) return false;
      out.push({ name, x, y, w: a, h: b });
      return true;
    };
    const at = (p: { x: number; y: number }): boolean => {
      if (name.kind === 'ruler') return put(p.x, p.y - name.room - b);
      if ((name.kind === 'arm' || name.kind === 'dark') && put(p.x - a / 2, p.y - b / 2)) return true;
      // (What nobody has charted has its name in it or not at all.)
      if (name.kind === 'dark') return false;
      // (And an arm's stays close by it.)
      if (name.kind === 'heart') return put(p.x - a / 2, p.y + name.room);
      return (name.kind === 'arm' ? OFF.slice(0, 2) : OFF).some((far) => SIDES.some(([sx, sy]) => {
        const room = name.room + far * line1(name, b);
        return put(p.x + sx * (room + a / 2) - a / 2, p.y + sy * (room + b / 2) - b / 2);
      }));
    };
    if (name.kind === 'arm' && arms >= ARMS) continue;
    if (places.some(at)) {
      if (name.kind === 'arm') arms += 1;
    }
  }
  return out;
}

/** The word a great sun's name sends the sky when it is clicked, then the sun's number. */
export const POST_ACTION = 'post:';
/** `?galaxymap=1`: the map for this tab, told to the sky so. */
export const mapAsked = (search: string): boolean => new URLSearchParams(search).get('galaxymap') === '1';
export const MAP_ON = 'post-map-on';
/** `?chart=1`: the map with the chart on it (`cyclical/chart.ts`): its lanes drawn, and its words said on a hover and in the corner. Told to the sky before MAP_ON. */
export const chartAsked = (search: string): boolean => new URLSearchParams(search).get('chart') === '1';
export const CHART_ON = 'post-chart-on';
