/**
 * LAST HAND: the finished picture of a background goes over the graphics card, and nobody can tell. It is the door through
 * which the card will later lay a world's ground into the simulation's own sky, cell on cell.
 *
 * The visible canvas stays the plain 2D one it is: a canvas belongs to one kind of drawing for good, so a visible one of the
 * card's own would mean a new canvas, and a world begun anew, whenever the card is lost. The card draws on a hidden canvas of
 * its own in the same thread, one cell to one cell, and that is laid on the visible one with `drawImage`. Whatever goes wrong
 * with the card, `show` says false and the caller puts the same picture there the old way: the world never notices.
 *
 * Exactly the same: the picture goes up as whole numbers (RGBA8UI) and is read by cell (`texelFetch`), so nothing can smooth it
 * or change its colours. The hidden canvas holds colours already multiplied by their own see-throughness, as a 2D canvas does,
 * so the shader multiplies once, rounding as `putImageData` does, and `drawImage` only copies.
 *
 * Fetched only when `LAST_HAND.on` (`./last-hand-switch.ts`). Proved by `Temp/check-last-hand.cjs`.
 */

/** Draws between the sky and what lies before it: into the bound canvas, w by h cells, with its own depth (cleared, 24 bits or so). */
export type Land = (gl: WebGL2RenderingContext, w: number, h: number) => void;

/** `slow`: a picture that holds the thread longer than this (ms) sends the next ones the old way (`show`). */
export const CARE = {
  slow: 4,
  now: (): number => performance.now(),
  /** FLY THE LAND: a card the processor imitates counts too (its key's `soft`: for checks and films). */
  soft: false,
  /** ...and why the door gave no picture: the card is still making its program ready; or it is gone. */
  get waits(): boolean {
    return card !== null;
  },
  /** ...and the card itself, where there is one. */
  get card(): WebGL2RenderingContext | null {
    return card?.gl ?? null;
  },
  lost: (): boolean => card?.gl.isContextLost() ?? true,
  /** LAND FOR EVERYBODY: whether there is a card at all, looked for here if nobody has yet. */
  here: (): boolean => found() !== null,
  /** LAND FOR EVERYBODY: all that lies on the card let go, the card's hidden canvas with it. Whoever comes to the door next has another one found. (None here, or one that was lost: that stays so.) */
  end(): void {
    if (!card || card.gl.isContextLost()) return;
    card.gl.getExtension('WEBGL_lose_context')?.loseContext();
    card.canvas.width = card.canvas.height = 1;
    card = undefined;
  },
};

type Card = {
  gl: WebGL2RenderingContext;
  canvas: OffscreenCanvas;
  program: WebGLProgram;
  /** Null until the card says that the program is ready; nothing waits for it. */
  at: { high: WebGLUniformLocation | null; veil: WebGLUniformLocation | null } | null;
  late: { COMPLETION_STATUS_KHR: number } | null;
  texture: WebGLTexture | null;
  w: number;
  h: number;
};

const VERT = `#version 300 es
void main() { gl_Position = vec4(float((gl_VertexID << 1) & 2) * 2.0 - 1.0, float(gl_VertexID & 2) * 2.0 - 1.0, 0.0, 1.0); }`;

const FRAG = `#version 300 es
precision highp float;
precision highp int;
precision highp usampler2D;
uniform usampler2D picture;
uniform int high;
uniform bool veil;
out vec4 cell;
void main() {
  uvec4 p = texelFetch(picture, ivec2(int(gl_FragCoord.x), high - 1 - int(gl_FragCoord.y)), 0);
  if (veil && p.a == 0u) discard;
  cell = vec4((p.rgb * p.a * 2u + 255u) / 510u, p.a) / 255.0;
}`;

/** A card imitated by the processor is none: some say so by the caveat, some only by their name. */
const IMITATED = /swiftshader|llvmpipe|softpipe|software|basic render/i;

/** undefined: not looked for yet. null: none here, or it was lost; not looked for again. */
let card: Card | null | undefined;

function find(): Card | null {
  if (typeof OffscreenCanvas === 'undefined') return null;
  const canvas = new OffscreenCanvas(1, 1);
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    depth: true,
    stencil: false,
    failIfMajorPerformanceCaveat: !CARE.soft,
    powerPreference: 'high-performance',
  });
  if (gl === null) return null;
  const told = gl.getExtension('WEBGL_debug_renderer_info');
  if (!CARE.soft && IMITATED.test(String(gl.getParameter(told === null ? gl.RENDERER : told.UNMASKED_RENDERER_WEBGL)))) {
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return null;
  }
  const program = gl.createProgram();
  for (const [kind, text] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
    const shader = gl.createShader(kind);
    if (shader === null) return null;
    gl.shaderSource(shader, text);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  return { gl, canvas, program, at: null, late: gl.getExtension('KHR_parallel_shader_compile'), texture: null, w: 0, h: 0 };
}

/** The card, looked for once. */
function found(): Card | null {
  if (card === undefined) {
    card = find();
    if (card !== null) plain(card.gl);
  }
  return card;
}

/** The card's switches as the two passes here need them, whatever `land` left behind. */
function plain(gl: WebGL2RenderingContext): void {
  for (const off of [gl.BLEND, gl.CULL_FACE, gl.DEPTH_TEST, gl.DITHER, gl.POLYGON_OFFSET_FILL, gl.RASTERIZER_DISCARD, gl.SAMPLE_ALPHA_TO_COVERAGE, gl.SAMPLE_COVERAGE, gl.SCISSOR_TEST, gl.STENCIL_TEST]) gl.disable(off);
  gl.colorMask(true, true, true, true);
  gl.depthMask(true);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.bindVertexArray(null);
  gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
  for (const zero of [gl.UNPACK_FLIP_Y_WEBGL, gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, gl.UNPACK_ROW_LENGTH, gl.UNPACK_SKIP_ROWS, gl.UNPACK_SKIP_PIXELS]) gl.pixelStorei(zero, 0);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindSampler(0, null);
}

/** One picture over the whole canvas; with `veil`, its empty cells leave what is there. */
function pass(c: Card, at: NonNullable<Card['at']>, image: ImageData, veil: boolean): void {
  const { gl } = c;
  gl.useProgram(c.program);
  gl.uniform1i(at.high, c.h);
  gl.uniform1i(at.veil, veil ? 1 : 0);
  gl.bindTexture(gl.TEXTURE_2D, c.texture);
  gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, c.w, c.h, gl.RGBA_INTEGER, gl.UNSIGNED_BYTE, image.data);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}

/**
 * The door: the sky `behind`, then whatever `land` draws, then what lies before it (`front`, as large as `behind`: clouds seen
 * from above, words). Every cell is the one or the other, never a mixture. The hidden canvas with the finished picture, good
 * until this turn of the thread ends; or null where there is no card, or none just now.
 */
export function lastHand(behind: ImageData, land: Land | null, front: ImageData | null): OffscreenCanvas | null {
  found();
  if (!card) return null;
  const { gl, program } = card;
  if (gl.isContextLost()) {
    card = null;
    return null;
  }
  if (card.at === null) {
    if (card.late !== null && gl.getProgramParameter(program, card.late.COMPLETION_STATUS_KHR) !== true) return null;
    if (gl.getProgramParameter(program, gl.LINK_STATUS) !== true) {
      card = null;
      return null;
    }
    card.at = { high: gl.getUniformLocation(program, 'high'), veil: gl.getUniformLocation(program, 'veil') };
  }
  if (card.w !== behind.width || card.h !== behind.height) {
    card.w = card.canvas.width = behind.width;
    card.h = card.canvas.height = behind.height;
    gl.deleteTexture(card.texture);
    card.texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, card.texture);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8UI, card.w, card.h);
    for (const which of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, which, gl.NEAREST);
    gl.viewport(0, 0, card.w, card.h);
  }
  pass(card, card.at, behind, false);
  if (land !== null) {
    gl.clearDepth(1);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    land(gl, card.w, card.h);
    plain(gl);
    gl.viewport(0, 0, card.w, card.h);
  }
  if (front !== null) pass(card, card.at, front, true);
  return card.canvas;
}

/** How many pictures go the old way after a slow one: twice as many each time, half as many after a quick one. */
let penalty = 0;
let resting = 0;

/** The picture, by the card, onto the visible canvas. False: it isn't there (or may not be), put it there the old way. */
export function show(context: OffscreenCanvasRenderingContext2D, image: ImageData): boolean {
  if (card === null) return false;
  if (resting > 0) {
    resting -= 1;
    return false;
  }
  const start = CARE.now();
  const picture = lastHand(image, null, null);
  if (picture === null) return false;
  // 'copy': an empty cell empties the one under it, as `putImageData` does.
  context.globalCompositeOperation = 'copy';
  context.imageSmoothingEnabled = false;
  context.drawImage(picture, 0, 0);
  context.globalCompositeOperation = 'source-over';
  if (CARE.now() - start > CARE.slow) resting = penalty = Math.min(1024, Math.max(1, penalty * 2));
  else penalty >>= 1;
  // Lost while it drew: what was laid down may be empty.
  return !(card?.gl.isContextLost() ?? true);
}
