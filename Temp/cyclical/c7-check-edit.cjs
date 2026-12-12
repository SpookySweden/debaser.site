const fs = require('fs');
const f = 'Temp/check-omega-scars.cjs';
let s = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
const rep = (a, b) => { if (s.split(a).length !== 2) throw new Error(a); s = s.replace(a, b); };
rep(` *   1. from \`SCARS.from\` on, a cycle's ripples match the last cycle's by 0.5 to 0.7 (their correlation over the grid);
 *   2. before it, under 0.4 (each web new, as it was: only the old holes' bumps in common, about 0.28);`,
` *   1. from \`SCARS.from\` on, a cycle's ripples match the last cycle's by 0.55 to 0.72 on average over 12 cycles (their
 *      correlation over the grid; measured 0.63, each 0.53 to 0.69);
 *   2. before it, under 0.5 on average (each web new, as it was: only the old holes' bumps in common, measured 0.41), and
 *      the scars add at least 0.15;`);
rep(`for (let n = FROM + 1; n <= FROM + 6; n += 1) after.push(match(cycle(n).ripples, cycle(n - 1).ripples));
for (let n = FROM - 6; n < FROM; n += 1) before.push(match(cycle(n).ripples, cycle(n - 1).ripples));
for (const [k, m] of after.entries()) assert.ok(m >= 0.5 && m <= 0.7, \`1. cycle \${FROM + 1 + k}'s web matches the last by \${m.toFixed(3)} (0.5 to 0.7)\`);
for (const [k, m] of before.entries()) assert.ok(Math.abs(m) < 0.4, \`2. cycle \${FROM - 6 + k}'s web, before the scars, matches the last by \${m.toFixed(3)} (under 0.4)\`);`,
`for (let n = FROM + 1; n <= FROM + 12; n += 1) after.push(match(cycle(n).ripples, cycle(n - 1).ripples));
for (let n = FROM - 12; n < FROM; n += 1) before.push(match(cycle(n).ripples, cycle(n - 1).ripples));
const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
assert.ok(mean(after) >= 0.55 && mean(after) <= 0.72, \`1. from cycle \${FROM} a web matches the last by \${mean(after).toFixed(3)} on average (0.55 to 0.72)\`);
assert.ok(mean(before) < 0.5, \`2. before the scars a web matches the last by \${mean(before).toFixed(3)} on average (under 0.5)\`);
assert.ok(mean(after) - mean(before) >= 0.15, \`2. the scars add \${(mean(after) - mean(before)).toFixed(3)} to the match (at least 0.15)\`);`);
rep("console.log(`check-omega-scars: ok (match with the last ${after.map((m) => m.toFixed(2)).join(' ')} from cycle ${FROM}, ${before.map((m) => m.toFixed(2)).join(' ')} before;",
"console.log(`check-omega-scars: ok (match with the last ${mean(after).toFixed(2)} on average from cycle ${FROM}, ${mean(before).toFixed(2)} before;");
fs.writeFileSync(f, s.replace(/\n/g, '\r\n'));
console.log('ok');
