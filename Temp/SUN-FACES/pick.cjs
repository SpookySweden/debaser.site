/** From what `real.cjs find` wrote: for each kind the galaxy where it lasts longest, into cast.json. node Temp/SUN-FACES/pick.cjs <find folder> */
const fs = require('node:fs'), path = require('node:path');
const all = fs.readdirSync(process.argv[2]).filter((f) => /^find-.*json$/.test(f)).map((f) => JSON.parse(fs.readFileSync(path.join(process.argv[2], f), 'utf8')));
const cast = {};
for (const one of all) for (const [n, t] of Object.entries(one)) if (cast[n] === undefined || t.run > cast[n].run) cast[n] = t;
// (A long-lived one is best seen early in its while, or late, as its name says.)
fs.writeFileSync(path.join(__dirname, 'cast.json'), JSON.stringify(cast, null, 1));
console.log(Object.entries(cast).map(([n, t]) => `${n}: ${t.name} ${t.run} steps, minute ${t.minute}, galaxy ${t.nth}`).join('\n'));
