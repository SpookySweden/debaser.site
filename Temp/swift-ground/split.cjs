// Out of where.js: count.js, which looks for the way of drawing that errs and counts what becomes of the faces (strips told as lists, which this card's rules ask for).
const fs = require('node:fs'), path = require('node:path'), at = (n) => path.join(__dirname, n);
const s = fs.readFileSync(at('where.js'), 'utf8'), i = s.indexOf("say('standing, all ways in turns')"), j = s.indexOf('/* COUNTING FACES'), k = s.indexOf('/* THE FALL');
const once = (t, a, b) => { if (t.split(a).length !== 2) throw new Error(`not once: ${a}`); return t.replace(a, () => b); };
let count = s.slice(j, k);
count = once(count, "feed[k] = program(k === 'blade'", "feed[k] = program(k === 'pebble' || k === 'wood' ? v.replaceAll('gl_VertexID', 'IDS[gl_VertexID]').replace('void main()', 'const int IDS[6] = int[](0, 1, 2, 2, 1, 3);\\nvoid main()') : k === 'blade'");
count = once(count, 'const caught = (mode, first, count, n) => { const tris = (mode === gl.TRIANGLE_STRIP ? count - 2 : count / 3) * n;', 'const caught = (mode, first, count, n) => { if (mode === gl.TRIANGLE_STRIP) { mode = gl.TRIANGLES; count = 6; } const tris = count / 3 * n;');
const hunt = "say('which way errs'); { const e = eyeAt(STAND, 0); round.draw(gl, e); put(`before: ${gl.getError()}`); for (const [n, f] of Object.entries(ways)) { spent = 0; round.prepare(gl, e, 0.05); const a = gl.getError(); near.prepare(gl, e, round.look); const b = gl.getError(); f(e); const c = gl.getError(); if (a || b || c) put(`   ${n}: ${a} ${b} ${c}`); } put('hunted'); }\n";
fs.writeFileSync(at('count.js'), s.slice(0, i) + hunt + count + "say('finished');");
