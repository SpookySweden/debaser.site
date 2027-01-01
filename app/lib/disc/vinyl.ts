/**
 * The record itself (docs/disc.md, "The vinyl"): one small shader in big square pixels. Grooves, the light that stays still
 * while the record turns under it, and the field round it, each a choice between two or three flat inks by an ordered
 * dither: no greys, no gradients, the way the rest of the site is dithered. Its colours are handed in from the theme's
 * tokens. Without WebGL it says so and the plain disc in disc.css is seen instead.
 */
export type Ink = readonly [number, number, number];

export type VinylLook = {
  /** Centre and radius on the screen now, in CSS pixels. */
  x: number;
  y: number;
  radius: number;
  /** The rim's angle (the names') and the record's own (the names' and its turning with the music). */
  rim: number;
  record: number;
  /** The field's two inks and how far the second has come, 0 to 1; the same for the light on the vinyl. */
  fieldA: Ink;
  fieldB: Ink;
  lightA: Ink;
  lightB: Ink;
  mix: number;
  /** The page's paper, and how far the grooves have turned into it. */
  paper: Ink;
  page: number;
  /** 1 face on, 0 edge on: turning the record over. */
  face: number;
  /** How hard it is pushed, 0 to 1: the light widens with speed. */
  rush: number;
  /** Each place a record of its own (`?alive=1`): where the next one lies from this one, in CSS pixels; its light is `lightB`. */
  next?: { x: number; y: number };
};

const VERTEX = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';

const FRAGMENT = `
precision highp float;
uniform vec2 uSize;
uniform float uCell;
uniform vec3 uDisc;
uniform float uRim, uRecord, uMix, uPage, uFace, uRush, uOwn;
uniform vec2 uNext;
uniform vec3 uFieldA, uFieldB, uLightA, uLightB, uPaper, uVinyl, uHot;

float b2(vec2 a){ a = floor(a); return fract(a.x / 2. + a.y * a.y * .75); }
float b4(vec2 a){ return b2(.5 * a) * .25 + b2(a); }
float b8(vec2 a){ return b4(.5 * a) * .25 + b2(a); }

float lobe(float a, float at, float tight){ return pow(abs(cos(a - at)), tight); }

void main(){
  vec2 cell = vec2(gl_FragCoord.x, uSize.y - gl_FragCoord.y) - .5;
  float d = b8(cell) + 1. / 128.;
  vec2 q = (cell + .5) * uCell - uDisc.xy;
  // Of two records side by side, the nearer one is the one that is seen here.
  float other = uOwn * step(length(q - uNext), length(q));
  vec2 whole = q;
  q -= uNext * other;
  float flat_ = max(uFace, .02);
  vec2 v = vec2(q.x / flat_, q.y);
  float r = length(v) / uDisc.z;
  float a = atan(v.y, v.x);

  // The field: the next place's ink sweeps in round the record, both ways at once, from the foot up.
  float round_ = abs(mix(a, atan(whole.y, whole.x), uOwn) + 1.5708); round_ = min(round_, 6.2832 - round_) / 3.1416;
  float come = clamp(uMix * 1.7 - (1. - round_) * .7, 0., 1.);
  vec3 field = come > d ? uFieldB : uFieldA;
  vec3 light = mix(uMix, other, uOwn) > d ? uLightB : uLightA;

  if (r > 1.) { gl_FragColor = vec4(field, 1.); return; }

  float rec = a - uRecord;
  float rim = a - uRim;
  // Grooves: bands of fine rings, with the smooth gaps between songs.
  float ring = .5 + .5 * sin(r * 190.);
  float song = smoothstep(.0, .012, abs(r - .43)) * smoothstep(.0, .012, abs(r - .565)) * smoothstep(.0, .012, abs(r - .72));
  float warp = .5 + .25 * sin(rec * 3. + r * 9.) + .25 * sin(rec * 7. - r * 17.);
  float wide = mix(1., .45, uRush);
  float shine = lobe(a, -1.02, 34. * wide) * .95 + lobe(a, -.62, 90. * wide) * .5 + lobe(a, 1.9, 60. * wide) * .35;
  shine *= mix(.55, 1.05, warp) * mix(.45, 1., ring) * mix(.2, 1., song);
  shine += .01 + .2 * smoothstep(.78, 1., ring) * (.55 + .45 * warp);
  shine *= smoothstep(.27, .34, r) * .35 + .65;
  // A record of its own is pressed in its own colour.
  shine += uOwn * (.06 + .34 * smoothstep(.35, .9, ring)) * mix(.35, 1., song);

  vec3 ink = shine > d ? light : uVinyl;
  if (shine > .8 + d * .55) ink = uHot;

  // The rim the names are printed on: bare vinyl, with the platter's dots running round its edge.
  if (r > .83) {
    ink = uVinyl;
    float dots = fract(rim * 72. / 6.28318);
    if (r > .965 && r < .986 && dots < .5) ink = light;
    if (r < .838) ink = light;
  }

  // Coming near, the grooves thin out into the page's paper, from the middle outwards.
  float pageAt = clamp(uPage * 1.5 - r * .5, 0., 1.);
  if (pageAt > d) ink = uPaper;

  gl_FragColor = vec4(ink, 1.);
}`;

const NAMES = ['uSize', 'uCell', 'uDisc', 'uRim', 'uRecord', 'uMix', 'uPage', 'uFace', 'uRush', 'uFieldA', 'uFieldB', 'uLightA', 'uLightB', 'uPaper', 'uVinyl', 'uHot', 'uOwn', 'uNext'] as const;

export class Vinyl {
  private gl: WebGLRenderingContext;
  private at: Record<(typeof NAMES)[number], WebGLUniformLocation | null>;
  private cell = 2;

  private constructor(
    private canvas: HTMLCanvasElement,
    gl: WebGLRenderingContext,
    program: WebGLProgram,
  ) {
    this.gl = gl;
    this.at = Object.fromEntries(NAMES.map((name) => [name, gl.getUniformLocation(program, name)])) as Vinyl['at'];
  }

  /**
   * The record on this canvas, told once the card has it ready; null where the browser cannot draw it. Asked for its result at once,
   * the browser stands still until the card has made the picture's program, in the middle of the page's start. Returns how to call it off.
   */
  static on(canvas: HTMLCanvasElement, tell: (vinyl: Vinyl | null) => void): () => void {
    const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power', preserveDrawingBuffer: false });
    const none = () => {
      tell(null);
      return () => undefined;
    };
    if (gl === null) return none();
    const shader = (kind: number, text: string) => {
      const made = gl.createShader(kind);
      if (made === null) return null;
      gl.shaderSource(made, text);
      gl.compileShader(made);
      return made;
    };
    const vertex = shader(gl.VERTEX_SHADER, VERTEX);
    const fragment = shader(gl.FRAGMENT_SHADER, FRAGMENT);
    const program = gl.createProgram();
    if (vertex === null || fragment === null || program === null) return none();
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.bindAttribLocation(program, 0, 'p');
    gl.linkProgram(program);
    const side = gl.getExtension('KHR_parallel_shader_compile');
    let timer = 0;
    const look = () => {
      if (!gl.isContextLost() && side !== null && gl.getProgramParameter(program, side.COMPLETION_STATUS_KHR) === false) timer = window.setTimeout(look, 16);
      else tell(gl.getProgramParameter(program, gl.LINK_STATUS) ? Vinyl.made(canvas, gl, program) : null);
    };
    timer = window.setTimeout(look, 0);
    return () => window.clearTimeout(timer);
  }

  private static made(canvas: HTMLCanvasElement, gl: WebGLRenderingContext, program: WebGLProgram): Vinyl {
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    return new Vinyl(canvas, gl, program);
  }

  /** `cell`: how many CSS pixels wide one of the record's own pixels is. */
  size(w: number, h: number, cell: number, vinyl: Ink, hot: Ink) {
    const { gl, canvas, at } = this;
    this.cell = cell;
    const across = Math.ceil(w / cell);
    const down = Math.ceil(h / cell);
    if (canvas.width !== across || canvas.height !== down) {
      canvas.width = across;
      canvas.height = down;
    }
    // The canvas is a whole number of its own pixels, a hair past the screen's edge rather than stretched to it.
    canvas.style.width = `${across * cell}px`;
    canvas.style.height = `${down * cell}px`;
    gl.viewport(0, 0, across, down);
    gl.uniform2f(at.uSize, across, down);
    gl.uniform1f(at.uCell, cell);
    gl.uniform3fv(at.uVinyl, vinyl);
    gl.uniform3fv(at.uHot, hot);
  }

  draw(look: VinylLook) {
    const { gl, at } = this;
    gl.uniform3f(at.uDisc, look.x, look.y, look.radius);
    gl.uniform1f(at.uRim, look.rim % (Math.PI * 2));
    gl.uniform1f(at.uRecord, look.record % (Math.PI * 2));
    gl.uniform1f(at.uMix, look.mix);
    gl.uniform1f(at.uPage, look.page);
    gl.uniform1f(at.uFace, look.face);
    gl.uniform1f(at.uRush, look.rush);
    gl.uniform1f(at.uOwn, look.next === undefined ? 0 : 1);
    gl.uniform2f(at.uNext, look.next?.x ?? 0, look.next?.y ?? 0);
    gl.uniform3fv(at.uFieldA, look.fieldA);
    gl.uniform3fv(at.uFieldB, look.fieldB);
    gl.uniform3fv(at.uLightA, look.lightA);
    gl.uniform3fv(at.uLightB, look.lightB);
    gl.uniform3fv(at.uPaper, look.paper);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /** Gives the browser its drawing back once the canvas is gone: it keeps only so many, and takes the oldest away. */
  release() {
    const { gl, canvas } = this;
    window.setTimeout(() => {
      if (!canvas.isConnected) gl.getExtension('WEBGL_lose_context')?.loseContext();
    }, 0);
  }

  get pixel() {
    return this.cell;
  }
}
