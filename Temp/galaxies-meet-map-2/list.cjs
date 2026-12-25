/** Which kinds meet when: node list.cjs [root] [from] [to]. */
const { open } = require('./kit.cjs');
const [root, a, b] = [process.argv[2] ?? `${__dirname}/../..`, Number(process.argv[3] ?? 408), Number(process.argv[4] ?? 418)];
const T = open(require('node:path').resolve(root));
for (let hour = a; hour < b; hour += 1) {
  const s = T.sky(hour);
  s.list().forEach((m, k) => console.log(hour, k, `${m.ask.a.kind}+${m.ask.b.kind}`, 'start', m.m.start.toFixed(3), 'len', m.m.len.toFixed(3), 'gap', m.gap.toFixed(1), 'wide', (m.plan.bodies[1].cells / m.plan.bodies[0].cells).toFixed(2)));
}
