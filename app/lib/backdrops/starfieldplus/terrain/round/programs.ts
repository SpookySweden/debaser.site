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
    for (const [name, text] of texts) this.add(name, text);
    if (this.can === null) this.look();
  }
  /** One more, handed over and asked nothing. */
  add(name: string, [v, f]: readonly [string, string]): void { this.out.set(name, linked(this.gl, v, f)); }
  /** Asked before each picture. True: all are done. */
  look(): boolean {
    const { gl, can } = this; if (this.out.size === 0) return true; if (gl.isContextLost()) return false;
    for (const [name, p] of this.out) if (can === null || gl.getProgramParameter(p, can.COMPLETION_STATUS_KHR) === true) { this.done[name] = told(gl, p, `${this.whose} ${name}`); this.out.delete(name); }
    return this.out.size === 0;
  }
  /** Are these done? */
  has(names: readonly string[]): boolean { return names.every((n) => this.done[n] !== undefined); }
}
/** Where a program is drawn with: into what, with which corners, and three of them drawn. */
export type Use = { into: WebGLFramebuffer | null; w: number; h: number; corners: WebGLVertexArrayObject; go: () => void };
/**
 * SMALL BITES: of the work that is done beforehand, while the picture goes on, one piece in so many pictures. Whoever has some to do shares one of these, so that no two pieces fall into pictures close together.
 */
export class Bites {
  private gone = 0;
  constructor(private readonly every: number) {}
  /** May a program be used for the first time by now? (Not before the land's own longest one is there: the card has no hands free for a second one.) Handed over they may be. */
  uses = false;
  /** Once a picture. */
  picture(): void { this.gone += 1; }
  /** Is it time for one? (Then it is taken.) */
  take(): boolean { if (this.gone < this.every) return false; this.gone = 0; return true; }
}
/**
 * MORE PROGRAMS, FOR WHAT SOMEBODY BEGINS TO DO WHILE THE PICTURE GOES ON (the hand's rocks and lakes). Translated in the background like the others, and then each USED ONCE, on one face of nothing, before any is given out: a card may put a program together only when it is first drawn
 * with, and for what it is then drawn into; so it is used just there (`Use`).
 * A BITE AT A TIME (`Bites`): one program is handed over, or one used for the first time, and some pictures go by before the next; and while the card is at a first use nothing is asked of any, for the answer would stand in line behind it. No picture is left out meanwhile.
 * (A card that can't say when a program is done is waited for as ever, one program a bite, and it counts at once.)
 */
export class Ahead {
  private readonly programs: Programs;
  private readonly left: string[];
  /** Those not handed over yet. */
  private readonly texts: (readonly [string, readonly [string, string]])[];
  private fence: { name: string; sync: WebGLSync } | null = null;
  /** Those that may be drawn with. */
  readonly done: Record<string, Program> = {};
  /** `more`, `own`: programs somebody else had translated, which have never been drawn with. */
  constructor(readonly gl: WebGL2RenderingContext, whose: string, texts: Readonly<Record<string, readonly [string, string]>>, private readonly bites: Bites, private readonly more: readonly string[] = [], private readonly own: (name: string) => Program | undefined = () => undefined) { this.programs = new Programs(gl, whose, []); this.texts = Object.entries(texts); this.left = [...more, ...Object.keys(texts)]; }
  get ready(): boolean { return this.left.length === 0; }
  /** Is the card still putting one together? */
  private through(): boolean { const { gl, fence } = this; if (fence === null || gl.isContextLost()) return false; if (gl.getSyncParameter(fence.sync, gl.SYNC_STATUS) !== gl.SIGNALED) return true; gl.deleteSync(fence.sync); this.fence = null; this.give(fence.name); return false; }
  private its(name: string): Program | undefined { return this.more.includes(name) ? this.own(name) : this.programs.done[name]; }
  private give(name: string): void { this.done[name] = this.its(name) as Program; this.left.splice(this.left.indexOf(name), 1); }
  /** Once a picture, before anything is drawn. `where`: null as long as there is no such place yet. */
  look(where: (name: string) => Use | null): void {
    const { gl, left } = this; if (left.length === 0 || gl.isContextLost() || this.through()) return; this.programs.look();
    if (!this.programs.says) { for (const name of [...left]) if (this.its(name) !== undefined) this.give(name); }
    else if (this.bites.uses) for (const name of left) { const p = this.its(name), use = p === undefined ? null : where(name); if (p === undefined || use === null) continue; if (!this.bites.take()) return; once(gl, p, use); const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); if (sync === null) this.give(name); else this.fence = { name, sync }; return; }
    if (this.texts.length > 0 && this.bites.take()) { const [name, text] = this.texts.shift() as Ahead['texts'][number]; this.programs.add(name, text); }
  }
}
/** One face of nothing drawn with a program: it is told nothing, so all its corners lie in one place; each kind of picture it reads has a place of its own, empty. All of it is put back. */
function once(gl: WebGL2RenderingContext, { p }: Program, use: Use): void {
  gl.useProgram(p); const kinds = new Map<number, number>(), reads: (readonly [WebGLUniformLocation | null, number])[] = [], simple = new Set<number>([gl.FLOAT, gl.FLOAT_VEC2, gl.FLOAT_VEC3, gl.FLOAT_VEC4, gl.FLOAT_MAT2, gl.FLOAT_MAT3, gl.FLOAT_MAT4, gl.INT, gl.INT_VEC2, gl.INT_VEC3, gl.INT_VEC4, gl.UNSIGNED_INT, gl.UNSIGNED_INT_VEC2, gl.UNSIGNED_INT_VEC3, gl.UNSIGNED_INT_VEC4, gl.BOOL]);
  for (let k = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) as number; k < n; k += 1) { const u = gl.getActiveUniform(p, k); if (u === null || simple.has(u.type)) continue; if (!kinds.has(u.type)) kinds.set(u.type, kinds.size); for (let j = 0; j < u.size; j += 1) reads.push([gl.getUniformLocation(p, u.size > 1 ? u.name.replace('[0]', `[${j}]`) : u.name), kinds.get(u.type) as number]); }
  for (const [at, unit] of reads) gl.uniform1i(at, unit); for (let k = 0; k < kinds.size; k += 1) { gl.activeTexture(gl.TEXTURE0 + k); for (const t of [gl.TEXTURE_2D, gl.TEXTURE_2D_ARRAY]) gl.bindTexture(t, null); }
  gl.bindVertexArray(use.corners); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); if (use.into !== null) gl.bindFramebuffer(gl.FRAMEBUFFER, use.into); gl.viewport(0, 0, use.w, use.h); use.go();
  for (const [at] of reads) gl.uniform1i(at, 0); gl.bindVertexArray(null); gl.activeTexture(gl.TEXTURE0);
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
