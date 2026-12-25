/* STEP 1: one grown galaxy on its strand, a still at each of six widths. node six.cjs <out.png> [--at 1] [--parts cgsh*] [--by 2] */
'use strict';
const { K, picture, unit } = require('./view.cjs'), { places } = require('../WEAVE-PAGE/ten.cjs'), n = +K.opt('at', 1), at = places()[n];
const g = { web: { at, suns: 1.3e12, scale: 6e4 }, suns: 1.3e12, seed: 5974, disc: 5.2e4, up: unit([0.35, 0.62, -0.7]), age: K.opt('age', 'grown'), old: 0.4, kind: 'spiral' };
const pics = K.opt('wides', '7.8,3.9,2.6,1.3,0.65,0.325').split(',').map((v) => { const p = picture(g, v * 1e6, { parts: K.opt('parts', 'cgsh*') }); console.log(p.says); return p.px; });
K.sheet(process.argv[2], pics.length > 3 ? [pics.slice(0, 2), pics.slice(2, 4), pics.slice(4)] : [pics], 384, 216, +K.opt('by', 2));
