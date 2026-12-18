const fs = require('fs');
const f = 'Temp/cyclical/mutate-great.cjs';
let s = fs.readFileSync(f, 'utf8');
const swap = (name, line) => {
  const i = s.split('\n').findIndex((l) => l.includes(`name: ${JSON.stringify(name)}`) || l.includes(`name: '${name}'`) || l.includes(`name: "${name}"`));
  if (i < 0) throw new Error('no plant ' + name);
  const lines = s.split('\n'); lines[i] = line; s = lines.join('\n');
};
const P = (name, from, to) => `  { name: ${JSON.stringify(name)}, from: ${JSON.stringify(from)}, to: ${JSON.stringify(to)} },`;
swap('an unfit one kept (fit always true)', P('an unfit one kept (fit always true)', 'if (f + lenAt(f) > Math.min(rails.swallow[a], rails.swallow[b])) {', 'if (false) {'));
swap('a flyby kept as a meeting', P('a flyby kept as a meeting', '    if (!held) {\n      flybys += 1;\n      return;\n    }', '    if (!held) flybys += 1;'));
swap('the four-minute form lost from the fit (always eight)', P('the four-minute form lost from the fit (always eight)', 'if (f + lenAt(f) > ', 'if (f + GREAT.long > '));
swap('the reported length is always eight minutes', P('the reported length is always eight minutes', 'const len = lenAt(m.start);', 'const len = GREAT.long;'));
swap('the previous step is not remembered (every pair is new each step)', P('the previous step is not remembered (every pair is new each step)', 'if (prevIn[q] === 1) stamp[prevWith[q]] = tick;', 'if (false) stamp[prevWith[q]] = tick;'));
swap('the default policy is no longer all', P('the default is no longer big and gassy', "keep: 'gassy' as KeepPolicy,", "keep: 0.1 as KeepPolicy,"));
const extra = [
  P('out at reach 1, not 1.5 (the hold ignores outAt)', 'const holdTrue = reachTrue * GREAT.outAt;', 'const holdTrue = reachTrue;'),
  P('a merged galaxy meets again', "    merged[WEIGHT[places.kind[m.i]] < WEIGHT[places.kind[m.j]] ? m.i : m.j] = 1;\n", ''),
  P('one still open at POINT B counted as a meeting', '  // Any still open at POINT B never reached', '  for (const m of open.values()) close(m, true);\n  // Any still open at POINT B never reached'),
  P('gassy takes dwarfs too', 'm.lighter >= 1 && m.youngest < GREAT.gas', 'm.lighter >= 0 && m.youngest < GREAT.gas'),
  P('gassy ignores the gas (any age)', 'm.lighter >= 1 && m.youngest < GREAT.gas', 'm.lighter >= 1'),
  P("the B's all kept (not thinned, before section 19)", "(m.tally === 'B' || gassy(m)) && luck(m) < GREAT.thin", "m.tally === 'B' || (gassy(m) && luck(m) < GREAT.thin)"),
  P('gassy not thinned (GREAT.thin ignored)', "(m.tally === 'B' || gassy(m)) && luck(m) < GREAT.thin", "m.tally === 'B' || gassy(m)"),
];
const anchor = s.indexOf('\n];', s.indexOf('const PLANTS'));
s = s.slice(0, anchor) + '\n' + extra.join('\n') + s.slice(anchor);
fs.writeFileSync(f, s);
console.log('ok');
