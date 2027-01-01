/**
 * THE CARD'S PROGRAMS, TRANSLATED IN THE BACKGROUND. Whoever asks a program how it came out, for the places of its words, or draws with it, waits until the card has translated it: up to half a minute for the longest, with the page standing still. So all are handed over at
 * once, and before each picture those still out are asked ONE thing, whether they are done, which waits for nothing (`KHR_parallel_shader_compile`). Only a program that says yes is asked anything else. A card that can't say so is waited for, as it always was.
 * A second half: a program with SEVERAL outputs is translated again when it is first drawn with. A long one writes one picture of whole numbers, and a small one takes it apart (`words.ts`, skinF and `apart`).
 */
export type Program = { p: WebGLProgram; at: Record<string, WebGLUniformLocation | null> };

export class Programs {
  /** Those that are done, by name. */
  readonly done: Record<string, Program> = {};
  private readonly out = new Map<string, WebGLProgram>();
  /** Can this card say so? */
  get says(): boolean { return this.can !== null; }
  private readonly can: { COMPLETION_STATUS_KHR: number } | null;
  /** `texts`: name, then its corners' words and its cells'; the longest had best stand first. `whose`: named where one fails. */
  constructor(readonly gl: WebGL2RenderingContext, readonly whose: string, texts: Iterable<readonly [string, readonly [string, string]]>) {
    this.can = gl.getExtension('KHR_parallel_shader_compile') as { COMPLETION_STATUS_KHR: number } | null;
    for (const [name, [v, f]] of texts) this.out.set(name, linked(gl, v, f));
    if (this.can === null) this.look();
  }
  /** Asked before each picture. True: all are done. */
  look(): boolean {
    const { gl, can } = this; if (this.out.size === 0) return true; if (gl.isContextLost()) return false;
    for (const [name, p] of this.out) if (can === null || gl.getProgramParameter(p, can.COMPLETION_STATUS_KHR) === true) { this.done[name] = told(gl, p, `${this.whose} ${name}`); this.out.delete(name); }
    return this.out.size === 0;
  }
  /** Are these done? */
  has(names: readonly string[]): boolean { return names.every((n) => this.done[n] !== undefined); }
}
/** Handed over, and asked nothing. */
export function linked(gl: WebGL2RenderingContext, v: string, f: string): WebGLProgram {
  const p = gl.createProgram() as WebGLProgram; for (const [kind, text] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as const) { const s = gl.createShader(kind) as WebGLShader; gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(p, s); } gl.linkProgram(p); return p;
}
/** How it came out, and where its words are. (This waits, if it isn't done.) */
export function told(gl: WebGL2RenderingContext, p: WebGLProgram, name: string): Program {
  if (gl.getProgramParameter(p, gl.LINK_STATUS) !== true && !gl.isContextLost()) throw new Error(`${name}: ${gl.getProgramInfoLog(p)} ${(gl.getAttachedShaders(p) ?? []).map((s) => gl.getShaderInfoLog(s)).join(' ')}`);
  const at: Program['at'] = {}, many = (gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) as number) || 0; for (let k = 0; k < many; k += 1) { const u = gl.getActiveUniform(p, k); if (u !== null) at[u.name.replace('[0]', '')] = gl.getUniformLocation(p, u.name); }
  return { p, at };
}
