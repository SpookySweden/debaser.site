// Makes the scenes (lay.cjs) of these depths, one after another; `f3`: the film's of depth 3. node --max-old-space-size=6000 scenes.cjs 4,3,2,1,f1,f2
const { scene, WHERE } = require("./lay.cjs");
for (const v of process.argv[2].split(",")) { const t = performance.now(), k = +v.slice(-1); scene(k, v[0] === "f" ? WHERE.film.places.slice(0, k) : WHERE[k].places); console.log(`${v}: ${((performance.now() - t) / 1000).toFixed(0)} s`); }
process.exit(0);
