/*
 * HOW LARGE THE GALAXIES THAT FALL REALLY ARE against their hole, and where each hangs as its fall begins: in front of the eye (the web draws it), going by it (the web has it half gone) or behind it (the web draws nothing there). One hole in the middle of the picture, a tenth of a minute at a time.
 *   node Temp/whole-fall/depths.cjs <universe> <from minute> <to minute> <zoom> [nth hole]
 */
'use strict';
const K = require('./kit.cjs'), [, , N, M0, M1, z, nth = 1] = process.argv;
const hook = (file, text) => (file.replace(/\\/g, '/').endsWith('/one-hole-map.ts') ? text.replace('        const wide = ask.size(i);', '        const wide = ask.size(i);\n        (globalThis as { SEEN?: (i: number, f: number, t: number, wide: number, deep: number, r: number, hole: number, off: number) => void }).SEEN?.(i, f, t - FALL, wide, ask.deep === undefined ? 1 : ask.deep(i), own.r, body.id, Math.hypot(fellThere(cycle, meals, body, n, i, t - FALL, flat).x * ux, fellThere(cycle, meals, body, n, i, t - FALL, flat).y * uy) / own.r);') : text);
const p = K.open(true, +N, +M0 - 0.2, null, hook), LIFT = p.own.lib('cyclical/lift.ts'), F = p.own.lib('cyclical/whole-fall.ts'), { rails, cycle } = p.state.cosmos, all = new Map();
const at = () => { const by = [...rails.holeMass.keys()].sort((a, b) => rails.holeMass[b] - rails.holeMass[a]), k = by[+nth]; return { x: rails.holeX[k], y: rails.holeY[k], z: +z }; };
globalThis.SEEN = (i, f, from, wide, deep, r, hole, off) => { if (f >= from && f - from < 0.0025 && !all.has(i)) all.set(i, { zoom: LIFT.zoomOf(1 / +z, LIFT.liftsOf(cycle).lift[i]), deep, seen: wide / r, real: wide / deep / r, r, off, spread: (wide / deep / r) * off / (2.75 * 2.75) }); };
for (let m = +M0; m < +M1; m += 0.1) p.go(m, at());
const v = [...all.values()], q = (f, u) => { const s = v.map(f).sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(u * s.length))].toFixed(2) : '-'; }, five = (f) => [0.1, 0.5, 0.9, 0.97, 1].map((u) => q(f, u)).join(' ');
const gone = v.filter((a) => a.zoom === 0).length, by = v.filter((a) => a.zoom > LIFT.LIFT.fade).length;
console.log(`DEPTHS ${N}, minutes ${M0} to ${M1}, zoom ${z}, hole ${nth} (${q((a) => a.r, 0.5)} cells): ${v.length} galaxies begin to fall; behind the eye ${gone}, going by it ${by}\n  size against the hole as seen (a tenth under, half, nine tenths, 97 in 100, the most): ${five((a) => a.seen)}\n  really: ${five((a) => a.real)}\n  how much nearer than the hole: ${five((a) => a.deep)}\n  how far off it began (discs): ${five((a) => a.off)}\n  how unlike the ways of its two sides: ${five((a) => a.spread)}; over 0.1: ${v.filter((a) => a.spread > 0.1).length}, over 0.22: ${v.filter((a) => a.spread > 0.22).length}`);
