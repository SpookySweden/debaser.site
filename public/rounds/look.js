/*
 * How ROUNDS looks, drawn as the game draws it: behind everything one blue light from above with soft shadows, coloured
 * anew for each map (arts.js); in front the map, whose ground is a window on shapes that come and go; then the players,
 * and the glow. Numbers from the game's scenes, each named where it stands. Needs WebGL 2; without it the page draws plain
 * shapes instead (play.js). Here nothing is decided: it only shows what the game gives.
 */
import { ARTS } from './art/arts.js';
import { cube, cubeInSlices, MAIN, toLinear } from './grade.js';

const VIEW = { x: 35.56, y: 20 };
const ART = '/rounds/art';
/** LightShake in level0, and SFLight and SFRenderer there. */
const LIGHT = { x: 0, y: 30.895, size: 200, radius: 0.5, power: 10 };
const FOG = [0.2264151, 0.2264151, 0.2264151].map(toLinear);
/** Half of SFRenderer's own (0.181): measured against the game's picture of the look "Sky", lit and in shadow. */
const SCATTER = [0.0905, 0.0905, 0.0905];
const AMBIENT = [0.6226415, 0.6226415, 0.6226415];
const [FOG_THICK, SOFT] = [0.14, 0.827];
/** The materials of the shapes brighten them by this (_Color 1.059). */
const BRIGHTER = toLinear(1.0588);
/** Shapes that come and go are drawn this often, and half as fine: they move slowly and have soft edges or the map's. */
const SHAPES_EVERY = 1 / 30;
const LUT = 33;
/** What one thing to draw takes: place, size, turn, colour with its strength, kind. */
const EACH = 10;
const MOST = 4096;
const [RECT, DISC, PICTURE, LINE, TAIL, PIE, FRAME, RING, OVAL] = [0, 1, 2, 3, 4, 5, 6, 7, 8];
/** Added to a kind: what is seen in it is the shapes inside the map, and the colour lies over that. */
const WINDOW = 10;

const linear = (colour) => colour.map(toLinear);
/** PlayerSkinBank: the four players. */
const SKINS = [[0.6415094, 0.289500237, 0.1724813], [0.1682983, 0.3126672, 0.5849056], [0.6313726, 0.270588279, 0.2741943], [0.2627451, 0.5372549, 0.326741636]].map(linear);
/** Who asks for less movement gets the triangles on the bodies slower. */
const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches;
/** PlayerSkinParticle: triangles in shades of the player's own colour come and go on the body, between these two (as written, not as light). */
const SHADES = [[[0.472, 0.197, 0.122], [0.726, 0.343, 0.236]], [[0.187, 0.258, 0.491], [0.281, 0.421, 0.736]]];
const PLAIN = [[0.6415094, 0.289500237, 0.1724813], [0.1682983, 0.3126672, 0.5849056]];
/** How many a second and how long, and the size and the field of them, in widths of the body. */
const SKIN = { rate: 250, lives: 0.3, size: [3.08, 4.1], field: 5.13 };
/** ColorHandler and the prefabs under 4 Map Objects: what lies over the shapes in a box, how much of it, and the rest. */
const [GROUND, WOOD, WOOD_OVER] = [[0.216, 0.216, 0.216], [0.2627451, 0.215686277, 0.168627456], 0.882352948].map((c) => (Array.isArray(c) ? linear(c) : c));
const BEHIND = linear([0.264150918, 0.214581087, 0.168209314]).map((n, i) => GROUND[i] + (n - GROUND[i]) * 0.41);
const BALL = linear([0.207102165, 0.2343742, 0.245283008]);
const SAW = linear([0.5377358, 0.225747585, 0.250908941]);
/** Lines and trails: Unity takes their colour as light, as it stands (their `m_ApplyActiveColorSpace` is off; on for sparks). */
const [ROPE, CHAIN] = [[0.0471698, 0.0465557, 0.0389373], [0.0392157, 0.0392157, 0.0392157]];
const BAR = { back: linear([0.0754717, 0.0754717, 0.0754717]), lost: linear([0.7830189, 0.1588199, 0.1588199]), left: linear([0.3297558, 0.509434, 0.25712]) };
const AMMO = linear([0.5660378, 0.462672144, 0.264328957]);
const [SHIELD, SHIELD_SPENT] = [linear([0.8, 0.8, 0.8]), linear([0.1752403, 0.191222, 0.2075472])];
const TRAIL = [1, 0.378820062, 0.117924511];
/** What lies or hangs there, by the number of the card's effect (`Does::number`). */
const BOMB = 4;
const FIELDS = Object.fromEntries(Object.entries({ 4: [1, 0.45, 0.1], 5: [0.3, 0.7, 0.15], 8: [0.35, 0.75, 1], 9: [0.55, 0.45, 1], 10: [0.45, 0.3, 1], 11: [1, 0.25, 0.25], 12: [0.3, 0.75, 1], 13: [1, 0.45, 0.9], 31: [1, 0.8, 0.3], 33: [0.45, 0.3, 1], 34: [1, 0.25, 0.25], 42: [0.35, 0.85, 0.4] }).map(([what, colour]) => [what, linear(colour)]));

const QUAD_VERTEX = `#version 300 es
layout(location=0) in vec2 corner; layout(location=1) in vec2 place; layout(location=2) in vec2 size; layout(location=3) in float turn; layout(location=4) in vec4 colour; layout(location=5) in float kind;
uniform vec2 view; uniform float dot_;
out vec2 at; flat out vec2 whole; flat out vec4 paint; flat out float what; flat out float part;
void main() {
  // A little larger than it is, so that its edge can be soft.
  float shape = mod(kind, 10.0);
  vec2 wide = size + (shape == 2.0 ? 0.0 : 2.0 * dot_);
  at = corner * wide; whole = size; paint = colour; what = kind; part = turn;
  float t = shape == 5.0 ? 0.0 : turn;
  gl_Position = vec4((place + vec2(at.x * cos(t) - at.y * sin(t), at.x * sin(t) + at.y * cos(t))) / view, 0, 1);
}`;
const QUAD_FRAGMENT = `#version 300 es
precision highp float;
in vec2 at; flat in vec2 whole; flat in vec4 paint; flat in float what; flat in float part;
uniform sampler2D picture; uniform sampler2D inside; uniform vec2 screen; uniform float dot_;
out vec4 colour;
float box(vec2 p, vec2 half_) { vec2 d = (half_ - abs(p)) / dot_ + 0.5; return clamp(d.x, 0.0, 1.0) * clamp(d.y, 0.0, 1.0); }
vec3 light(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }
void main() {
  float shape = mod(what, 10.0), cover = 1.0; vec3 c = paint.rgb; vec2 h = whole * 0.5;
  if (shape == 0.0) cover = box(at, h);
  else if (shape == 1.0) cover = clamp((h.x - length(at)) / dot_ + 0.5, 0.0, 1.0);
  else if (shape == 2.0) { vec4 t = texture(picture, vec2(at.x / whole.x + 0.5, 0.5 - at.y / whole.y)); c *= light(t.rgb); cover = t.a; }
  else if (shape == 3.0) { vec2 p = vec2(max(abs(at.x) - (h.x - h.y), 0.0), at.y); cover = clamp((h.y - length(p)) / dot_ + 0.5, 0.0, 1.0); }
  else if (shape == 4.0) { float x = 0.5 - at.x / whole.x; float w = x < 0.359 ? mix(1.0, 0.351, x / 0.359) : 0.351 * max(1.0 - (x - 0.359) / 0.34, 0.0); cover = clamp((h.y * w - abs(at.y)) / dot_ + 0.5, 0.0, 1.0) * step(0.0, x); }
  else if (shape == 5.0) { cover = clamp((h.x - length(at)) / dot_ + 0.5, 0.0, 1.0) * step(fract(atan(at.x, at.y) / 6.2831853 + 1.0), part); }
  else if (shape == 6.0) cover = box(at, h) * (1.0 - box(at, h * 0.766));
  else if (shape == 8.0) { float r = length(at / h); cover = clamp((1.0 - r) * r / max(length(at / (h * h)), 1e-4) / dot_ + 0.5, 0.0, 1.0); }
  else { float r = length(at); cover = clamp((h.x - r) / dot_ + 0.5, 0.0, 1.0) * clamp((r - h.x + h.y) / dot_ + 0.5, 0.0, 1.0); }
  float strength = paint.a;
  if (what >= 10.0) { c = mix(texture(inside, gl_FragCoord.xy / screen).rgb, c, paint.a); strength = 1.0; }
  // The game cuts light at 1 before its glow is made (measured in the real one, 2 January 2027): gold, and no red halo.
  colour = vec4(min(c, 1.0), cover * strength);
}`;
/** What lies in the shadow of two edges, the light being a disc: how much of it each edge hides. */
const SHADOW_VERTEX = `#version 300 es
layout(location=0) in vec2 place; layout(location=1) in vec4 edges;
uniform vec2 view; uniform vec2 from; out vec2 p; flat out vec4 e;
void main() { p = place; e = edges; gl_Position = vec4((place + from) / view, 0, 1); }`;
const SHADOW_FRAGMENT = `#version 300 es
precision highp float; in vec2 p; flat in vec4 e; uniform float radius; out vec4 colour;
float cross_(vec2 a, vec2 b) { return a.x * b.y - a.y * b.x; }
void main() {
  float a = clamp(0.5 + 0.5 * cross_(e.xy, p) / (max(distance(p, e.xy), 1e-3) * radius), 0.0, 1.0);
  float b = clamp(0.5 + 0.5 * cross_(p, e.zw) / (max(distance(p, e.zw), 1e-3) * radius), 0.0, 1.0);
  colour = vec4(max(a + b - 1.0, 0.0));
}`;
const FULL_VERTEX = `#version 300 es
out vec2 uv; void main() { uv = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0; gl_Position = vec4(uv * 2.0 - 1.0, 0, 1); }`;
const GRADE = `
uniform highp sampler3D table; uniform float exposure;
vec3 graded(vec3 c, vec2 uv) {
  vec2 d = abs(uv - 0.5) * 0.45; c *= pow(clamp(1.0 - dot(d, d), 0.0, 1.0), 5.0);
  vec3 x = clamp(0.244161 * log(max(5.555556 * c * exposure + 0.047996, 1e-5)) / 2.302585 + 0.386036, 0.0, 1.0);
  return texture(table, x * ${((LUT - 1) / LUT).toFixed(8)} + ${(0.5 / LUT).toFixed(8)}).rgb;
}`;
/** The camera called LightCamera: its red ground, the blue shapes on it, SFSS's fog with the light in it, its colours. */
const BACK_FRAGMENT = `#version 300 es
precision highp float; in vec2 uv; out vec4 colour;
uniform sampler2D shapes; uniform sampler2D shadow; uniform sampler2D lamp; uniform vec3 fog; uniform vec3 scatter; uniform vec3 ambient; uniform vec4 from; uniform vec2 view; uniform float power; uniform vec2 thick;${GRADE}
void main() {
  vec2 p = (uv * 2.0 - 1.0) * view;
  float shine = power * pow(texture(lamp, (p - from.xy) / from.z + 0.5).a, 2.2);
  float lit = shine * mix(1.0, 1.0 - texture(shadow, uv).r, thick.y);
  vec3 c = (vec3(1, 0, 0) + texture(shapes, uv).rgb) * (1.0 - thick.x) + fog * thick.x + scatter * (ambient + vec3(0, 0, lit));
  colour = vec4(graded(c, uv), 1);
}`;
const BRIGHT_FRAGMENT = `#version 300 es
precision highp float; in vec2 uv; out vec4 colour; uniform sampler2D picture; uniform vec2 dots; uniform float from;
void main() {
  vec3 c = (texture(picture, uv + dots * vec2(-1, -1)).rgb + texture(picture, uv + dots * vec2(1, -1)).rgb + texture(picture, uv + dots * vec2(-1, 1)).rgb + texture(picture, uv + dots).rgb) * 0.25;
  if (from > 0.0) { float top = max(c.r, max(c.g, c.b)), knee = from * 0.5 + 1e-5; float soft = clamp(top - from + knee, 0.0, 2.0 * knee); c *= max(soft * soft * 0.25 / knee, top - from) / max(top, 1e-4); }
  colour = vec4(c, 1);
}`;
const WIDER_FRAGMENT = `#version 300 es
precision highp float; in vec2 uv; out vec4 colour; uniform sampler2D picture; uniform sampler2D finer; uniform vec2 dots; uniform float wide;
void main() {
  vec2 d = dots * wide * 0.5;
  colour = vec4((texture(picture, uv + d * vec2(-1, -1)).rgb + texture(picture, uv + d * vec2(1, -1)).rgb + texture(picture, uv + d * vec2(-1, 1)).rgb + texture(picture, uv + d).rgb) * 0.25 + texture(finer, uv).rgb, 1);
}`;
const LAST_FRAGMENT = `#version 300 es
precision highp float; in vec2 uv; out vec4 colour; uniform sampler2D picture; uniform sampler2D glow; uniform float glows; uniform vec2 jolt; uniform float apart; uniform vec2 size;${GRADE}
/** Post Processing's chromatic aberration: along the way outwards first the red of a place, then its green, then its blue. */
vec3 split(vec2 at) {
  vec2 out_ = 2.0 * at - 1.0, way = -out_ * dot(out_, out_) * apart;
  int many = clamp(int(length(size * way / 2.0)), 3, 16);
  vec3 sum = vec3(0), all = vec3(0);
  for (int i = 0; i < many; i++) {
    float t = clamp((float(i) + 0.5) / float(many) * 3.0 - 0.5, 0.0, 2.0);
    vec3 part = t < 1.0 ? vec3(1.0 - t, t, 0) : vec3(0, 2.0 - t, t - 1.0);
    sum += texture(picture, at + way * float(i) / float(many)).rgb * part; all += part;
  }
  return sum / all;
}
void main() { vec2 at = uv - jolt; vec3 c = graded(split(at) + texture(glow, at).rgb * glows, uv); colour = vec4(mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)), 1); }`;
/** The profile "Card": what is behind the one who chooses. */
const CHOOSING = { name: 'Card', grade: { hue: -55, sat: -100, exposure: -3.5, contrast: -50, lift: [0.8242, 0.9854, 1], gamma: [1, 1, 1], gain: [1, 1, 1] } };
/** Who chooses stands large at the foot of the picture: how large, and how high the top of the head. */
const LARGE = { radius: 18.5, top: 1.2 };
/** Chromatic aberration of the profile "Default", at rest. */
const SPLIT = 0.02;
/** Bloom of the profile "Default": 35, from 1.2 on, as far as 7. */
const GLOW = { power: 2 ** 3.5 - 1, from: toLinear(1.2), far: 7 };

/** A limb's joint: two bones of the same length between two places, bent to one side. */
function joint(ax, ay, bx, by, bone, side) {
  const [dx, dy] = [bx - ax, by - ay], far = Math.max(Math.hypot(dx, dy), 1e-4);
  const off = Math.sqrt(Math.max(bone * bone - far * far / 4, 0)) * side;
  return [(ax + bx) / 2 - dy / far * off, (ay + by) / 2 + dx / far * off];
}

export async function makeLook(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
  if (!gl || !gl.getExtension('EXT_color_buffer_float')) return null;
  const pictures = {};
  await Promise.all([...new Set([...ARTS.flatMap((art) => [...art.behind, ...art.inside].map((one) => one.shape)).filter((name) => name !== 'square'), 'saw', 'light', 'face0', 'face1', 'face2', 'face3'])].map(async (name) => {
    const answer = await fetch(`${ART}/${name}.webp`);
    if (!answer.ok) throw new Error(`${name}: ${answer.status}`);
    const picture = await createImageBitmap(await answer.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, picture);
    gl.generateMipmap(gl.TEXTURE_2D);
    for (const [key, value] of [['MIN_FILTER', 'LINEAR_MIPMAP_LINEAR'], ['MAG_FILTER', 'LINEAR'], ['WRAP_S', 'CLAMP_TO_EDGE'], ['WRAP_T', 'CLAMP_TO_EDGE']]) gl.texParameteri(gl.TEXTURE_2D, gl[`TEXTURE_${key}`], gl[value]);
    pictures[name] = texture;
  }));

  function program(vertex, fragment) {
    const made = gl.createProgram();
    for (const [kind, text] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
      const shader = gl.createShader(kind);
      gl.shaderSource(shader, text);
      gl.compileShader(shader);
      gl.attachShader(made, shader);
    }
    gl.linkProgram(made);
    if (!gl.getProgramParameter(made, gl.LINK_STATUS)) throw new Error(`the look: ${gl.getProgramInfoLog(made)} ${gl.getAttachedShaders(made).map((one) => gl.getShaderInfoLog(one)).join(' ')}`);
    const places = {};
    for (let i = 0; i < gl.getProgramParameter(made, gl.ACTIVE_UNIFORMS); i += 1) { const { name } = gl.getActiveUniform(made, i); places[name] = gl.getUniformLocation(made, name); }
    return { made, places };
  }
  const programs = { quad: program(QUAD_VERTEX, QUAD_FRAGMENT), shadow: program(SHADOW_VERTEX, SHADOW_FRAGMENT), back: program(FULL_VERTEX, BACK_FRAGMENT), bright: program(FULL_VERTEX, BRIGHT_FRAGMENT), wider: program(FULL_VERTEX, WIDER_FRAGMENT), last: program(FULL_VERTEX, LAST_FRAGMENT) };
  /** Sets what a program is told: numbers, rows of them, or textures, each on a unit of its own. */
  function instruct({ made, places }, told) {
    gl.useProgram(made);
    let unit = 0;
    for (const [name, value] of Object.entries(told)) {
      const place = places[name];
      if (place === undefined) continue;
      if (typeof value === 'number') gl.uniform1f(place, value);
      else if (Array.isArray(value)) gl[`uniform${value.length}fv`](place, value);
      else { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(name === 'table' ? gl.TEXTURE_3D : gl.TEXTURE_2D, value); gl.uniform1i(place, unit); unit += 1; }
    }
  }
  const whole = () => gl.drawArrays(gl.TRIANGLES, 0, 3);

  const blank = gl.createVertexArray();
  const quads = gl.createVertexArray();
  const list = new Float32Array(MOST * EACH);
  const listBuffer = gl.createBuffer();
  gl.bindVertexArray(quads);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, 0.5]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, listBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, list.byteLength, gl.DYNAMIC_DRAW);
  [[1, 2, 0], [2, 2, 2], [3, 1, 4], [4, 4, 5], [5, 1, 9]].forEach(([place, many, from]) => { gl.enableVertexAttribArray(place); gl.vertexAttribPointer(place, many, gl.FLOAT, false, EACH * 4, from * 4); gl.vertexAttribDivisor(place, 1); });
  const shadows = gl.createVertexArray();
  const shadowBuffer = gl.createBuffer();
  gl.bindVertexArray(shadows);
  gl.bindBuffer(gl.ARRAY_BUFFER, shadowBuffer);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 24, 0);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 24, 8);

  // Things to draw are gathered, and sent when the picture on them changes.
  let [many, told] = [0, {}];
  let picture = pictures.saw;
  function send() {
    if (!many) return;
    gl.bindVertexArray(quads);
    gl.bindBuffer(gl.ARRAY_BUFFER, listBuffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, list, 0, many * EACH);
    instruct(programs.quad, { ...told, picture });
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, many);
    many = 0;
  }
  function put(kind, x, y, wide, high, turn, [r, g, b], strength = 1) {
    if (many === MOST) send();
    const at = many * EACH;
    list[at] = x; list[at + 1] = y; list[at + 2] = wide; list[at + 3] = high; list[at + 4] = turn;
    list[at + 5] = r; list[at + 6] = g; list[at + 7] = b; list[at + 8] = strength; list[at + 9] = kind;
    many += 1;
  }
  function putPicture(name, ...rest) {
    if (picture !== pictures[name]) { send(); picture = pictures[name]; }
    put(PICTURE, ...rest);
  }
  function line(ax, ay, bx, by, thick, colour, strength) {
    put(LINE, (ax + bx) / 2, (ay + by) / 2, Math.hypot(bx - ax, by - ay) + thick, thick, Math.atan2(by - ay, bx - ax), colour, strength);
  }
  /** LegRenderer: ten pieces along a bend. */
  function limb(ax, ay, mx, my, bx, by, thick, colour) {
    let [x, y] = [ax, ay];
    for (let i = 1; i <= 9; i += 1) {
      const t = i / 9, s = 1 - t, [nx, ny] = [s * s * ax + 2 * s * t * mx + t * t * bx, s * s * ay + 2 * s * t * my + t * t * by];
      line(x, y, nx, ny, thick, colour);
      [x, y] = [nx, ny];
    }
  }

  const targets = {};
  function target(name, wide, high, format) {
    const was = targets[name];
    if (was?.wide === wide && was.high === high) return was;
    if (was) { gl.deleteTexture(was.texture); gl.deleteFramebuffer(was.frame); }
    const [texture, frame] = [gl.createTexture(), gl.createFramebuffer()];
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texStorage2D(gl.TEXTURE_2D, 1, format, wide, high);
    for (const [key, value] of [['MIN_FILTER', 'LINEAR'], ['MAG_FILTER', 'LINEAR'], ['WRAP_S', 'CLAMP_TO_EDGE'], ['WRAP_T', 'CLAMP_TO_EDGE']]) gl.texParameteri(gl.TEXTURE_2D, gl[`TEXTURE_${key}`], gl[value]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    targets[name] = { texture, frame, wide, high };
    return targets[name];
  }
  function into({ frame, wide, high }, clear) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.viewport(0, 0, wide, high);
    if (clear) { gl.clearColor(...clear); gl.clear(gl.COLOR_BUFFER_BIT); }
  }

  function table(how, colours = cube(how, LUT)) {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_3D, texture);
    gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA16F, LUT, LUT, LUT, 0, gl.RGBA, gl.FLOAT, colours);
    for (const [key, value] of [['MIN_FILTER', 'LINEAR'], ['MAG_FILTER', 'LINEAR'], ['WRAP_S', 'CLAMP_TO_EDGE'], ['WRAP_T', 'CLAMP_TO_EDGE'], ['WRAP_R', 'CLAMP_TO_EDGE']]) gl.texParameteri(gl.TEXTURE_3D, gl[`TEXTURE_${key}`], gl[value]);
    return { table: texture, exposure: 2 ** how.exposure };
  }
  const mainTable = table(MAIN);
  const tables = new Map();
  CHOOSING.behind = ARTS[0].behind;
  CHOOSING.inside = [];
  const tableOf = (of) => { if (!tables.has(of)) tables.set(of, table(of.grade)); return tables.get(of); };
  /** The look of the next map is drawn by lot beforehand, and its colours worked out a little with each picture. */
  const byLot = () => ARTS[Math.floor(Math.random() * ARTS.length)];
  let [nextArt, slices] = [byLot(), null];
  function workAhead() {
    if (tables.has(nextArt)) return;
    slices ??= cubeInSlices(nextArt.grade, LUT);
    const { done, value } = slices.next();
    if (done) { tables.set(nextArt, table(nextArt.grade, value)); slices = null; }
  }

  // Shapes that come and go: a ParticleSystem each.
  let art;
  let asked = null;
  let systems = [];
  let [clock, shapesDue] = [0, 0];
  const between = (a, b, part = Math.random()) => a + (b - a) * part;
  function born(of, age) {
    const { size, turns, field, colours, ramp, long } = of;
    let colour;
    if (ramp) {
      const at = ((clock - age) / long % 1 + 1) % 1, next = ramp.findIndex(([when]) => when >= at);
      const [a, b] = [ramp[Math.max(next - 1, 0)], ramp[Math.max(next, 0)]], part = b[0] > a[0] ? (at - a[0]) / (b[0] - a[0]) : 0;
      colour = [1, 2, 3].map((i) => between(a[i], b[i], part));
    } else { const part = Math.random(); colour = [0, 1, 2].map((i) => between(colours[0][i], colours[1][i], part)); }
    return { age, x: between(-0.5, 0.5) * field[0], y: between(-0.5, 0.5) * field[1], size: between(size[0], size[1]), turn: turns ? Math.random() * 6.2831853 : 0, colour: linear(colour).map((n) => n * BRIGHTER) };
  }
  function dress(next) {
    art = next;
    tableOf(art);
    systems = [...art.behind.map((of) => ({ of, behind: true })), ...art.inside.map((of) => ({ of, behind: false }))].map(({ of, behind }) => {
      const count = Math.round(of.rate * of.lives);
      return { of, behind, due: 0, all: Array.from({ length: count }, (_, i) => born(of, (1 - i / count) * of.lives)) };
    });
    shapesDue = 0;
  }
  function shapes(time) {
    for (const system of systems) {
      const { of, all } = system;
      for (const one of all) one.age += time;
      while (all.length && all[0].age >= of.lives) all.shift();
      system.due += time * of.rate;
      for (; system.due >= 1; system.due -= 1) all.push(born(of, 0));
    }
  }
  function drawShapes(behind) {
    for (const { of, all, behind: back } of systems) {
      if (back !== behind) continue;
      for (const { age, x, y, size, turn, colour } of all) {
        const part = age / of.lives, strength = (part < 0.5 ? part * 2 : 2 - part * 2) * (of.alpha ?? 1);
        if (of.shape === 'square') put(RECT, x, y, size, size, turn, colour, strength);
        else putPicture(of.shape, x, y, size, size, turn, colour, strength);
      }
    }
    send();
  }

  let shadowList = new Float32Array(6 * 6 * 256);
  let shadowMany = 0;
  /** The shadow of a shape: between its two outermost corners as the light sees them. */
  function shade(points) {
    let [a, b] = [points[0], points[0]];
    for (const p of points) { if (a[0] * p[1] - a[1] * p[0] < 0) a = p; if (p[0] * b[1] - p[1] * b[0] < 0) b = p; }
    const long = (p, side) => { const far = Math.hypot(p[0], p[1]), lean = side * LIGHT.radius * 1.2 / far; return [p[0] + 90 * (p[0] / far - p[1] / far * lean), p[1] + 90 * (p[1] / far + p[0] / far * lean)]; };
    const [c, d] = [long(a, -1), long(b, 1)];
    if ((shadowMany + 6) * 6 > shadowList.length) { const more = new Float32Array(shadowList.length * 2); more.set(shadowList); shadowList = more; }
    for (const p of [a, b, d, a, d, c]) { shadowList.set([p[0], p[1], a[0], a[1], b[0], b[1]], shadowMany * 6); shadowMany += 1; }
  }
  /** Where the light is now: it swings with the jolts. */
  let lamp = [LIGHT.x, LIGHT.y];
  const from = (x, y) => [x - lamp[0], y - lamp[1]];
  function shadeBox(x, y, wide, high, turn) {
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    shade([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [i * wide / 2, j * high / 2]).map(([i, j]) => from(x + i * c - j * s, y + i * s + j * c)));
  }
  function shadeDisc(x, y, radius) {
    const [dx, dy] = from(x, y), far = Math.hypot(dx, dy), aside = radius * radius / far, out = radius * Math.sqrt(Math.max(1 - radius * radius / (far * far), 0));
    const [ux, uy] = [dx / far, dy / far];
    shade([[dx - ux * aside - uy * out, dy - uy * aside + ux * out], [dx - ux * aside + uy * out, dy - uy * aside - ux * out]]);
  }

  /** A body: its colour and the triangles on it, as a picture that the body is then drawn with (`across`: how many dots). */
  const facets = PLAIN.map(() => []);
  const facetsDue = PLAIN.map(() => 0);
  function drawSkin(number, across, time) {
    const all = facets[number], dots = 2 ** Math.min(Math.max(Math.ceil(Math.log2(across)), 5), 10);
    const pace = CALM ? time / 10 : time;
    for (const one of all) one.age += pace;
    while (all.length && all[0].age >= SKIN.lives) all.shift();
    facetsDue[number] += pace * SKIN.rate;
    const add = (age) => { const part = Math.random(), [dark, pale] = SHADES[number]; all.push({ age, x: between(-0.5, 0.5) * SKIN.field, y: between(-0.5, 0.5) * SKIN.field, size: between(...SKIN.size), turn: Math.random() * 6.2831853, colour: dark.map((n, i) => between(n, pale[i], part) * 1.059) }); };
    if (!all.length) for (let i = 75; i > 0; i -= 1) add(i / 75 * SKIN.lives);
    for (; facetsDue[number] >= 1; facetsDue[number] -= 1) add(0);
    const skin = target(`skin${number}`, dots, dots, gl.RGBA8);
    told = { view: [0.5, 0.5], screen: [dots, dots], dot_: 1 / dots, inside: pictures.light };
    into(skin, [0, 0, 0, 0]);
    gl.blendFunc(gl.ONE, gl.ZERO);
    put(DISC, 0, 0, 1, 1, 0, PLAIN[number]);
    send();
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
    for (const { age, x, y, size, turn, colour } of all) { const part = age / SKIN.lives; putPicture('triangle', x, y, size, size, turn, colour, part < 0.5 ? part * 2 : 2 - part * 2); }
    send();
    pictures[`skin${number}`] = skin.texture;
  }

  /** What each player's hands, health bar and face remember from one picture to the next. */
  const limbs = [0, 1, 2, 3].map(() => null);
  /** What is drawn after the limbs: the bodies, and over the walls the health bars. */
  let [bodies, bars] = [[], []];
  /** HealthHandler: who is hurt turns white, 0.85 as written, and the triangles that come after bring the colour back. */
  const FLASH = 0.1;
  const WHITE = [0.85, 0.85, 0.85];
  function drawPlayer(numbers, number, time) {
    const [up, x, y, radius, health, hx, hy, kx, ky, fx, fy, gx, gy, gunX, gunY, wayX, wayY, bullets, reloaded, blocking, back, , , most] = numbers;
    if (!up) { limbs[number] = null; return; }
    const skin = SKINS[number], scale = radius / 0.53, thick = 0.1 * scale;
    const was = limbs[number] ??= { x, y, hands: [[x - scale, y], [x + scale, y]], bar: [x, y, 0, 0], left: health, lost: health, since: 1, flash: 1 };
    was.flash += time;
    if (health < was.left - 1e-4 && was.flash > FLASH) { was.flash = 0; for (const one of facets[number]) one.colour = WHITE; }
    const pale = Math.max(1 - was.flash / FLASH, 0), gun = linear(WHITE).map((n, i) => skin[i] + (n - skin[i]) * pale);
    const moved = time > 0 ? [(x - was.x) / time, (y - was.y) / time] : [0, 0];
    [was.x, was.y] = [x, y];
    if (Math.hypot(...moved) > 250) { was.hands = [[x - scale, y], [x + scale, y]]; was.bar = [x, y, 0, 0]; }
    // Legs: 0.4 and 0.4 long, the knee to the side it runs to.
    const knees = moved[0] < 0 ? -1 : 1;
    for (const [ax, ay, bx, by] of [[hx, hy, fx, fy], [kx, ky, gx, gy]]) { const [mx, my] = joint(ax, ay, bx, by, 0.4 * scale, knees); limb(ax, ay, mx, my, bx, by, thick, skin); }
    // Arms: 0.5 and 0.5 long. One hand holds the gun, the other what blocks; it lags behind a little.
    const gunSide = gunX > x ? 1 : 0;
    for (const side of [0, 1]) {
      const sign = side ? 1 : -1, hand = was.hands[side], shoulder = [x + sign * 0.45 * scale, y];
      if (side === gunSide) [hand[0], hand[1]] = [gunX, gunY];
      else { const pull = 1 - Math.exp(-15 * time); hand[0] += (x + sign * scale - hand[0]) * pull - moved[0] * 0.09 * time; hand[1] += (y - hand[1]) * pull - moved[1] * 0.3 * time; }
      const far = Math.hypot(hand[0] - shoulder[0], hand[1] - shoulder[1]), reach = Math.min(1, scale / Math.max(far, 1e-3));
      const end = [shoulder[0] + (hand[0] - shoulder[0]) * reach, shoulder[1] + (hand[1] - shoulder[1]) * reach];
      const [mx, my] = joint(...shoulder, ...end, 0.5 * scale, -sign);
      limb(...shoulder, mx, my, ...end, thick, skin);
      if (side !== gunSide) {
        put(DISC, end[0], end[1], 0.32 * scale, 0.32 * scale, 0, back < 1 ? SHIELD_SPENT : SHIELD);
        if (back < 1) put(PIE, end[0], end[1], 0.32 * scale, 0.32 * scale, back, SHIELD);
      }
    }
    bodies.push(() => {
      putPicture(`skin${number}`, x, y, 1.104 * 1.06 * scale, 1.104 * 1.06 * scale, 0, [1, 1, 1]);
      putPicture(`face${number}`, x, y, 1.5 * scale, 1.5 * scale, 0, [1, 1, 1]);
    });
    // The gun: a barrel and a handle; then what is left in it, or how far it is loaded.
    const mirror = gunX - 0.1 < x ? -1 : 1, turn = Math.atan2(wayY, wayX);
    const on = (aside, along) => [gunX + wayX * along - wayY * aside * mirror, gunY + wayY * along + wayX * aside * mirror];
    put(RECT, ...on(0.15, 0.4), 0.64, 0.15, turn, gun);
    put(RECT, ...on(-0.01, 0.12), 0.352, 0.15, turn - mirror * (Math.PI / 2 + 0.26), gun);
    if (reloaded < 1) { put(PIE, ...on(0.72, 0.44), 0.5, 0.5, reloaded, AMMO); }
    else for (let i = 0; i < Math.min(bullets, 24); i += 1) put(RECT, ...on(0.55 + Math.floor(i / 4) * 0.2, 0.44 + (i % 4 - (Math.min(most, 4) - 1) / 2) * 0.2), 0.16, 0.16, turn, AMMO);
    if (blocking) put(RING, x, y, 3.6 * radius, 0.12, 0, SHIELD.map((n) => n * 3));
    // The health bar hangs on a spring above.
    const bar = was.bar, step = Math.min(time, 0.03);
    bar[2] += (x + moved[0] * 0.02 - bar[0]) * step * 800 - bar[2] * 20 * step; bar[3] += (y + moved[1] * 0.02 - bar[1]) * step * 800 - bar[3] * 20 * step;
    bar[0] += bar[2] * step; bar[1] += bar[3] * step;
    if (health < was.left - 1e-4) was.since = 0;
    was.left = health; was.since += time;
    if (was.since > 0.5 || health > was.lost) was.lost += (health - was.lost) * (1 - Math.exp(-15 * time));
    const [bx, by, wide, high] = [bar[0], bar[1] + 0.851 * scale, 1.376 * scale, 0.092 * scale];
    bars.push(() => {
      put(RECT, bx, by, 1.466 * scale, 0.182 * scale, 0, BAR.back);
      for (const [part, colour] of [[was.lost, BAR.lost], [health, BAR.left]]) { const full = Math.min(Math.max(part, 0), 1); put(RECT, bx - wide * (1 - full) / 2, by, wide * full, high, 0, colour); }
    });
  }

  let [ground, rounds] = [[], []];
  let turned = 0;
  /** A new map: its ground as the page has it (corners, and circles), and a look drawn by lot. */
  function setMap(corners, circles) {
    ground = [];
    for (let i = 0; i < corners.length; i += 8) {
      const [ax, ay, bx, by, cx, cy] = corners.slice(i, i + 6);
      ground.push([(ax + cx) / 2, (ay + cy) / 2, Math.hypot(bx - ax, by - ay), Math.hypot(cx - bx, cy - by), Math.atan2(by - ay, bx - ax)]);
    }
    rounds = [];
    for (let i = 0; i < circles.length; i += 3) rounds.push([...circles.slice(i, i + 3)]);
    asked = nextArt;
    dress(asked);
    [nextArt, slices] = [byLot(), null];
  }

  function drawThing([kind, x, y, turn, wide, high]) {
    if (kind >= 10 && kind < 14) return;
    if (kind === 5) put(WINDOW + DISC, x, y, 2 * wide, 2 * wide, 0, BALL, WOOD_OVER);
    else if (kind === 6 || kind === 7) put(WINDOW + FRAME, x, y, wide, high, turn, WOOD, WOOD_OVER);
    else put(WINDOW + RECT, x, y, wide, high, turn, WOOD, kind < 100 ? WOOD_OVER : 0);
  }

  /** CardChoiceVisuals: the one who chooses, large, a hand at the card before them (`to`, where it is in the picture). */
  const reach = [0, 0];
  function drawChooser(number, to, time) {
    const { radius, top } = LARGE, scale = radius / 0.585, [x, y] = [0, top - radius], skin = SKINS[number], thick = 0.1 * scale;
    const part = 1 - Math.exp(-12 * time);
    reach[0] += (to[0] - reach[0]) * part; reach[1] += (to[1] - reach[1]) * part;
    const ahead = reach[0] >= 0 ? 1 : -1;
    limb(x + ahead * radius * 0.85, y + 1, x + ahead * (radius + 9), y - 2, reach[0], reach[1], thick, skin);
    limb(x - ahead * radius * 0.85, y + 1, x - ahead * (radius + 6), y - 6, x - ahead * (radius + 9.5), -13, thick, skin);
    put(DISC, x - ahead * (radius + 9.5), -13, 6.6, 6.6, 0, SHIELD);
    putPicture(`skin${number}`, x, y, 2 * radius, 2 * radius, 0, [1, 1, 1]);
    putPicture(`face${number}`, x, y, 1.5 * scale, 1.5 * scale, 0, [1, 1, 1]);
  }

  /** One picture of the game, `time` after the last one. `effects` adds what flies about, `jolt` is how far it is shaken;
   *  `choosing`: where the card is that is before who chooses. */
  function draw(seen, time, { effects, jolt = [0, 0], swung = [0, 0], split = 0, choosing = null } = {}) {
    lamp = [LIGHT.x + swung[0], LIGHT.y + swung[1]];
    const [fullWide, fullHigh] = [canvas.width, canvas.height];
    const unit = Math.min(fullWide / VIEW.x, fullHigh / VIEW.y) / 2;
    const [wide, high] = [Math.max(Math.round(VIEW.x * 2 * unit), 2), Math.max(Math.round(VIEW.y * 2 * unit), 2)];
    const [halfWide, halfHigh] = [Math.max(wide >> 1, 1), Math.max(high >> 1, 1)];
    const view = [VIEW.x, VIEW.y];
    clock += time;
    turned += time * 8.7;
    workAhead();
    if ((art === CHOOSING) !== Boolean(choosing)) dress(choosing ? CHOOSING : asked);
    gl.disable(gl.DEPTH_TEST);
    const main = target('main', wide, high, gl.RGBA16F);
    const inside = target('inside', halfWide, halfHigh, gl.RGBA16F);
    const behind = target('behind', halfWide, halfHigh, gl.RGBA16F);
    const shadow = target('shadow', halfWide, halfHigh, gl.R8);

    gl.enable(gl.BLEND);
    shapesDue -= time;
    if (shapesDue <= 0) {
      shapes(Math.min(SHAPES_EVERY - shapesDue, 0.2));
      shapesDue = SHAPES_EVERY;
      told = { view, screen: [halfWide, halfHigh], dot_: 1 / unit, inside: shadow.texture };
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      into(behind, [0, 0, 0, 1]);
      drawShapes(true);
      gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
      into(inside, [...GROUND, 1]);
      drawShapes(false);
    }

    if (choosing) drawSkin(seen.picker, 2 * LARGE.radius * unit, time);
    else for (let i = 0; i < seen.count; i += 1) if (seen.player(i)[0]) drawSkin(i, seen.player(i)[3] * 2.3 * unit, time);

    shadowMany = 0;
    if (choosing) shadeDisc(0, LARGE.top - LARGE.radius, LARGE.radius);
    else {
      for (const one of ground) shadeBox(...one);
      for (const one of rounds) shadeDisc(...one);
    }
    for (let i = 0; i < seen.things && !choosing; i += 1) { const [kind, x, y, turn, w, h] = seen.thing(i); if (kind !== 8 && kind !== 9) { if (h) shadeBox(x, y, w, h, turn); else shadeDisc(x, y, w); } }
    for (let i = 0; i < seen.count && !choosing; i += 1) { const [up, x, y, radius] = seen.player(i); if (up) shadeDisc(x, y, radius * 1.1); }
    into(shadow, [0, 0, 0, 0]);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.bindVertexArray(shadows);
    gl.bindBuffer(gl.ARRAY_BUFFER, shadowBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, shadowList.subarray(0, shadowMany * 6), gl.STREAM_DRAW);
    instruct(programs.shadow, { view, from: lamp, radius: LIGHT.radius });
    gl.drawArrays(gl.TRIANGLES, 0, shadowMany);

    gl.disable(gl.BLEND);
    gl.bindVertexArray(blank);
    into(main);
    instruct(programs.back, { shapes: behind.texture, shadow: shadow.texture, lamp: pictures.light, fog: FOG, scatter: SCATTER, ambient: AMBIENT, from: [...lamp, LIGHT.size, 0], view, power: LIGHT.power, thick: [FOG_THICK, SOFT], ...tableOf(art) });
    whole();

    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
    told = { view, screen: [wide, high], dot_: 1 / unit, inside: inside.texture };
    if (choosing) drawChooser(seen.picker, choosing, time);
    else drawPlay(seen, time, effects);
    send();
    glowAndGrade(main, [fullWide, fullHigh], jolt, SPLIT + split);
  }

  /** The map, what moves on it, and everybody on it. */
  function drawPlay(seen, time, effects) {
    const kit = { put, line, kinds: { RECT, DISC, OVAL, RING }, skins: SKINS };
    for (let i = 0; i < seen.ropes; i += 1) { const [ax, ay, bx, by, chain] = seen.rope(i); if (chain) line(ax, ay, bx, by, 0.2, CHAIN, 1); else line(ax, ay, bx, by, 0.1, ROPE, 0.549); }
    for (let i = 0; i < seen.things; i += 1) { const [kind, x, y, , w, h] = seen.thing(i); if (kind >= 10 && kind < 14) { const size = (h || 2 * w) * 1.37; putPicture('saw', x, y, size, size, turned, SAW); } }
    for (let i = 0; i < seen.things; i += 1) { const [kind, x, y, turn, w, h] = seen.thing(i); if (kind === 8 || kind === 9) put(RECT, x, y, w, h, turn, BEHIND); }
    // The game's layers, as its recording shows them: smoke, arms and guns and bullets, fire, bodies, and the walls over all of it.
    effects?.(kit, true);
    [bodies, bars] = [[], []];
    for (let i = 0; i < seen.count; i += 1) drawPlayer(seen.player(i), i, time);
    for (let i = 0; i < seen.shots; i += 1) {
      const [, x, y, vx, vy, radius] = seen.bullet(i), fast = Math.hypot(vx, vy), long = Math.max(fast * 0.03, radius * 2), turn = Math.atan2(vy, vx);
      put(TAIL, x - Math.cos(turn) * long / 2, y - Math.sin(turn) * long / 2, long, radius * 1.1, turn, TRAIL);
      put(DISC, x, y, radius * 1.1, radius * 1.1, 0, TRAIL);
    }
    effects?.(kit, false);
    for (const body of bodies) body();
    for (const [x, y, w, h, turn] of ground) put(WINDOW + RECT, x, y, w, h, turn, WOOD, 0);
    for (const [x, y, radius] of rounds) put(WINDOW + DISC, x, y, 2 * radius, 2 * radius, 0, WOOD, 0);
    for (let i = 0; i < seen.things; i += 1) { const thing = seen.thing(i); if (thing[0] !== 8 && thing[0] !== 9) drawThing(thing); }
    for (const bar of bars) bar();
    for (let i = 0; i < seen.fields; i += 1) {
      const [what, x, y, wide] = seen.field(i), colour = FIELDS[what] ?? SHIELD;
      if (what === BOMB) { put(DISC, x, y, 2 * wide, 2 * wide, 0, colour.map((n) => n * (1 + 3 * (Math.sin(clock * 30) > 0)))); continue; }
      put(DISC, x, y, 2 * wide, 2 * wide, 0, colour, 0.12);
      put(RING, x, y, 2 * wide, 0.14, 0, colour.map((n) => n * 2), 0.8);
    }
  }

  /** What is bright glows: smaller and smaller, and back up; then the colours of the main camera, and onto the page. */
  function glowAndGrade(main, [fullWide, fullHigh], jolt, apart) {
    const [wide, high] = [main.wide, main.high];
    const [halfWide, halfHigh] = [Math.max(wide >> 1, 1), Math.max(high >> 1, 1)];
    gl.disable(gl.BLEND);
    gl.bindVertexArray(blank);
    const steps = Math.log2(Math.max(halfWide, halfHigh)) + GLOW.far - 10, count = Math.min(Math.max(Math.floor(steps), 1), 8), spread = 0.5 + steps - Math.floor(steps);
    let [source, w, h] = [main, halfWide, halfHigh];
    const down = [];
    for (let i = 0; i < count; i += 1) {
      const next = target(`down${i}`, w, h, gl.RGBA16F);
      into(next);
      instruct(programs.bright, { picture: source.texture, dots: [0.5 / source.wide, 0.5 / source.high], from: i ? 0 : GLOW.from });
      whole();
      down.push(next);
      [source, w, h] = [next, Math.max(w >> 1, 1), Math.max(h >> 1, 1)];
    }
    for (let i = count - 2; i >= 0; i -= 1) {
      const next = target(`up${i}`, down[i].wide, down[i].high, gl.RGBA16F);
      into(next);
      instruct(programs.wider, { picture: source.texture, finer: down[i].texture, dots: [1 / source.wide, 1 / source.high], wide: spread });
      whole();
      source = next;
    }

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, fullWide, fullHigh);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.viewport((fullWide - wide) >> 1, (fullHigh - high) >> 1, wide, high);
    instruct(programs.last, { picture: main.texture, glow: source.texture, glows: GLOW.power, jolt: [jolt[0] / VIEW.x / 2, jolt[1] / VIEW.y / 2], apart: apart * 0.05, size: [wide, high], ...mainTable });
    whole();
  }
  return { setMap, draw, skins: SKINS, dress: (number) => { asked = ARTS[number]; dress(asked); } };
}
