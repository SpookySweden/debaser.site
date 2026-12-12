// node Temp/dark-matter/soft.cjs: check-omega-darkmatter.cjs, told of everything that fails rather than stopping at the first.
const assert = require('node:assert/strict');
let red = 0;
for (const k of ['ok', 'equal']) {
  const real = assert[k];
  assert[k] = (...a) => {
    try {
      real(...a);
    } catch (e) {
      red += 1;
      console.log('RED', String(e.message).slice(0, 260).replace(/\n/g, ' '));
    }
  };
}
require('../check-omega-darkmatter.cjs');
console.log(red, 'red');
