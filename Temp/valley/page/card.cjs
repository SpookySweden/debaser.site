// THE VALLEY'S PAGE: the graphics card, by WebGL2. This file and shaders.cjs are all that knows it: the page hands over plain rows of numbers (`ground`, `list`, `water`, `field`) and an eye (`draw`), so a card reached another
// way (WebGPU) can take their place with nothing else touched. No library: what is used of the card is some forty calls, and a library's scene, its materials and its lights would all be switched off.
const { programs, ball } = require('./shaders.cjs'), { TILE, STONE, TUFT } = require('./lists.cjs');
const NEARS = 320, SIDE = 160; // (texels along a kept square: the finest squares, and the others)

module.exports = function card(canvas, seed, W) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance', preserveDrawingBuffer: true });
  if (!gl) return null;
  gl.getExtension('OES_texture_float_linear'); const halfs = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'); void halfs;
  const name = (() => { const e = gl.getExtension('WEBGL_debug_renderer_info'); return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER); })(), clock = gl.getExtension('EXT_disjoint_timer_query_webgl2');
  // ---- Programs, all sent off at once and asked for only when they are ready, so that nothing waits on them.
  const P = {}, texts = programs(seed, W), late = gl.getExtension('KHR_parallel_shader_compile');
  for (const [k, [v, f]] of Object.entries(texts)) { const make = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; }, a = make(gl.VERTEX_SHADER, v), b = make(gl.FRAGMENT_SHADER, f), p = gl.createProgram(); gl.attachShader(p, a); gl.attachShader(p, b); gl.linkProgram(p); P[k] = { p, a, b, u: null }; }
  const ready = () => { for (const [k, q] of Object.entries(P)) { if (q.u) continue; if (late && !gl.getProgramParameter(q.p, late.COMPLETION_STATUS_KHR)) return false; if (!gl.getProgramParameter(q.p, gl.LINK_STATUS)) throw new Error(`${k}: ${gl.getShaderInfoLog(q.a) || ''}${gl.getShaderInfoLog(q.b) || ''}${gl.getProgramInfoLog(q.p) || ''}`); q.u = {}; const n = gl.getProgramParameter(q.p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i += 1) { const s = gl.getActiveUniform(q.p, i).name.replace('[0]', ''); q.u[s] = gl.getUniformLocation(q.p, s); } } return true; };

  // ---- Fields: pictures of numbers all over the land, handed over some rows at a time.
  const T = {}, UNIT = {}, units = ['uCols', 'uSkin', 'uWide', 'uFarN', 'uFarW', 'uBounce', 'uHazeInk', 'uGlowMap', 'uHigh', 'uWideZ', 'uToneN', 'uToneW', 'uSh0', 'uSh1']; units.forEach((u, n) => { UNIT[u] = n; }); // (`uRiver` is told by the cells alone, and has a place of its own only while they are worked out.) // (unit 14, 15: the picture under the water and its depth)
  const KINDS = { ten: [gl.RGB10_A2, gl.RGBA, gl.UNSIGNED_INT_2_10_10_10_REV, 1], eight: [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, 4], one: [gl.R32F, gl.RED, gl.FLOAT, 1], half: [gl.R16F, gl.RED, gl.FLOAT, 1], two: [gl.RG16F, gl.RG, gl.FLOAT, 2] };
  const jobs = [];
  function field(unit, kind, w, h, data, round = false) {
    const [inner, form, type, per] = KINDS[kind]; let t = T[unit];
    if (!t || t.w !== w || t.h !== h) { t = { t: gl.createTexture(), w, h }; T[unit] = t; gl.activeTexture(gl.TEXTURE0 + (UNIT[unit] ?? 0)); gl.bindTexture(gl.TEXTURE_2D, t.t); gl.texStorage2D(gl.TEXTURE_2D, 1, inner, w, h); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, round ? gl.REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }
    const rows = Math.max(1, Math.floor(400000 / w)); for (let y = 0; y < h; y += rows) { const n = Math.min(rows, h - y); jobs.push(() => { gl.activeTexture(gl.TEXTURE0 + (UNIT[unit] ?? 0)); gl.bindTexture(gl.TEXTURE_2D, t.t); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, w, n, form, type, data, y * w * per); if (UNIT[unit] === undefined && T.uCols) gl.bindTexture(gl.TEXTURE_2D, T.uCols.t); }); }
  }
  /** Some of what waits to be handed over; whether there is more. */
  const hand = (ms) => { const t0 = performance.now(); while (jobs.length && performance.now() - t0 < ms) jobs.shift()(); return jobs.length > 0; };

  // ---- Shapes.
  const buf = (data, t = gl.ARRAY_BUFFER) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, data, gl.STATIC_DRAW); return b; }, attr = (n, size, type, norm, stride, at, per = 0) => { gl.enableVertexAttribArray(n); gl.vertexAttribPointer(n, size, type, norm, stride, at); gl.vertexAttribDivisor(n, per); };
  gl.bindVertexArray(null);
  const gridIx = []; for (let b = 0; b < 32; b += 1) for (let a = 0; a < 32; a += 1) { const k = b * 33 + a; if ((a + b) & 1) gridIx.push(k, k + 1, k + 33, k + 1, k + 34, k + 33); else gridIx.push(k, k + 1, k + 34, k, k + 34, k + 33); }
  const thinIx = []; for (let b = 0; b < 13; b += 1) thinIx.push(b * 5, b * 5 + 1, b * 5 + 4);
  const bladeIx = []; for (let b = 0; b < 13; b += 1) bladeIx.push(...[0, 1, 2, 1, 3, 2, 2, 3, 4].map((v) => v + b * 5));
  const waterIx = []; for (let q = 0; q < 32; q += 1) for (let m = 0; m < 6; m += 1) { const k = q * 7 + m; waterIx.push(k, k + 1, k + 7, k + 1, k + 8, k + 7); }
  const B = { grid: buf(Uint16Array.from(gridIx), gl.ELEMENT_ARRAY_BUFFER), blade: buf(Uint16Array.from(bladeIx), gl.ELEMENT_ARRAY_BUFFER), thin: buf(Uint16Array.from(thinIx), gl.ELEMENT_ARRAY_BUFFER), water: buf(Uint16Array.from(waterIx), gl.ELEMENT_ARRAY_BUFFER), few: buf(ball.few, gl.ELEMENT_ARRAY_BUFFER), many: buf(ball.many, gl.ELEMENT_ARRAY_BUFFER), most: buf(ball.most, gl.ELEMENT_ARRAY_BUFFER), corners: buf(ball.corners), quad: buf(Float32Array.from([-1, -1, 1, -1, -1, 1, 1, 1])) };
  const vao = (f) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); f(); gl.bindVertexArray(null); return v; };
  let bytes = 0;
  /** A square of the ground. */
  function ground(b) { const g = buf(b), v = vao(() => { gl.bindBuffer(gl.ARRAY_BUFFER, g); attr(0, 2, gl.FLOAT, false, TILE, 0); attr(1, 4, gl.SHORT, true, TILE, 8); attr(2, 4, gl.UNSIGNED_SHORT, true, TILE, 16); attr(3, 2, gl.UNSIGNED_SHORT, true, TILE, 24); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, B.grid); }); bytes += b.byteLength; return { g, v, n: 1, size: b.byteLength }; }
  /** A square's stones, or its tufts. */
  function list(kind, b) {
    const per = (kind === 'stone' ? STONE : TUFT) * 4, n = b.byteLength / per; if (n === 0) return { n: 0, size: 0 }; const g = buf(b); bytes += b.byteLength;
    if (kind === 'stone') return { g, n, size: b.byteLength, v: vao(() => { gl.bindBuffer(gl.ARRAY_BUFFER, B.corners); attr(0, 3, gl.FLOAT, false, 12, 0); gl.bindBuffer(gl.ARRAY_BUFFER, g); attr(1, 4, gl.FLOAT, false, per, 0, 1); attr(2, 4, gl.FLOAT, false, per, 16, 1); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, B.many); }), few: vao(() => { gl.bindBuffer(gl.ARRAY_BUFFER, B.corners); attr(0, 3, gl.FLOAT, false, 12, 0); gl.bindBuffer(gl.ARRAY_BUFFER, g); attr(1, 4, gl.FLOAT, false, per, 0, 1); attr(2, 4, gl.FLOAT, false, per, 16, 1); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, B.few); }), most: vao(() => { gl.bindBuffer(gl.ARRAY_BUFFER, B.corners); attr(0, 3, gl.FLOAT, false, 12, 0); gl.bindBuffer(gl.ARRAY_BUFFER, g); attr(1, 4, gl.FLOAT, false, per, 0, 1); attr(2, 4, gl.FLOAT, false, per, 16, 1); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, B.most); }), far: vao(() => { gl.bindBuffer(gl.ARRAY_BUFFER, B.quad); attr(0, 2, gl.FLOAT, false, 8, 0); gl.bindBuffer(gl.ARRAY_BUFFER, g); attr(1, 4, gl.FLOAT, false, per, 0, 1); attr(2, 4, gl.FLOAT, false, per, 16, 1); }) };
    return { g, n, size: b.byteLength, v: vao(() => { gl.bindBuffer(gl.ARRAY_BUFFER, g); attr(1, 4, gl.FLOAT, false, per, 0, 1); attr(2, 3, gl.FLOAT, false, per, 16, 1); attr(3, 1, gl.FLOAT, false, per, 28, 1); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, B.blade); }), few: vao(() => { gl.bindBuffer(gl.ARRAY_BUFFER, g); attr(1, 4, gl.FLOAT, false, per, 0, 1); attr(2, 3, gl.FLOAT, false, per, 16, 1); attr(3, 1, gl.FLOAT, false, per, 28, 1); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, B.thin); }) };
  }
  /** The running water: one row of corners for all of it, and where each stretch begins. */
  function water(b, parts) { const g = buf(b); bytes += b.byteLength; return { g, size: b.byteLength, n: parts.length, parts: parts.map((p) => ({ box: p.slice(2), n: p[1], v: vao(() => { gl.bindBuffer(gl.ARRAY_BUFFER, g); attr(0, 4, gl.FLOAT, false, 40, p[0] * 40); attr(1, 4, gl.FLOAT, false, 40, p[0] * 40 + 16); attr(2, 2, gl.FLOAT, false, 40, p[0] * 40 + 32); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, B.water); }) })) }; }
  /** A square's trees: branches, and leaves. */
  function trees(o) { const make = (b) => { const n = b.byteLength / 32; if (!n) return null; const g = buf(b); bytes += b.byteLength; return { g, n, size: b.byteLength, v: vao(() => { gl.bindBuffer(gl.ARRAY_BUFFER, g); attr(1, 4, gl.FLOAT, false, 32, 0, 1); attr(2, 4, gl.FLOAT, false, 32, 16, 1); }) }; }; return { wood: make(o.wood), leaves: make(o.leaves), thick: o.thick, size: 0 }; }
  /** ...and in a ditch: its face as the helper has it, three corners at a time. */
  function pool(b) { const g = buf(b); bytes += b.byteLength; return { g, size: b.byteLength, tri: b.byteLength / 40, v: vao(() => { gl.bindBuffer(gl.ARRAY_BUFFER, g); attr(0, 4, gl.FLOAT, false, 40, 0); attr(1, 4, gl.FLOAT, false, 40, 16); attr(2, 2, gl.FLOAT, false, 40, 32); }) }; }
  function drop(o) { if (!o) return; if (isKept(o)) { stacks[o.kept[0]].at[o.kept[1]] = null; stacks[o.kept[0]].used[o.kept[1]] = -1; o.kept = null; } if (o.thick) { drop(o.wood); drop(o.leaves); return; } bytes -= o.size; if (o.g) gl.deleteBuffer(o.g); for (const v of [o.v, o.few, o.most, o.far, ...(o.parts ?? []).map((p) => p.v)]) if (v) gl.deleteVertexArray(v); }

  // ---- THE GROUND, KEPT (shaders.cjs, `bake`): each square two pictures of its ink and two of its ways, in one of two stacks; who was longest out of sight gives up its place.
  let stacks = null; const most = gl.getParameter(gl.MAX_ARRAY_TEXTURE_LAYERS);
  function stackUp() { if (stacks) return stacks; const make = (side, squares, unit) => { const n = Math.min(squares * 2, most) & ~1, t = [0, 1].map((k) => { const x = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit + k); gl.bindTexture(gl.TEXTURE_2D_ARRAY, x); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA8, side, side, n); for (const q of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, q, gl.LINEAR); for (const q of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, q, gl.CLAMP_TO_EDGE); return x; }); return { side, unit, t, f: gl.createFramebuffer(), at: Array.from({ length: n / 2 }, () => null), used: new Float64Array(n / 2).fill(-1) }; }; stacks = [make(NEARS, 56, 16), make(SIDE, 250, 18)]; return stacks; }
  const isKept = (o) => o.kept !== undefined && o.kept !== null, touch = (o, turn) => { if (isKept(o)) stacks[o.kept[0]].used[o.kept[1]] = turn; };
  /** Works a square's look out and lays it by. `pxs`: how wide a cell is at the near and the far end of its stretch. False: no place is free. */
  function bake(e, o, x, y, q, pxs, fine, turn) {
    const S = stackUp()[fine ? 0 : 1]; let k = isKept(o) && o.kept[0] === (fine ? 0 : 1) ? o.kept[1] : -1; if (k < 0) { for (let n = 0; n < S.at.length; n += 1) if (k < 0 || S.used[n] < S.used[k]) k = n; if (S.used[k] >= turn - 1) return false; if (S.at[k]) S.at[k].kept = null; S.at[k] = o; o.kept = [fine ? 0 : 1, k]; }
    S.used[k] = turn; use('bake', e, 0); set.f1('uWind', 0); set.f1('uSide', S.side); set.f4('uAt', x, y, q, 0); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.viewport(0, 0, S.side, S.side); gl.bindFramebuffer(gl.FRAMEBUFFER, S.f); gl.bindVertexArray(o.v);
    for (const n of [0, 1]) gl.activeTexture(gl.TEXTURE0 + 16 + n), gl.bindTexture(gl.TEXTURE_2D_ARRAY, null), gl.activeTexture(gl.TEXTURE0 + 18 + n), gl.bindTexture(gl.TEXTURE_2D_ARRAY, null);
    for (const n of [0, 1]) { gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, S.t[0], 0, k * 2 + n); gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, S.t[1], 0, k * 2 + n); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]); set.f1('uEnd', n); set.f1('uPx', pxs[n]); gl.drawElements(gl.TRIANGLES, 6144, gl.UNSIGNED_SHORT, 0); }
    for (const T_ of stacks) for (const n of [0, 1]) { gl.activeTexture(gl.TEXTURE0 + T_.unit + n); gl.bindTexture(gl.TEXTURE_2D_ARRAY, T_.t[n]); } counts.baked = (counts.baked ?? 0) + 1; return true;
  }

  // ---- What it draws into: the picture's looks (each four times asked along an edge), and the sun's two squares.
  let F = null;
  function size(W, H, looks, edges = 4) {
    if (F && F.W === W && F.H === H && F.looks === looks && F.edges === edges) return;
    if (F) { for (const r of F.r) gl.deleteRenderbuffer(r); for (const t of F.t) gl.deleteTexture(t); for (const f of F.f) gl.deleteFramebuffer(f); }
    canvas.width = W; canvas.height = H; const w = W * looks, h = H * looks, many = Math.min(edges, gl.getParameter(gl.MAX_SAMPLES)), rb = (form) => { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, many, form, w, h); return r; }, tx = (inner, unit) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, inner, w, h); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); return t; };
    const c = rb(gl.RGBA8), d = rb(gl.DEPTH_COMPONENT24), pic = tx(gl.RGBA8, 14), deep = tx(gl.DEPTH_COMPONENT24, 15), fb = (f) => { const b = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, b); f(); return b; };
    const fm = fb(() => { gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, c); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d); }), fr = fb(() => { gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, pic, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, deep, 0); });
    F = { W, H, looks, edges, w, h, r: [c, d], t: [pic, deep], f: [fm, fr], fm, fr, probe: null };
  }
  // (The sun's two squares, as fine as the rung asks: 2048 or 1024 along a side.)
  let SM = 2048; const shades = {}; function shadeOf(size_) { return (shades[size_] ??= [0, 1].map((n) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + UNIT[`uSh${n}`]); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, size_, size_); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); return { t, f }; })); }
  let shade = shadeOf(2048);
  const none = gl.createVertexArray();

  let on = null;
  const set = { f1: (n, v) => { if (on.u[n]) gl.uniform1f(on.u[n], v); }, i1: (n, v) => { if (on.u[n]) gl.uniform1i(on.u[n], v); }, f2: (n, a, b) => { if (on.u[n]) gl.uniform2f(on.u[n], a, b); }, f3: (n, a, b, c) => { if (on.u[n]) gl.uniform3f(on.u[n], a, b, c); }, f4: (n, a, b, c, d) => { if (on.u[n]) gl.uniform4f(on.u[n], a, b, c, d); } };
  /** A program made ready for this picture: all that is the same for everything it draws. */
  function use(k, e, light) {
    on = P[k]; on.k = `${k}${light || ''}`; gl.useProgram(on.p);
    set.f3('uEye', ...e.at); set.f3('uRight', ...e.right); set.f3('uDown', ...e.down); set.f3('uAhead', ...e.ahead); set.f3('uSun', ...e.sun); const foc = (F.w / 2) / e.half; set.f4('uLens', 1 / e.half, (F.w / F.h) / e.half, e.near, foc); set.f1('uTime', e.time); set.f1('uTime2', e.time); set.f1('uMist', e.mist); set.f1('uCell', F.looks); set.f1('uWind', e.wind); set.i1('uMode', e.mode); set.f1('uLight', light); set.f1('uOver', e.over);
    for (const n of [0, 1]) set.f4(`uS${n}`, ...e.squares[n]); set.f3('uSU', ...e.su); set.f3('uSV', ...e.sv);
    set.f4('uLand', ...e.land); set.f3('uSunInk', ...e.sunInk); set.f3('uSunInk2', ...e.sunInk); set.f3('uSkyInk', ...e.skyInk); set.f4('uGlow', e.sunK * (e.plant ? 0.75 : 1), e.skyK * (e.plant ? 0.75 : 1), e.far, e.day);
    for (const u of units) set.i1(u, UNIT[u]); set.i1('uUnder', 14); set.i1('uPic', 14); set.i1('uDepth', 15); set.f2('uSize', F.w, F.h); set.i1('uLooks', F.looks); set.f2('uCells', F.W, F.H);
    const s = e.sky; if (on.u.uSkyK) { set.f4('uSkyK', ...s.k); set.f3('uTopInk', ...s.top); set.f3('uLowInk', ...s.low); set.f3('uDusk', ...s.dusk); set.f4('uCore', ...s.core); gl.uniform3fv(on.u.uRamp, s.ramp); } if (on.u.uPlanet && s.planet) set.f4('uPlanet', ...s.planet);
    set.f2('uFull', ...e.full); set.f1('uTell', e.rung.tell); set.f1('uLeaf', e.rung.leaf); set.i1('uMirror', e.rung.mirror);
  }
  const counts = { draws: 0, tris: 0, by: {} }, tri = (n, many = 1) => { counts.draws += 1; counts.tris += (n / 3) * many; const b = counts.by[on.k] ??= [0, 0]; b[0] += 1; b[1] += Math.round((n / 3) * many); };
  const from = (e, x, y) => [x - e.at[0], y - e.at[1]];
  /** The ground's squares: `s.o` what `ground` gave back, `x, y` its corner, `q` its step, `reach`. */
  const drawGround = (e, squares) => { for (const s of squares) { const [a, b] = from(e, s.x, s.y); set.f3('uTile', a, b, 0); set.f4('uAt', s.x, s.y, s.q, s.reach); gl.bindVertexArray(s.o.v); gl.drawElements(gl.TRIANGLES, 6144, gl.UNSIGNED_SHORT, 0); tri(6144); } };
  /** ...with their looks as they were kept. */
  const drawKept = (e, squares) => { for (const st of stacks ?? []) { const all = squares.filter((s) => s.o.kept[0] === (st.side === NEARS ? 0 : 1)); if (!all.length) continue; set.i1('uInk', st.unit); set.i1('uWay', st.unit + 1); set.f1('uSide', st.side); for (const s of all) { const [a, b] = from(e, s.x, s.y); set.f3('uTile', a, b, 0); set.f4('uAt', s.x, s.y, s.q, s.reach); set.f1('uLayer', s.o.kept[1] * 2); gl.bindVertexArray(s.o.v); gl.drawElements(gl.TRIANGLES, 6144, gl.UNSIGNED_SHORT, 0); tri(6144); } } };
  /** Full shapes, a lot of a square's stones at a time (`s.lots`: from which stone to which; none: all of them). */
  const drawStones = (e, all) => { for (const s of all) { const [a, b] = from(e, s.x, s.y); set.f3('uTile', a, b, 0); set.f2('uAt2', s.x, s.y); for (const [p, q, , faces] of s.lots ?? [[0, s.o.n, 0, 80]]) { const few = faces === 20, n = faces * 3; gl.bindVertexArray(few ? s.o.few : n > 240 ? s.o.most : s.o.v); if (s.lots) { gl.bindBuffer(gl.ARRAY_BUFFER, s.o.g); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, STONE * 4, p * STONE * 4); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, STONE * 4, p * STONE * 4 + 16); } gl.drawElementsInstanced(gl.TRIANGLES, n, gl.UNSIGNED_SHORT, 0, q - p); tri(n, q - p); } } };
  const drawPebbles = (e, all) => { for (const s of all) { const [a, b] = from(e, s.x, s.y); set.f3('uTile', a, b, 0); set.f2('uAt2', s.x, s.y); gl.bindVertexArray(s.o.far); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, s.o.n); tri(6, s.o.n); } };
  const drawTufts = (e, all) => { for (const s of all) { const [a, b] = from(e, s.x, s.y), n = Math.max(3, Math.round(13 * s.blades)), per = s.thin ? 3 : 9; set.f3('uTile', a, b, 0); set.f2('uAt2', s.x, s.y); set.f1('uBlades', s.blades); gl.bindVertexArray(s.thin ? s.o.few : s.o.v); gl.drawElementsInstanced(gl.TRIANGLES, n * per, gl.UNSIGNED_SHORT, 0, s.o.n); tri(n * per, s.o.n); } };

  const drawTrees = (e, all, light) => {
    const tail = light ? 'S' : ''; use(`wood${tail}`, e, light); for (const s of all) { if (!s.o.wood || !s.wood) continue; const [a, b] = from(e, s.x, s.y); set.f2('uSwap', s.swap, s.thin); set.f3('uTile', a, b, 0); set.f2('uAt2', s.x, s.y); gl.bindVertexArray(s.o.wood.v); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, s.wood); tri(6, s.wood); }
    use(`leaf${tail}`, e, light); for (const s of all) { if (!s.o.leaves || !s.leaves) continue; const [a, b] = from(e, s.x, s.y); set.f3('uTile', a, b, 0); set.f2('uAt2', s.x, s.y); set.f1('uSky', s.sky); set.f2('uSwap', s.swap, s.thin); set.i1('uSingle', s.single); gl.bindVertexArray(s.o.leaves.v); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6 * s.single, s.leaves); tri(6 * s.single, s.leaves); }
  };
  const asks = [];
  /** All that stands and lies there. (What is near and stands before the rest first: what lies behind it is then never lit.) */
  const shown = (e, S) => { use('stone', e, 0); set.f2('uSpan', e.rung.ball, 1e9); drawStones(e, S.stones); use('blade', e, 0); drawTufts(e, S.tufts); drawTrees(e, S.trees, 0); if (e.rung.kept) { use('kept', e, 0); drawKept(e, S.ground); } else { use('ground', e, 0); drawGround(e, S.ground); } use('pebble', e, 0); set.f2('uSpan', 0, e.rung.ball); drawPebbles(e, S.pebbles); };
  /** One picture. `e`: the eye, the sun and the light; `S`: what is to be seen (and `S.shades`, a list for each square of the sun's). */
  function draw(e, S) {
    last = [e, S]; counts.draws = counts.tris = 0; counts.by = {}; let q = null; if (clock && asks.length < 4) { q = gl.createQuery(); gl.beginQuery(clock.TIME_ELAPSED_EXT, q); }
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.depthFunc(gl.LEQUAL);
    // (A texture that is drawn into may not be bound for reading: the sun's squares are first drawn, then looked at.)
    if (SM !== e.rung.sm) { SM = e.rung.sm; shade = shadeOf(SM); }
    for (const n of [0, 1]) { const s = S.shades[n]; if (!s) continue; gl.activeTexture(gl.TEXTURE0 + UNIT[`uSh${n}`]); gl.bindTexture(gl.TEXTURE_2D, null); gl.bindFramebuffer(gl.FRAMEBUFFER, shade[n].f); gl.viewport(0, 0, SM, SM); gl.clear(gl.DEPTH_BUFFER_BIT); use('groundS', e, n + 1); drawGround(e, s.ground); use('stoneS', e, n + 1); drawStones(e, s.stones); use('pebbleS', e, n + 1); set.f2('uSpan', 0, 1e9); drawPebbles(e, s.pebbles); use('bladeS', e, n + 1); drawTufts(e, s.tufts); drawTrees(e, s.trees, n + 1); }
    for (const n of [0, 1]) { gl.activeTexture(gl.TEXTURE0 + UNIT[`uSh${n}`]); gl.bindTexture(gl.TEXTURE_2D, shade[n].t); }
    for (const u of [14, 15]) { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, null); }
    const probe = e.mode === 2; if (probe && !F.probe) { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + 14); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, F.w, F.h); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, F.w, F.h); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, r); F.probe = { f }; F.t.push(t); F.r.push(r); F.f.push(f); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, probe ? F.probe.f : F.fm); gl.viewport(0, 0, F.w, F.h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    // (What is near and stands before the rest first: what lies behind it is then never lit.)
    shown(e, S);
    if (!probe) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, F.fm); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, F.fr); gl.blitFramebuffer(0, 0, F.w, F.h, 0, 0, F.w, F.h, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST); gl.activeTexture(gl.TEXTURE0 + 14); gl.bindTexture(gl.TEXTURE_2D, F.t[0]); gl.activeTexture(gl.TEXTURE0 + 15); gl.bindTexture(gl.TEXTURE_2D, F.t[1]); gl.bindFramebuffer(gl.FRAMEBUFFER, F.fm); }
    if (S.water.length) { use('water', e, 0); for (const w of S.water) { gl.bindVertexArray(w.v); if (w.tri) { gl.drawArrays(gl.TRIANGLES, 0, w.tri); tri(w.tri); continue; } gl.drawElements(gl.TRIANGLES, w.n * 36, gl.UNSIGNED_SHORT, 0); tri(w.n * 36); } }
    if (probe) { const px = new Float32Array(F.w * F.h * 4); gl.readPixels(0, 0, F.w, F.h, gl.RGBA, gl.FLOAT, px); if (q) { gl.endQuery(clock.TIME_ELAPSED_EXT); gl.deleteQuery(q); } return px; }
    gl.activeTexture(gl.TEXTURE0 + 14); gl.bindTexture(gl.TEXTURE_2D, null); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, F.fm); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, F.fr); gl.blitFramebuffer(0, 0, F.w, F.h, 0, 0, F.w, F.h, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.activeTexture(gl.TEXTURE0 + 14); gl.bindTexture(gl.TEXTURE_2D, F.t[0]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, F.W, F.H); gl.disable(gl.DEPTH_TEST); use('cell', e, 0); if (T.uRiver) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T.uRiver.t); set.i1('uRiver', 0); } gl.bindVertexArray(none); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null); if (T.uCols) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T.uCols.t); }
    if (q) { gl.endQuery(clock.TIME_ELAPSED_EXT); asks.push(q); }
    return null;
  }
  /** (For cost.cjs, with a card made to count.) How many sums of noise the looks of a cell took, and how often a cell was drawn over, in the middle: everything drawn once more, each look added to what is there. */
  let last = null; const sums = () => { const [e, S] = last, f32 = gl.getExtension('EXT_float_blend'); if (!f32) return [NaN, NaN]; const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + 14); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, F.w, F.h); const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, F.w, F.h); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, r); gl.bindTexture(gl.TEXTURE_2D, F.t[0]); gl.viewport(0, 0, F.w, F.h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); shown(e, S); if (S.water.length) { use('water', e, 0); for (const w of S.water) { gl.bindVertexArray(w.v); gl.drawElements(gl.TRIANGLES, w.n * 36, gl.UNSIGNED_SHORT, 0); } } gl.disable(gl.BLEND); const px = new Float32Array(F.w * F.h * 4); gl.readPixels(0, 0, F.w, F.h, gl.RGBA, gl.FLOAT, px); let [n, o] = [0, 0]; for (let k = 0; k < px.length; k += 4) { n += px[k]; o += px[k + 1]; } return [n / F.W / F.H, o / F.w / F.h]; };
  /** How long the card worked on a picture some pictures ago, in ms (null: not known yet, or this browser won't say). */
  const took = () => { if (!asks.length || !gl.getQueryParameter(asks[0], gl.QUERY_RESULT_AVAILABLE)) return null; const q = asks.shift(), v = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6, bad = gl.getParameter(clock.GPU_DISJOINT_EXT); gl.deleteQuery(q); return bad ? null : v; };
  /** The cells as they stand, from the top left. */
  function cells() { const { W, H } = F, px = new Uint8Array(W * H * 4), out = new Uint8Array(W * H * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px); for (let y = 0; y < H; y += 1) out.set(px.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4); return out; }
  return { sums, name, ready, field, hand, ground, list, water, pool, trees, drop, size, draw, took, cells, counts, clocked: Boolean(clock), get bytes() { return bytes; }, waits: () => jobs.length, finish: () => gl.finish(), bake, isKept, touch, get SM() { return SM; } };
};
