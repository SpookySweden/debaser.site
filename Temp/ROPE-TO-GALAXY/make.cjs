/* One depth's leaves of one galaxy, woven and kept: run one of these for each depth, side by side. node make.cjs <depth> --at 1 [--suns 1.3e12] */
'use strict';
const K = require('./kit.cjs'), { places } = require('../WEAVE-PAGE/ten.cjs'), t = performance.now(), say = (s) => console.log(`${((performance.now() - t) / 1000).toFixed(0)} s ${s}`);
K.chain.say = say; for (const n of K.opt('at', '1').split(',').map(Number)) K.woven({ at: places()[n], suns: +K.opt('suns', 1.3e12), scale: +K.opt('scale', 6e4) }, [+process.argv[2]], 2, +K.opt('minute', 27), (s) => say(`place ${n} ${s}`));
