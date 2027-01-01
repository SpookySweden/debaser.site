import { DOTS, NUMBERS, PATCH, PATCHES, type ClothIndex, type StarTile, type Tile } from './cloth-file';
import type { ClothView } from './cloth-hand';
import { aboutWeights, BAYER, DEEP, depthOf, EVERY, FARTHEST, FIRST, GROUND, HIDDEN, inkScale, levelsNow, NEAREST, SCALE, SHINE, STAR_INKS, STEPS, SWAP, THICK, TONES } from './cloth-laws';
import { PART } from './cloth-sight';

/**
 * THE APPROACH, laid by the graphics card (WebGL2, in the worker, on a canvas nobody sees or the one on the page). The film's own
 * sums (Temp/WAY-IN/fall.py, look.py), each piece of cloth as `lay2` of Temp/WEB-LIVE/cloth.c lays it: what is broad as two flat
 * halves, what is thinner than a square as a line, what is smaller than one as a point, so that no thread is lost between two
 * cells. In turn:
 *   places  every dot in sight: where it stands on the picture, how far off, how much of it is there
 *   cover   how thick the cloth lies in each step of distance, and from that what comes through to each
 *   lay     the cloth, each piece times what comes through to it: matter, its speed, its speed squared and heat, added up in 16-bit numbers
 *   cells   of each cell how much, how hot, how bright the ground about it; the inks; the galaxies
 * (The film lays nine squares a cell and runs them together afterwards. Here each piece is dealt to the cells at once, by the same sums.)
 */
export const SQUARES = 3;
/** A cell of the cover is so many cells of the picture wide. */
const COARSER = 2;
/** The cover's steps lie three to a layer (and the next layer's first once more, so that one look reads two steps), the layers side by side. */
const LAYERS = STEPS / 3;
const LAYERS_ACROSS = 5;
/** Tiles side by side in the store. */
const SLOTS_ACROSS = 31;
/** Pieces a side of the patches that are laid, the largest first. */
const SIDES = [PATCH, 8, 4, 2];
/** The cover is so much coarser than the picture that every fourth dot of a patch will do for it. */
const EVERY_COVER = 4;
/** Numbers a part of a block carries to the card. */
const EACH = 14;

const f = (x: number) => (Number.isInteger(x) ? `${x}.0` : String(x));
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp isampler2D;
`;
const ALL = `${HEAD}
const float FIRST = ${f(FIRST)}, LOG_EVERY = ${f(Math.log(EVERY))}, LAST = ${f(STEPS - 1.001)};
float ease(float x) { return x * x * (3.0 - 2.0 * x); }
float stepOf(float dist) { return log(max(dist, FIRST) / FIRST) / LOG_EVERY; }
float farOf(float z) { return FIRST * exp(z * LOG_EVERY); }
`;
const THROUGH = `
uniform sampler2D through; uniform ivec2 thick;
float comes(float z, vec2 cell) {
  z = clamp(z, 0.0, LAST); int i = int(z); int l = i / 3; int c = i - 3 * l;
  ivec2 at = clamp(ivec2(cell), ivec2(0), thick - 1);
  vec4 t = texelFetch(through, ivec2(l % ${LAYERS_ACROSS}, l / ${LAYERS_ACROSS}) * thick + at, 0);
  return mix(t[c], t[c + 1], z - float(i));
}`;

const PLACES_V = `${ALL}
layout(location = 0) in vec4 a; layout(location = 1) in vec4 b; layout(location = 2) in vec4 c; layout(location = 3) in vec2 e;
uniform vec2 store;
flat out vec4 fa; flat out vec4 fb; flat out vec2 fe;
void main() {
  fa = a; fb = b; fe = e;
  float n = c.w + 1.0;
  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  gl_Position = vec4((a.xy + corner * n) / store * 2.0 - 1.0, 0.0, 1.0);
}`;
const PLACES_F = `${ALL}
flat in vec4 fa; flat in vec4 fb; flat in vec2 fe;
uniform isampler2D own; uniform isampler2D coarser;
uniform mat3 turn; uniform vec4 levels[15]; uniform vec4 lens; /* lens, depth, wide, one cell in squares */ uniform vec2 middle; uniform float squares;
out vec4 place;
const float LOG4 = ${f(Math.log(4))};
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy); vec2 off = gl_FragCoord.xy - 0.5 - fa.xy;
  int l = int(fe.x) * 3; vec4 A = levels[l], B = levels[l + 1], C = levels[l + 2];
  float stride = fe.y, row = min(fa.z + off.y * stride, A.x - 1.0), col = min(fa.w + off.x * stride, A.y - 1.0), row1 = min(row + stride, A.x - 1.0), col1 = min(col + stride, A.y - 1.0);
  vec3 to = fb.xyz + turn * vec3(texelFetch(own, p, 0).xyz) * fb.w, from = fb.xyz + turn * vec3(texelFetch(coarser, p, 0).xyz) * fb.w;
  float d = lens.y - log(max(length(from), ${f(NEAREST)}) / lens.x) / LOG4, glide = ease(clamp((d - B.x) / (B.y - B.x), 0.0, 1.0)), there = clamp((d - B.x) / ${f(SWAP)}, 0.0, 1.0);
  float gone = clamp((lens.y - log(max(length(to), ${f(NEAREST)}) / lens.x) / LOG4 - B.z) / ${f(SWAP)}, 0.0, 1.0);
  vec3 e = mix(from, to, glide); float dist = length(e), near = lens.x / max(e.z, 0.02);
  float lit = clamp(dist / ${f(NEAREST)} - 1.0, 0.0, 1.0) * clamp((${f(FARTHEST)} - dist) / 2.0, 0.0, 1.0);
  float x = ${f((Math.PI / 3) * DEEP / THICK / DEEP)} * abs(row + 0.5 - A.x / 2.0) * A.z / (max(dist / lens.x, 1.0) * lens.z);
  float y0 = (row - (A.x - 1.0) / 2.0) * A.z, y1 = (row1 - (A.x - 1.0) / 2.0) * A.z, x0 = (col - (A.y - 1.0) / 2.0) * A.z, x1 = (col1 - (A.y - 1.0) / 2.0) * A.z;
  float under = y1 > y0 && x1 > x0 ? max(0.0, min(y1, C.y) - max(y0, -C.y)) / (y1 - y0) * max(0.0, min(x1, C.x) - max(x0, -C.x)) / (x1 - x0) : 0.0;
  float here = sqrt((1.0 + x * x) / (1.0 + x * x / ${f(DEEP * DEEP)})) * lit * near * near * (row1 - row) * (col1 - col) * (1.0 - under * gone) * there * A.w;
  // (Beside or behind the eye: no piece with such a corner can be laid.)
  float z = e.z < 0.3 * dist ? -1.0 : floor(min(stepOf(dist), 60.0) * 256.0) * 256.0 + floor(glide * 255.0 + 0.5);
  place = vec4(e.xy * near * squares + middle, z, here);
}`;

/** So many pieces a side are laid by one triangle where they are small: corners are what a small card spends its time on there. Where a patch's pieces are longer than `BROAD` cells each has its own, or every cell would be asked of all four. */
const GROUP = 2;
const BROAD = 2;
/** One triangle's pieces of cloth, each between four dots, as a card lays them. `COVER`: one piece, only how thick, into its step of distance. */
const piece = (cover: boolean, g: number) => {
  return `${ALL}
/* how soft a piece's edge is, as a spread (the film's own square to either side would be .0185; but at half its fineness a piece is already a little too straight and wide, and .005 is nearest to its picture); and up to which length a piece is small, in cells */
const float SOFT = ${cover ? '0.01' : '0.005'}, SMALL = ${cover ? '1.0' : '0.8'};
layout(location = 0) in vec4 a; layout(location = 1) in vec4 b; layout(location = 2) in vec4 c;
uniform sampler2D places; uniform int side; uniform int every; uniform vec2 size;
flat out vec4 ends[${g * g}]; flat out vec4 ends2[${g * g}]; flat out vec4 what[${g * g}]; flat out vec4 kinds; flat out vec4 spreads;
uniform float scale;
${cover ? `flat out ivec2 tile; flat out float dense; uniform ivec2 thick;` : `uniform isampler2D own; uniform isampler2D coarser; uniform isampler2D speeds; uniform isampler2D coarserSpeeds; uniform vec2 steps; uniform float lens; ${THROUGH}`}
/* The room all of them take, in cells. */
vec2 from = vec2(1e9), to = vec2(-1e9);
void room(vec2 low, vec2 high) { from = min(from, low); to = max(to, high); }
void one(int k, ivec2 p, vec4 A, vec4 B, vec4 D, vec4 E) {
  ends[k] = vec4(0.0); ends2[k] = vec4(0.0); what[k] = vec4(0.0); kinds[k] = 1.0; spreads[k] = 1.0;
  if (A.w <= 0.0 || min(min(A.z, B.z), min(D.z, E.z)) < 0.0) return;
  vec2 pa = A.xy * scale, pb = B.xy * scale, pd = D.xy * scale, pe = E.xy * scale, low = min(min(pa, pb), min(pd, pe)), high = max(max(pa, pb), max(pd, pe));
  if (high.x < 0.0 || high.y < 0.0 || low.x >= size.x || low.y >= size.y) return;
  vec4 zs = floor(vec4(A.z, B.z, D.z, E.z) / 256.0) / 256.0; float z = clamp((zs.x + zs.y + zs.z + zs.w) * 0.25, 0.0, LAST); vec2 mid = (pa + pb + pd + pe) * 0.25;
  vec2 ab = pb - pa, de = pe - pd, ad = pd - pa, be = pe - pb; float long2 = max(max(dot(ab, ab), dot(de, de)), max(dot(ad, ad), dot(be, be))), L = sqrt(long2), much = A.w * c.z * scale * scale * float(every * every), dealt = 0.0;
${cover ? `
  int i = int(z), l = i / 3, at = i - 3 * l; float fz = z - float(i); tile = ivec2(l % ${LAYERS_ACROSS}, l / ${LAYERS_ACROSS}) * thick;
  what[k][at] = 1.0 - fz; what[k][at + 1] = fz;`
: `
  float t = comes(z, mid / size * vec2(thick)); if (L < 10.0 && t * much / (0.1 + long2) < ${HIDDEN}) return;
  float left = min(1.0, lens / farOf(zs.x)); much *= left * left * t;
  float glide = (A.z - floor(A.z / 256.0) * 256.0) / 255.0; ivec4 q = texelFetch(own, p, 0), r = texelFetch(coarser, p, 0);
  vec3 v = mix(vec3(texelFetch(coarserSpeeds, p, 0).xyz), vec3(texelFetch(speeds, p, 0).xyz), glide) * steps.x; vec2 h = vec2(r.w, q.w) * steps.y; h *= h;
  // (Two of the speed's three numbers stand for all three, by half as much again: so a cell's sums are four numbers and fit in eight bytes. A small card is as quick as it has few of them to add up.)
  what[k] = vec4(0.0, v.xy, 1.5 * dot(v.xy, v.xy) + mix(h.x, h.y, glide));`}
  float s1 = 0.5 * abs(ab.x * ad.y - ab.y * ad.x), s2 = 0.5 * abs(be.x * de.y - be.y * de.x), s = s1 + s2;
  // Small, or thin: no card's triangle would be sure to meet a square. So it is spread by how much room it takes (h: see upTo), its matter dealt whole.
  if (L <= SMALL) { vec2 h = sqrt(3.0 * (SOFT + (ab * ab + ad * ad) / 12.0)); ends[k] = vec4(mid, h); dealt = much; room(mid - h - 0.5, mid + h + 0.5); }
  else if (s < L * 1.2) {
    // Thin: a line down its longer way, its matter dealt evenly along it.
    vec2 g, n; if (dot(ab, ab) + dot(de, de) >= dot(ad, ad) + dot(be, be)) { g = (pa + pd) * 0.5; n = (pb + pe) * 0.5; } else { g = (pa + pb) * 0.5; n = (pd + pe) * 0.5; }
    vec2 run = n - g; bool lying = abs(run.x) >= abs(run.y); if (!lying) { g = g.yx; n = n.yx; } if (n.x < g.x) { vec2 m = g; g = n; n = m; }
    float w = max(n.x - g.x, 0.25), slope = (n.y - g.y) / w, wide = s / w, h = sqrt(3.0 * (SOFT + (slope * slope + wide * wide * 0.6) / 12.0));
    kinds[k] = lying ? 2.0 : 3.0; ends[k] = vec4(g, n); dealt = much / w; spreads[k] = h;
    vec2 one = vec2(g.x - 0.5, min(g.y, n.y) - 0.5 * abs(slope) - h - 0.5), two = vec2(g.x + w + 0.5, max(g.y, n.y) + 0.5 * abs(slope) + h + 0.5); if (lying) room(one, two); else room(one.yx, two.yx);
  } else {
    // Broad: two flat halves, a b d and e b d, each with its own thickness. A half without room gives its matter to the other.
    bool one = s1 > 0.1, two = s2 > 0.1; float half1 = two ? (one ? 0.5 : 0.0) : 1.0; kinds[k] = 0.0; dealt = much * half1 / max(s1, 0.1); spreads[k] = much * (1.0 - half1) / max(s2, 0.1);
    ends[k] = vec4(pa, pb); ends2[k] = vec4(pd, pe); room(low, high);
  }
  ${cover ? 'dense = dealt;' : 'what[k].x = dealt;'}
}
void main() {
  kinds = vec4(1.0); spreads = vec4(1.0); ${cover ? 'tile = ivec2(0); dense = 0.0;' : ''}
  // (One triangle, large enough to hold the room its pieces' matter may reach.)
  int group = gl_VertexID / 3, corner = gl_VertexID - 3 * group; ivec2 p = ivec2(a.xy) + ivec2(group % side, group / side) * every * ${g};
  ${g === 1 ? 'one(0, p, texelFetch(places, p, 0), texelFetch(places, p + ivec2(every, 0), 0), texelFetch(places, p + ivec2(0, every), 0), texelFetch(places, p + ivec2(every), 0));' : `
  vec4 P0 = texelFetch(places, p, 0), P1 = texelFetch(places, p + ivec2(1, 0), 0), P2 = texelFetch(places, p + ivec2(2, 0), 0), P3 = texelFetch(places, p + ivec2(0, 1), 0), P4 = texelFetch(places, p + ivec2(1, 1), 0),
    P5 = texelFetch(places, p + ivec2(2, 1), 0), P6 = texelFetch(places, p + ivec2(0, 2), 0), P7 = texelFetch(places, p + ivec2(1, 2), 0), P8 = texelFetch(places, p + ivec2(2, 2), 0);
  one(0, p, P0, P1, P3, P4); one(1, p + ivec2(1, 0), P1, P2, P4, P5); one(2, p + ivec2(0, 1), P3, P4, P6, P7); one(3, p + ivec2(1, 1), P4, P5, P7, P8);`}
  if (to.x < from.x) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  vec2 at = mix(from, to, vec2(corner == 1 ? 2.0 : 0.0, corner == 2 ? 2.0 : 0.0));
  gl_Position = vec4(${cover ? `(at + vec2(tile)) / (size * vec2(${LAYERS_ACROSS}.0, ${f(LAYERS / LAYERS_ACROSS)}))` : 'at / size'} * 2.0 - 1.0, 0.0, 1.0);
}`;
};
/** How much of a piece one square gets. `upTo`: how much of something spread `h` to either side lies before x (its spread that of the piece's own width, slope and softness together). Squares side by side share it out to the last grain. */
const pieceShare = `
float upTo(float x, float h) { return clamp(0.5 + 0.5 * x / h, 0.0, 1.0); }
float one(float x, float h) { return upTo(x + 0.5, h) - upTo(x - 0.5, h); }
float side(vec2 p, vec2 a, vec2 b) { return (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x); }
bool within(vec2 p, vec2 a, vec2 b, vec2 c) { float x = side(p, a, b), y = side(p, b, c), z = side(p, c, a); return (x >= 0.0 && y >= 0.0 && z >= 0.0) || (x < 0.0 && y < 0.0 && z < 0.0); }
float share(vec2 p, float kind, float dense, float spread, vec4 ends, vec4 ends2) {
  if (dense + (kind < 0.5 ? spread : 0.0) <= 0.0) return 0.0;
  if (kind < 0.5) return (within(p, ends.xy, ends.zw, ends2.xy) ? dense : 0.0) + (within(p, ends2.zw, ends.zw, ends2.xy) ? spread : 0.0);
  if (kind < 1.5) return dense * one(p.x - ends.x, ends.z) * one(p.y - ends.y, ends.w);
  if (kind > 2.5) p = p.yx;
  float v = ends.y + (p.x - ends.x) / max(ends.z - ends.x, 0.25) * (ends.w - ends.y);
  return dense * one(p.y - v, spread) * max(0.0, min(p.x + 0.5, max(ends.z, ends.x + 0.25)) - max(p.x - 0.5, ends.x));
}`;
const COVER_F = `${HEAD}
flat in vec4 ends[1]; flat in vec4 ends2[1]; flat in vec4 what[1]; flat in vec4 kinds; flat in vec4 spreads; flat in ivec2 tile; flat in float dense; uniform ivec2 thick; out vec4 into;
${pieceShare}
void main() { ivec2 at = ivec2(gl_FragCoord.xy) - tile; if (at.x < 0 || at.y < 0 || at.x >= thick.x || at.y >= thick.y) discard; into = what[0] * share(gl_FragCoord.xy - vec2(tile), kinds.x, dense, spreads.x, ends[0], ends2[0]); }`;
const layFill = (g: number) => `${HEAD}
flat in vec4 ends[${g * g}]; flat in vec4 ends2[${g * g}]; flat in vec4 what[${g * g}]; flat in vec4 kinds; flat in vec4 spreads; out vec4 matter;
${pieceShare}
void main() { matter = vec4(0.0); ${[0, 1, 2, 3].slice(0, g * g).map((k) => `matter += vec4(1.0, what[${k}].yzw) * share(gl_FragCoord.xy, kinds[${k}], what[${k}].x, spreads[${k}], ends[${k}], ends2[${k}]);`).join(' ')} }`;

const WHOLE_V = `${HEAD} void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4.0 - 1.0, 0.0, 1.0); }`;
/** A thread's own gas: three cells of the cover a side, run together. */
const SHEATH_F = `${HEAD} uniform sampler2D gas; uniform ivec2 thick; out vec4 into;
void main() { ivec2 p = ivec2(gl_FragCoord.xy), tile = p / thick * thick; p -= tile; vec4 s = vec4(0.0); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) s += texelFetch(gas, tile + clamp(p + ivec2(x, y), ivec2(0), thick - 1), 0); into = s / 9.0; }`;
/** What comes through to a step: all that lies nearer, but for its own and the one before (a thread covers neither itself nor its bundle). */
const THROUGH_F = `${HEAD} uniform sampler2D gas; uniform ivec2 thick; out vec4 into;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy), tile = p / thick; int l = tile.y * ${LAYERS_ACROSS} + tile.x; p -= tile * thick;
  // Steps up to 3l - 2, - 1, 0, 1 lie before the four of this layer.
  float sum = 0.0; vec4 was = vec4(0.0), now = vec4(0.0), before = vec4(0.0);
  for (int i = 0; i <= l; i++) { before = was; was = now; now = texelFetch(gas, ivec2(i % ${LAYERS_ACROSS}, i / ${LAYERS_ACROSS}) * thick + p, 0); if (i < l) sum += now.x + now.y + now.z + (i > 0 ? was.w : 0.0); }
  vec4 upTo = vec4(sum - (l > 0 ? was.z : 0.0), sum, sum + now.x + (l > 0 ? was.w : 0.0), 0.0); upTo.w = upTo.z + now.y; into = exp(-max(upTo, 0.0));
}`;
const CELLS_F = `${HEAD} uniform sampler2D matter; out vec4 into;
void main() { vec4 m = texelFetch(matter, ivec2(gl_FragCoord.xy), 0); float w = m.x + 1e-9; vec2 v = m.yz / w; into = vec4(m.x, log2(max(0.0, m.w / w - 1.5 * dot(v, v)) + 1e-12), 0.0, 1.0); }`;
const ABOUT_F = `${HEAD} uniform sampler2D cells; uniform ivec2 along; uniform ivec2 size; uniform float weights[16]; uniform int reach; out vec4 into;
void main() { ivec2 p = ivec2(gl_FragCoord.xy); vec4 own = texelFetch(cells, p, 0); float s = 0.0; for (int k = -reach; k <= reach; k++) { vec4 q = texelFetch(cells, clamp(p + along * k, ivec2(0), size - 1), 0); s += weights[abs(k)] * (along.x == 1 ? q.x : q.z); } into = vec4(own.xy, s, 1.0); }`;
const INK_F = `${HEAD} uniform sampler2D cells; uniform float ink[5]; out vec4 into;
const vec3 SCALE[7] = vec3[7](${SCALE.map((c) => `vec3(${c.map((v) => f(v)).join(', ')})`).join(', ')});
const float BAYER[16] = float[16](${BAYER.map(f).join(', ')});
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy); vec3 q = texelFetch(cells, p, 0).xyz; float l = log2(q.x + 0.02), ab = log2(q.z + 0.02);
  float t = clamp((l - ink[0]) / (ink[1] - ink[0]), 0.0, 1.0) * ink[2], fine = clamp((l - ab) / 3.2, 0.0, 1.0), warm = clamp((q.y - ink[3]) / (ink[4] - ink[3]), 0.0, 1.0);
  float a = clamp(0.2 * warm + 0.9 * pow(t, 1.55), 0.0, 1.0) * 6.0; int i = min(5, int(a)); vec3 col = mix(SCALE[i], SCALE[i + 1], a - float(i));
  float part = min(1.0, 0.055 + 1.02 * pow(t, 1.6) + 0.3 * fine * (1.0 - t)); part = clamp(floor(part * ${f(TONES)} + BAYER[(p.y & 3) * 4 + (p.x & 3)]) / ${f(TONES)}, 0.0, 1.0);
  vec3 ground = vec3(${GROUND.map(f).join(', ')}); into = vec4(floor(ground + (col - ground) * part + 0.5) / 255.0, 1.0);
}`;
const STARS_V = `${ALL}
layout(location = 0) in ivec3 to; layout(location = 1) in ivec3 from; layout(location = 2) in vec4 its; /* root of its luck, what it has left, its number, whether it lies under the finer cloth (in 65535ths) */
uniform vec4 middle; uniform mat3 turn; uniform vec4 lens; uniform vec4 comes; /* from, to, the next's from; how much of the tile has come in */ uniform vec2 size; ${THROUGH}
flat out vec4 ink;
const float LOG4 = ${f(Math.log(4))};
const vec3 INKS[4] = vec3[4](${STAR_INKS.map((c) => `vec3(${c.map((v) => f(v)).join(', ')})`).join(', ')});
void main() {
  /* (Without a size of its own a point is no cell at all on Windows.) */ gl_PointSize = 1.0; ink = vec4(0.0); gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  vec3 T = middle.xyz + turn * vec3(to) * middle.w, F = middle.xyz + turn * vec3(from) * middle.w;
  float d = lens.y - log(max(length(F), ${f(NEAREST)}) / lens.x) / LOG4; if (d <= max(3.0, comes.x)) return;
  float glide = ease(clamp((d - comes.x) / (comes.y - comes.x), 0.0, 1.0)), gone = ease(clamp((lens.y - log(max(length(T), ${f(NEAREST)}) / lens.x) / LOG4 - comes.z) / 0.5, 0.0, 1.0));
  vec3 e = mix(F, T, glide); float dist = length(e); if (e.z <= 0.3 * dist) return;
  float near = lens.x / max(e.z, 0.02), left = min(1.0, lens.x / dist), lit = clamp(dist / ${f(NEAREST)} - 1.0, 0.0, 1.0) * clamp((${f(FARTHEST)} - dist) / 2.0, 0.0, 1.0);
  lit *= clamp((1.0 - its.z) * 8.0 + 0.5, 0.0, 1.0) * glide * (1.0 - step(0.00001, its.w) * gone) * min(${f(SHINE)}, pow(16.0, d - 4.0)) * ease(clamp(d - 3.0, 0.0, 1.0)) * left * left * comes.w;
  vec2 at = floor(e.xy * near * size.x + size * 0.5); if (lit <= 0.0 || at.x < 0.0 || at.y < 0.0 || at.x >= size.x || at.y >= size.y) return;
  lit = min(1.0, 0.055 * pow(max(its.x, 0.0001), -1.6)) * lit * comes(stepOf(dist), (at + 0.5) / size * vec2(thick)); if (lit < 0.0015) return;
  float old = 1.0 - clamp(its.y / 0.9, 0.0, 1.0); vec3 c = old < 0.35 ? mix(INKS[0], INKS[1], old / 0.35) : old < 0.7 ? mix(INKS[1], INKS[2], (old - 0.35) / 0.35) : mix(INKS[2], INKS[3], (old - 0.7) / 0.3);
  ink = vec4(c / 255.0 * lit, 0.4 * lit); gl_Position = vec4((at + 0.5) / size * 2.0 - 1.0, 0.0, 1.0);
}`.replace('uniform vec4 comes;', 'uniform vec4 range;').replace(/comes\.([xyzw])/g, 'range.$1');
const STARS_F = `${HEAD} flat in vec4 ink; out vec4 into; void main() { into = ink; }`;
const SHOW_F = `${HEAD} uniform sampler2D picture; uniform float high; out vec4 into; void main() { into = vec4(texelFetch(picture, ivec2(gl_FragCoord.x, high - gl_FragCoord.y), 0).rgb, 1.0); }`;

type Program = { id: WebGLProgram; at: (name: string) => WebGLUniformLocation | null };
type Picture = { id: WebGLTexture; w: number; h: number };
type Galaxies = { array: WebGLVertexArrayObject; buffer: WebGLBuffer; count: number; mid: [number, number, number]; step: number; level: number };
/** A tile of galaxies: its name, how many of them (the brightest first), and how much of it has come in (0 to 1). */
export type Shown = readonly [name: string, many: number, here: number];
export type CardSaid = { parts: number; pieces: number; galaxies: number };

export class ClothCard {
  private readonly gl: WebGL2RenderingContext;
  private readonly programs = new Map<string, Program>();
  private readonly partsBuffer: WebGLBuffer;
  private readonly partsArray: WebGLVertexArrayObject;
  private readonly none: WebGLVertexArrayObject;
  private readonly frames = new Map<string, WebGLFramebuffer>();
  private store: { slots: number; across: number; down: number; own: Picture; coarser: Picture; speeds: Picture; coarserSpeeds: Picture; places: Picture } | null = null;
  private sized: { cells: number; high: number; gas: Picture; sheath: Picture; through: Picture; matter: Picture; cellsA: Picture; cellsB: Picture; cellsC: Picture; picture: Picture; about: number[] } | null = null;
  private carry = new Float32Array(4096 * EACH);
  /** Of each part: whether its pieces are broad (`BROAD`). */
  private wide = new Uint8Array(4096);
  private readonly galaxies = new Map<string, Galaxies>();
  /** Asked for by a bench: what each step took, in ms (the card is waited for after each, so the whole is a little dearer). */
  steps: [string, number][] | null = null;
  private since = 0;
  /** What each picture took the card, in ms, where the browser tells (`timed` switches it on). */
  timed = false;
  readonly took: number[] = [];
  private clock: { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number } | null | undefined;
  private readonly asked: WebGLQuery[] = [];

  /** Throws where there is no card good enough: WebGL2, and drawing into 32-bit pictures. */
  constructor(private readonly canvas: OffscreenCanvas | HTMLCanvasElement, private readonly index: ClothIndex) {
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, desynchronized: false, powerPreference: 'high-performance', preserveDrawingBuffer: false }) as WebGL2RenderingContext | null;
    if (gl === null) throw new Error('no WebGL2');
    if (gl.getExtension('EXT_color_buffer_float') === null) throw new Error('no drawing into 32-bit pictures');
    if (gl.getParameter(gl.MAX_TEXTURE_SIZE) < SLOTS_ACROSS * DOTS) throw new Error('its pictures are too small');
    this.gl = gl;
    const buffer = () => { const b = gl.createBuffer(); if (b === null) throw new Error('the card gives no room'); return b; };
    const array = () => { const b = gl.createVertexArray(); if (b === null) throw new Error('the card gives no room'); return b; };
    this.none = array();
    this.partsArray = array();
    this.partsBuffer = buffer();
    gl.bindVertexArray(this.partsArray);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.partsBuffer);
    for (const [n, size] of [[0, 4], [1, 4], [2, 4], [3, 2]] as const) { gl.enableVertexAttribArray(n); gl.vertexAttribDivisor(n, 1); gl.vertexAttribPointer(n, size, gl.FLOAT, false, EACH * 4, n * 16); }
    // (What is the same all over a triangle is by WebGL's rule what its last corner says. Windows' cards go by the first, and a browser there mends that
    // with a step that made every piece many times dearer on a small card. Here all three say the same, so: the first, where one may choose.)
    const choose = gl.getExtension('WEBGL_provoking_vertex') as { provokingVertexWEBGL(mode: number): void; FIRST_VERTEX_CONVENTION_WEBGL: number } | null;
    choose?.provokingVertexWEBGL(choose.FIRST_VERTEX_CONVENTION_WEBGL);
    gl.bindVertexArray(this.none);
    for (const [name, v, p] of [['places', PLACES_V, PLACES_F], ['cover', piece(true, 1), COVER_F], ['lay', piece(false, 1), layFill(1)], ['layFour', piece(false, GROUP), layFill(GROUP)], ['sheath', WHOLE_V, SHEATH_F], ['through', WHOLE_V, THROUGH_F], ['cells', WHOLE_V, CELLS_F], ['about', WHOLE_V, ABOUT_F], ['ink', WHOLE_V, INK_F], ['stars', STARS_V, STARS_F], ['show', WHOLE_V, SHOW_F]]) this.programs.set(name, this.program(name, v, p));
  }

  private program(name: string, vertex: string, fragment: string): Program {
    const gl = this.gl;
    const id = gl.createProgram();
    for (const [type, text] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const shader = gl.createShader(type);
      if (shader === null) throw new Error('the card takes no program');
      gl.shaderSource(shader, text);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(`${name}: ${gl.getShaderInfoLog(shader)}`);
      gl.attachShader(id, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(id);
    if (!gl.getProgramParameter(id, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(`${name}: ${gl.getProgramInfoLog(id)}`);
    const known = new Map<string, WebGLUniformLocation | null>();
    return { id, at: (n) => { if (!known.has(n)) known.set(n, gl.getUniformLocation(id, n)); return known.get(n) ?? null; } };
  }

  private picture(w: number, h: number, kind: number): Picture {
    const gl = this.gl;
    const id = gl.createTexture();
    if (id === null) throw new Error('the card gives no room');
    gl.bindTexture(gl.TEXTURE_2D, id);
    gl.texStorage2D(gl.TEXTURE_2D, 1, kind, w, h);
    for (const [what, how] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, what, how);
    return { id, w, h };
  }

  /** Room for so many tiles; what lay there before is gone. Says how many there are now. */
  room(tiles: number): number {
    const gl = this.gl;
    const most = Math.floor(Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), 4096) / DOTS);
    const down = Math.min(most, Math.ceil(tiles / SLOTS_ACROSS));
    if (this.store) for (const p of [this.store.own, this.store.coarser, this.store.speeds, this.store.coarserSpeeds, this.store.places]) gl.deleteTexture(p.id);
    const w = SLOTS_ACROSS * DOTS;
    const h = down * DOTS;
    const ints = () => this.picture(w, h, gl.RGBA16I);
    this.store = { slots: SLOTS_ACROSS * down, across: SLOTS_ACROSS, down, own: ints(), coarser: ints(), speeds: this.picture(w, h, gl.RGBA8I), coarserSpeeds: this.picture(w, h, gl.RGBA8I), places: this.picture(w, h, gl.RGBA32F) };
    this.frames.forEach((frame) => gl.deleteFramebuffer(frame));
    this.frames.clear();
    return this.store.slots;
  }

  /** A tile into its place. */
  put(slot: number, tile: Tile): void {
    const s = this.store;
    if (s === null) return;
    const gl = this.gl;
    const many = DOTS * DOTS;
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    [s.own, s.speeds, s.coarser, s.coarserSpeeds].forEach((into, part) => {
      // (Speeds are at most some forty steps: a byte each.)
      const small = part % 2 === 1;
      const four = small ? this.fourSmall : this.four;
      for (let n = 0, from = part * 4, to = 0; n < many; n += 1, from += NUMBERS, to += 4) { four[to] = tile.numbers[from]; four[to + 1] = tile.numbers[from + 1]; four[to + 2] = tile.numbers[from + 2]; four[to + 3] = tile.numbers[from + 3]; }
      gl.bindTexture(gl.TEXTURE_2D, into.id);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, (slot % s.across) * DOTS, Math.floor(slot / s.across) * DOTS, DOTS, DOTS, gl.RGBA_INTEGER, small ? gl.BYTE : gl.SHORT, four);
    });
  }
  private readonly four = new Int16Array(DOTS * DOTS * 4);
  private readonly fourSmall = new Int8Array(DOTS * DOTS * 4);

  putStars(name: string, level: number, tile: StarTile): void {
    if (this.galaxies.has(name)) return;
    const gl = this.gl;
    const array = gl.createVertexArray();
    const buffer = gl.createBuffer();
    if (array === null || buffer === null) return;
    gl.bindVertexArray(array);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, tile.numbers, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribIPointer(0, 3, gl.SHORT, 20, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribIPointer(1, 3, gl.SHORT, 20, 6);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_SHORT, true, 20, 12);
    gl.bindVertexArray(this.none);
    this.galaxies.set(name, { array, buffer, count: tile.count, mid: tile.mid, step: tile.step, level });
  }
  dropStars(name: string): void { const g = this.galaxies.get(name); if (g) { this.gl.deleteVertexArray(g.array); this.gl.deleteBuffer(g.buffer); this.galaxies.delete(name); } }

  /** The picture's size, in cells. */
  size(cells: number, high: number): void {
    if (this.sized?.cells === cells && this.sized.high === high) return;
    const gl = this.gl;
    const was = this.sized;
    if (was) for (const p of [was.gas, was.sheath, was.through, was.matter, was.cellsA, was.cellsB, was.cellsC, was.picture]) gl.deleteTexture(p.id);
    this.frames.forEach((frame) => gl.deleteFramebuffer(frame));
    this.frames.clear();
    const gw = Math.ceil(cells / COARSER) * LAYERS_ACROSS;
    const gh = Math.ceil(high / COARSER) * (LAYERS / LAYERS_ACROSS);
    this.sized = {
      cells, high, gas: this.picture(gw, gh, gl.RGBA16F), sheath: this.picture(gw, gh, gl.RGBA16F), through: this.picture(gw, gh, gl.RGBA16F),
      matter: this.picture(cells, high, gl.RGBA16F),
      cellsA: this.picture(cells, high, gl.RGBA16F), cellsB: this.picture(cells, high, gl.RGBA16F), cellsC: this.picture(cells, high, gl.RGBA16F), picture: this.picture(cells, high, gl.RGBA8), about: aboutWeights(cells),
    };
    this.canvas.width = cells;
    this.canvas.height = high;
  }

  /** Draw into these from now on. */
  private into(name: string, ...pictures: Picture[]): void {
    const gl = this.gl;
    let frame = this.frames.get(name);
    if (frame === undefined) {
      const made = gl.createFramebuffer();
      if (made === null) throw new Error('the card gives no room');
      frame = made;
      this.frames.set(name, frame);
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
      pictures.forEach((p, n) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + n, gl.TEXTURE_2D, p.id, 0));
      gl.drawBuffers(pictures.map((_, n) => gl.COLOR_ATTACHMENT0 + n));
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE && !gl.isContextLost()) throw new Error(`the card does not draw into ${name}`);
    } else gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.viewport(0, 0, pictures[0].w, pictures[0].h);
  }

  private use(name: string, looks: Record<string, Picture>): Program {
    const gl = this.gl;
    const p = this.programs.get(name) as Program;
    gl.useProgram(p.id);
    Object.entries(looks).forEach(([at, picture], n) => { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, picture.id); gl.uniform1i(p.at(at), n); });
    gl.activeTexture(gl.TEXTURE0);
    return p;
  }

  get lost(): boolean { return this.gl.isContextLost(); }

  /** One picture: the parts `ClothSight` found. `middles`: where each part's tile lies (by slot). */
  draw(view: ClothView, parts: Float64Array, count: number, middles: readonly (Tile | null)[], stars: readonly Shown[] = [], show = true): CardSaid {
    const gl = this.gl;
    const store = this.store;
    const sized = this.sized;
    if (store === null || sized === null) throw new Error('no room made');
    const { cells, high } = sized;
    const W = cells * SQUARES;
    const H = high * SQUARES;
    const { eye, r, d, a, wide, lens } = view;
    const depth = depthOf(view);
    const levels = levelsNow(this.index, view, W);

    // The parts, by how fine they are: one call to the card for each fineness.
    if (this.carry.length < count * EACH) this.carry = new Float32Array(count * EACH * 2);
    const carry = this.carry;
    if (this.wide.length < count) this.wide = new Uint8Array(count * 2);
    for (let n = 0; n < count; n += 1) { const tile = middles[parts[n * PART]]; this.wide[n] = tile && this.broad(view, cells, tile, parts[n * PART + 1], parts[n * PART + 2]) ? 1 : 0; }
    const firsts: number[] = [];
    let at = 0;
    let pieces = 0;
    for (const side of SIDES) for (const broad of [false, true]) {
      firsts.push(at);
      for (let n = 0; n < count; n += 1) {
        const p = n * PART;
        if (parts[p + 10] !== side) continue;
        const slot = parts[p];
        const tile = middles[slot];
        if (!tile || (this.wide[n] === 1) !== broad) continue;
        const x = (tile.mid[0] - eye[0]) / wide;
        const y = (tile.mid[1] - eye[1]) / wide;
        const z = (tile.mid[2] - eye[2]) / wide;
        const o = at * EACH;
        carry[o] = (slot % store.across) * DOTS + parts[p + 2];
        carry[o + 1] = Math.floor(slot / store.across) * DOTS + parts[p + 1];
        carry[o + 2] = parts[p + 6];
        carry[o + 3] = parts[p + 7];
        carry[o + 4] = x * r[0] + y * r[1] + z * r[2];
        carry[o + 5] = x * d[0] + y * d[1] + z * d[2];
        carry[o + 6] = x * a[0] + y * a[1] + z * a[2];
        carry[o + 7] = tile.step / wide;
        carry[o + 8] = parts[p + 3];
        carry[o + 9] = parts[p + 4];
        carry[o + 10] = parts[p + 5];
        carry[o + 11] = parts[p + 10];
        carry[o + 12] = parts[p + 3];
        carry[o + 13] = parts[p + 4];
        at += 1;
        pieces += side * side;
      }
    }
    firsts.push(at);
    const turn = new Float32Array([r[0], d[0], a[0], r[1], d[1], a[1], r[2], d[2], a[2]]);

    const clock = this.timed ? this.tick() : null;
    this.step('');
    gl.disable(gl.BLEND);
    gl.bindVertexArray(this.partsArray);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.partsBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, carry.subarray(0, at * EACH), gl.STREAM_DRAW);
    this.into('places', store.places);
    let p = this.use('places', { own: store.own, coarser: store.coarser });
    gl.uniform2f(p.at('store'), store.places.w, store.places.h);
    gl.uniformMatrix3fv(p.at('turn'), false, turn);
    gl.uniform4f(p.at('lens'), lens, depth, wide, SQUARES);
    gl.uniform2f(p.at('middle'), W / 2, H / 2);
    gl.uniform1f(p.at('squares'), W);
    gl.uniform4fv(p.at('levels'), levels.flatMap((l) => [l.rows, l.cols, l.gap, l.weight, l.comes[0], l.comes[1], l.next, 0, l.holeX, l.holeY, 0, 0]));
    this.from(0);
    if (at > 0) gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, at);
    this.step('places');

    gl.enable(gl.BLEND);
    gl.blendEquation(gl.FUNC_ADD);
    gl.blendFunc(gl.ONE, gl.ONE);
    const thick: [number, number] = [sized.gas.w / LAYERS_ACROSS, sized.gas.h / (LAYERS / LAYERS_ACROSS)];
    this.into('gas', sized.gas);
    gl.clearBufferfv(gl.COLOR, 0, [0, 0, 0, 0]);
    p = this.use('cover', { places: store.places });
    gl.uniform2f(p.at('size'), thick[0], thick[1]);
    gl.uniform2i(p.at('thick'), thick[0], thick[1]);
    gl.uniform1f(p.at('scale'), 1 / (SQUARES * COARSER));
    this.pieces(p, firsts, EVERY_COVER);
    this.step('cover');

    gl.disable(gl.BLEND);
    gl.bindVertexArray(this.none);
    this.into('sheath', sized.sheath);
    p = this.use('sheath', { gas: sized.gas });
    gl.uniform2i(p.at('thick'), thick[0], thick[1]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    this.into('through', sized.through);
    p = this.use('through', { gas: sized.sheath });
    gl.uniform2i(p.at('thick'), thick[0], thick[1]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    this.step('through');

    gl.enable(gl.BLEND);
    gl.bindVertexArray(this.partsArray);
    this.into('matter', sized.matter);
    gl.clearBufferfv(gl.COLOR, 0, [0, 0, 0, 0]);
    for (const broad of [false, true]) {
      p = this.use(broad ? 'lay' : 'layFour', { places: store.places, own: store.own, coarser: store.coarser, speeds: store.speeds, coarserSpeeds: store.coarserSpeeds, through: sized.through });
      gl.uniform2f(p.at('size'), cells, high);
      gl.uniform1f(p.at('scale'), 1 / SQUARES);
      gl.uniform2i(p.at('thick'), thick[0], thick[1]);
      gl.uniform2f(p.at('steps'), this.index.vs, this.index.hs);
      gl.uniform1f(p.at('lens'), lens);
      this.pieces(p, firsts, 1, broad ? 1 : GROUP, broad);
    }
    this.step('lay');

    gl.disable(gl.BLEND);
    gl.bindVertexArray(this.none);
    this.into('cellsA', sized.cellsA);
    p = this.use('cells', { matter: sized.matter });
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    for (const [name, from, to, x, y] of [['cellsB', sized.cellsA, sized.cellsB, 1, 0], ['cellsC', sized.cellsB, sized.cellsC, 0, 1]] as const) {
      this.into(name, to);
      p = this.use('about', { cells: from });
      gl.uniform2i(p.at('along'), x, y);
      gl.uniform2i(p.at('size'), cells, high);
      gl.uniform1fv(p.at('weights'), sized.about);
      gl.uniform1i(p.at('reach'), sized.about.length - 1);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    this.into('picture', sized.picture);
    p = this.use('ink', { cells: sized.cellsC });
    gl.uniform1fv(p.at('ink'), inkScale(view.ink));
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    this.step('inks');
    let galaxies = 0;
    if (stars.length > 0) {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      p = this.use('stars', { through: sized.through });
      gl.uniformMatrix3fv(p.at('turn'), false, turn);
      gl.uniform4f(p.at('lens'), lens, depth, wide, 0);
      gl.uniform2f(p.at('size'), cells, high);
      gl.uniform2i(p.at('thick'), thick[0], thick[1]);
      for (const [name, many, here] of stars) {
        const g = this.galaxies.get(name);
        if (!g) continue;
        const l = levels[g.level];
        const x = (g.mid[0] - eye[0]) / wide;
        const y = (g.mid[1] - eye[1]) / wide;
        const z = (g.mid[2] - eye[2]) / wide;
        gl.uniform4f(p.at('middle'), x * r[0] + y * r[1] + z * r[2], x * d[0] + y * d[1] + z * d[2], x * a[0] + y * a[1] + z * a[2], g.step / wide);
        gl.uniform4f(p.at('range'), l.comes[0], l.comes[1], l.next, here);
        gl.bindVertexArray(g.array);
        gl.drawArrays(gl.POINTS, 0, Math.min(many, g.count));
        galaxies += Math.min(many, g.count);
      }
      gl.bindVertexArray(this.none);
      gl.disable(gl.BLEND);
    }
    this.step('galaxies');
    if (show) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, cells, high);
      p = this.use('show', { picture: sized.picture });
      gl.uniform1f(p.at('high'), high);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    if (clock !== null) gl.endQuery(clock);
    return { parts: at, pieces, galaxies };
  }

  /** Whether the pieces of the patch at this row and column of a tile are long on the picture, by the ball round it. */
  private broad(view: ClothView, cells: number, tile: Tile, row: number, col: number): boolean {
    const b = (Math.min(PATCHES - 1, Math.floor(row / PATCH)) * PATCHES + Math.min(PATCHES - 1, Math.floor(col / PATCH))) * 4;
    const { eye, wide, lens } = view;
    const off = Math.hypot(tile.mid[0] + tile.balls[b] * tile.step - eye[0], tile.mid[1] + tile.balls[b + 1] * tile.step - eye[1], tile.mid[2] + tile.balls[b + 2] * tile.step - eye[2]) / wide;
    const reach = (tile.balls[b + 3] * tile.step) / wide;
    return ((reach * Math.SQRT2) / PATCH / Math.max(off - reach, NEAREST)) * lens * cells > BROAD;
  }

  private tick(): number | null {
    const gl = this.gl;
    if (this.clock === undefined) this.clock = gl.getExtension('EXT_disjoint_timer_query_webgl2') as { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number } | null;
    if (this.clock === null) return null;
    while (this.asked.length > 0 && gl.getQueryParameter(this.asked[0], gl.QUERY_RESULT_AVAILABLE)) { const q = this.asked.shift() as WebGLQuery; if (!gl.getParameter(this.clock.GPU_DISJOINT_EXT)) this.took.push(gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6); gl.deleteQuery(q); }
    const q = gl.createQuery();
    if (q === null) return null;
    this.asked.push(q);
    gl.beginQuery(this.clock.TIME_ELAPSED_EXT, q);
    return this.clock.TIME_ELAPSED_EXT;
  }

  private step(name: string): void { if (this.steps === null) return; this.finish(); const now = performance.now(); if (name !== '') this.steps.push([name, now - this.since]); this.since = now; }

  /** The parts from the n-th on. */
  private from(n: number): void {
    const gl = this.gl;
    for (const [k, size] of [[0, 4], [1, 4], [2, 4], [3, 2]] as const) gl.vertexAttribPointer(k, size, gl.FLOAT, false, EACH * 4, n * EACH * 4 + k * 16);
  }

  /** All pieces; `every`: from every so-many-th dot to the next such; `group`: so many a side to a triangle; `broad`: only the broad patches, or only the others. */
  private pieces(p: Program, firsts: readonly number[], every = 1, group = 1, broad: boolean | null = null): void {
    const gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.partsBuffer);
    for (let s = 0; s < SIDES.length; s += 1) {
      const first = firsts[2 * s + (broad === true ? 1 : 0)];
      const many = firsts[2 * s + (broad === false ? 1 : 2)] - first;
      if (many === 0) continue;
      this.from(first);
      const apart = Math.min(every, SIDES[s]);
      const side = SIDES[s] / apart / group;
      gl.uniform1i(p.at('side'), side);
      gl.uniform1i(p.at('every'), apart);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, side ** 2 * 3, many);
    }
  }

  /** The last picture, four numbers a cell, from the top (checks and stills; it waits for the card). */
  read(): Uint8Array {
    const gl = this.gl;
    const s = this.sized;
    if (s === null) return new Uint8Array(0);
    this.into('picture', s.picture);
    const px = new Uint8Array(s.cells * s.high * 4);
    gl.readPixels(0, 0, s.cells, s.high, gl.RGBA, gl.UNSIGNED_BYTE, px);
    return px;
  }

  /** Until the card has done the last picture (or is gone): asked every few ms, for WebGL gives no word of its own. */
  done(): Promise<void> {
    const gl = this.gl;
    const mark = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    if (mark === null) return Promise.resolve();
    gl.flush();
    return new Promise((word) => { const ask = () => { if (!gl.isContextLost() && gl.clientWaitSync(mark, 0, 0) === gl.TIMEOUT_EXPIRED) { setTimeout(ask, 2); return; } gl.deleteSync(mark); word(); }; setTimeout(ask, 2); });
  }

  /** Waits until the card has done what was asked (timing). */
  finish(): void { const gl = this.gl; if (this.sized) { this.into('picture', this.sized.picture); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); } }

  dispose(): void { this.gl.getExtension('WEBGL_lose_context')?.loseContext(); }
}

/** '' where this browser has a card good enough, or why not. Tried on a canvas of its own: one that has been asked for WebGL can't be painted on afterwards. */
export function cardGood(): string {
  try {
    if (typeof OffscreenCanvas === 'undefined') return 'no canvas off the page';
    const gl = new OffscreenCanvas(1, 1).getContext('webgl2', { failIfMajorPerformanceCaveat: true });
    if (gl === null) return 'no WebGL2';
    const why = gl.getExtension('EXT_color_buffer_float') === null ? 'no drawing into 32-bit pictures' : gl.getParameter(gl.MAX_TEXTURE_SIZE) < SLOTS_ACROSS * DOTS ? 'its pictures are too small' : '';
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return why;
  } catch (err) { return err instanceof Error ? err.message : 'no WebGL2'; }
}
