"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Programs = void 0;
exports.linked = linked;
exports.told = told;
class Programs {
    /** Can this card say so? */
    get says() { return this.can !== null; }
    /** `texts`: name, then its corners' words and its cells'; the longest had best stand first. `whose`: named where one fails. */
    constructor(gl, whose, texts) {
        this.gl = gl;
        this.whose = whose;
        /** Those that are done, by name. */
        this.done = {};
        this.out = new Map();
        this.can = gl.getExtension('KHR_parallel_shader_compile');
        for (const [name, [v, f]] of texts)
            this.out.set(name, linked(gl, v, f));
        if (this.can === null)
            this.look();
    }
    /** Asked before each picture. True: all are done. */
    look() {
        const { gl, can } = this;
        if (this.out.size === 0)
            return true;
        if (gl.isContextLost())
            return false;
        for (const [name, p] of this.out)
            if (can === null || gl.getProgramParameter(p, can.COMPLETION_STATUS_KHR) === true) {
                this.done[name] = told(gl, p, `${this.whose} ${name}`);
                this.out.delete(name);
            }
        return this.out.size === 0;
    }
    /** Are these done? */
    has(names) { return names.every((n) => this.done[n] !== undefined); }
}
exports.Programs = Programs;
/** Handed over, and asked nothing. */
function linked(gl, v, f) {
    const p = gl.createProgram();
    for (const [kind, text] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
        const s = gl.createShader(kind);
        gl.shaderSource(s, text);
        gl.compileShader(s);
        gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    return p;
}
/** How it came out, and where its words are. (This waits, if it isn't done.) */
function told(gl, p, name) {
    if (gl.getProgramParameter(p, gl.LINK_STATUS) !== true && !gl.isContextLost())
        throw new Error(`${name}: ${gl.getProgramInfoLog(p)} ${(gl.getAttachedShaders(p) ?? []).map((s) => gl.getShaderInfoLog(s)).join(' ')}`);
    const at = {}, many = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0;
    for (let k = 0; k < many; k += 1) {
        const u = gl.getActiveUniform(p, k);
        if (u !== null)
            at[u.name.replace('[0]', '')] = gl.getUniformLocation(p, u.name);
    }
    return { p, at };
}
