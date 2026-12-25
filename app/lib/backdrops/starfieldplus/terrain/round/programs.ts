/**
 * THE CARD'S PROGRAMS, TRANSLATED IN THE BACKGROUND (docs/lanes/the-line/FEEDBACK.md, 14:08Z). A card takes seconds to translate a long one, and whoever asks how it came out, where its numbers go or draws with it before it is
 * done stands still that long. So all are told at once, the longest first, and before a picture each that isn't done is asked one thing only: whether it is. A card that can't say so is waited for, as ever.
 */
export type Program = { p: WebGLProgram; at: Record<string, WebGLUniformLocation | null> };

/** One told to the card; nothing is asked. */
export function told(gl: WebGL2RenderingContext, v: string, f: string): WebGLProgram {
  const p = gl.createProgram() as WebGLProgram;
  for (const [kind, text] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as const) { const s = gl.createShader(kind) as WebGLShader; gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(p, s); }
  gl.linkProgram(p);
  return p;
}
type Can = { COMPLETION_STATUS_KHR: number } | null;
const cans = new WeakMap<WebGL2RenderingContext, { can: Can }>();
/** What a card says it by, if it can say it. (Asked once: the question itself takes a while.) */
export function sayer(gl: WebGL2RenderingContext): Can { let c = cans.get(gl); if (c === undefined) cans.set(gl, (c = { can: gl.getExtension('KHR_parallel_shader_compile') as Can })); return c.can; }
/** May it be asked by now? (Asking this never waits.) */
export function done(gl: WebGL2RenderingContext, p: WebGLProgram): boolean { const can = sayer(gl); return can === null || gl.getProgramParameter(p, can.COMPLETION_STATUS_KHR) === true; }
/** One that is done: did it come out, and where do its numbers go? */
export function opened(gl: WebGL2RenderingContext, name: string, p: WebGLProgram): Program {
  if (gl.getProgramParameter(p, gl.LINK_STATUS) !== true && !gl.isContextLost()) throw new Error(`${name}: ${gl.getProgramInfoLog(p)} ${(gl.getAttachedShaders(p) ?? []).map((s) => gl.getShaderInfoLog(s)).join(' ')}`);
  const at: Program['at'] = {}, many = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) as number;
  for (let k = 0; k < (many || 0); k += 1) { const u = gl.getActiveUniform(p, k); if (u !== null) at[u.name.replace('[0]', '')] = gl.getUniformLocation(p, u.name); }
  return { p, at };
}

/** A drawer's programs by name: `P` has those that are ready. */
export class Programs {
  readonly P: Record<string, Program> = {};
  private readonly out = new Map<string, WebGLProgram>();
  constructor(private readonly gl: WebGL2RenderingContext, private readonly texts: Readonly<Record<string, readonly [string, string]>>) {}
  /** These are wanted: what hasn't been told yet is told now, in this order. */
  want(names: readonly string[]): void { for (const n of names) if (this.P[n] === undefined && !this.out.has(n)) this.out.set(n, told(this.gl, this.texts[n][0], this.texts[n][1])); }
  /** Before a picture. `wait`: whether or not they are done. One is opened a picture at the most, unless one waits. */
  look(wait: boolean): void { for (const [n, p] of this.out) if (wait || done(this.gl, p)) { this.out.delete(n); this.P[n] = opened(this.gl, n, p); if (!wait) return; } }
  has(names: readonly string[]): boolean { return names.every((n) => this.P[n] !== undefined); }
}
