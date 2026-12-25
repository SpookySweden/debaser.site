/**
 * THE POSTS: the words of a galaxy's map, as the sky sends them, and where each goes: beside its own thing, off every other word and off the heart; where there is no room the lesser one stays away. Pure: the page
 * measures its own words (`PostNames.tsx`), a check or a film its own.
 */
export type PostName = {
  id: string; text: string; kind: 'sun' | 'heart' | 'arm' | 'dark' | 'ruler';
  /** The sun one sets off to with a click. */ star?: number;
  /** Where its thing is, and how far from it a word begins (cells). */ x: number; y: number; room: number;
  /** Other places that would do as well. */ places?: { x: number; y: number }[];
};
/** `lines`: the places of the map's roads and borders (x, y, x, y ...), for no word to lie on. `all`: the lesser words too. */
export type PostSays = { names: PostName[]; heart: { x: number; y: number; r: number } | null; lines?: number[]; all?: boolean };
export type Placed = { readonly name: PostName; /** Its top left corner and its size. */ readonly x: number; readonly y: number; readonly w: number; readonly h: number };

/** Which is asked first: the ruler has one place, the heart is what all the rest lies round, the suns are what one came for (the nearest first, as they are sent). */
const FIRST = ['ruler', 'heart', 'sun', 'dark', 'arm'] as const;
/** The room round a word that no other comes into (cells). */
const ROOM = { x: 5, y: 2 };
/** Beside it to the right, to the left, over it, under it, and at its corners. */
const SIDES: readonly (readonly [number, number])[] = [[1, 0], [-1, 0], [0, -1], [0, 1], [0.9, -0.9], [-0.9, -0.9], [0.9, 0.9], [-0.9, 0.9]];
/** All that have room, in cells. `size`: a word's own (cells), `w`, `h`: the picture's, `foot`: how much of its foot is not to be written on. */
export function placeNames(says: PostSays, size: (name: PostName) => { w: number; h: number }, w: number, h: number, foot = 0): Placed[] {
  const out: Placed[] = [];
  const { heart, lines = [] } = says;
  const things = says.names.filter((n) => n.kind === 'sun');
  const free = (x: number, y: number, a: number, b: number, own: PostName): boolean => {
    if (x < 1 || y < 1 || x + a > w - 1 || y + b > h - 1 - foot) return false;
    if (out.some((o) => x < o.x + o.w + ROOM.x && x + a + ROOM.x > o.x && y < o.y + o.h + ROOM.y && y + b + ROOM.y > o.y)) return false;
    // (Nor on a road or a border.)
    for (let n = 0; n < lines.length; n += 2) if (lines[n] > x - 1 && lines[n] < x + a + 1 && lines[n + 1] > y && lines[n + 1] < y + b) return false;
    // (Not on the heart, nor on a great sun and its rings.)
    const off = (cx: number, cy: number, r: number): boolean => Math.hypot(Math.max(x - cx, 0, cx - x - a), Math.max(y - cy, 0, cy - y - b)) >= r;
    if (heart !== null && !off(heart.x, heart.y, own.kind === 'heart' ? heart.r : heart.r * 0.9)) return false;
    return things.every((t) => t === own || off(t.x, t.y, 6));
  };
  const line = [...says.names].sort((p, q) => FIRST.indexOf(p.kind) - FIRST.indexOf(q.kind));
  for (const name of line) {
    const { w: a, h: b } = size(name);
    const places = name.places ?? [name];
    const sides = name.kind === 'ruler' ? ([[0, 0]] as const) : name.kind === 'arm' || name.kind === 'dark' ? ([[0, 0], ...SIDES] as const) : SIDES;
    let done = false;
    for (const at of places) {
      for (const [sx, sy] of sides) {
        const [x, y] = name.kind === 'ruler' ? [at.x, at.y - name.room - b] : [at.x + sx * (name.room + a / 2) - a / 2, at.y + sy * (name.room + b / 2) - b / 2];
        if (!free(x, y, a, b, name)) continue;
        out.push({ name, x, y, w: a, h: b });
        done = true;
        break;
      }
      if (done) break;
    }
  }
  return out;
}

/** The word a great sun's name sends the sky when it is clicked, then the sun's number. */
export const POST_ACTION = 'post:';
