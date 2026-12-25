// The card's sums against the processor's: the same ways through the air, both worked out, how far apart in steps of 255. Chromium draws in software here: the sums are the card's language, the machine isn't a graphics card.
const { chromium } = require('playwright');
module.exports = async (A, airs, ways, text = A.VEIL_FOR_CARD) => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const page = await b.newPage(), w = 256, h = Math.ceil(ways.length / 256), put = new Float32Array(w * h * 4); ways.forEach((v, i) => put.set(v, i * 4)); let worst = 0, at = null;
    for (const air of airs) {
      const got = await page.evaluate(({ text, put, w, h, u }) => {
        const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('webgl2'); if (!g || !g.getExtension('EXT_color_buffer_float')) throw new Error('no card');
        const s = (t, x) => { const o = g.createShader(t); g.shaderSource(o, x); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(o)); return o; }, p = g.createProgram();
        g.attachShader(p, s(g.VERTEX_SHADER, '#version 300 es\nvoid main() { gl_Position = vec4(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0, 0.0, 1.0); }'));
        g.attachShader(p, s(g.FRAGMENT_SHADER, `#version 300 es\nprecision highp float; uniform highp sampler2D uWays; out vec4 o;\n${text}\nvoid main() { vec4 w = texelFetch(uWays, ivec2(gl_FragCoord.xy), 0); o = vec4(oneVeil(w.x, w.y, w.z), 1.0); }`)); g.linkProgram(p); g.useProgram(p);
        const tex = (d) => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA32F, w, h, 0, g.RGBA, g.FLOAT, d); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.NEAREST); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.NEAREST); return t; };
        const out = tex(null), f = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, out, 0); tex(new Float32Array(put)); g.viewport(0, 0, w, h);
        g.uniform4fv(g.getUniformLocation(p, 'uAirClean'), u.uAirClean); g.uniform4fv(g.getUniformLocation(p, 'uAirLow'), u.uAirLow); g.uniform2fv(g.getUniformLocation(p, 'uAirBend'), u.uAirBend);
        g.drawArrays(g.TRIANGLES, 0, 3); const r = new Float32Array(w * h * 4); g.readPixels(0, 0, w, h, g.RGBA, g.FLOAT, r); if (g.getError()) throw new Error('the card failed'); return Array.from(r);
      }, { text, put: Array.from(put), w, h, u: A.airForCard(air) });
      const o = [0, 0, 0]; ways.forEach((v, i) => { A.veil(air, v[0], v[1], v[2], o); for (let c = 0; c < 3; c += 1) { const e = Math.abs(o[c] - got[i * 4 + c]) * 255; if (!(e <= worst)) { worst = e; at = v; } } });
    }
    return { worst, at };
  } finally { await b.close(); }
};
