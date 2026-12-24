/* Step 1 put into the site's own engine for a picture (nothing on the site changes): `engine(gentle())`. How far a place has moved goes by a fifth of the growth; when it lights is untouched. */
'use strict';
module.exports = (early = 0.4) => (file, source) => (/cyclical.rails\.ts$/.test(file) ? `${source.replace(/\bgrowthAt\(/g, 'movesAt(').replace(/webAt\(goo, i, 1\)/g, 'webAt(goo, i, 0.2)')}\nfunction movesAt(t: number): number { return 0.2 * (${early} + ${1 - early} * growthAt(t)); }\n` : source);
