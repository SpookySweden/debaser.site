const fs = require('fs');
// check-structure: main took where.ts off (HOME ARRIVAL hooked it up); this branch took deepfield.ts off. Neither stays.
let f = 'Temp/check-structure.cjs', s = fs.readFileSync(f, 'utf8');
s = s.replace(/<<<<<<< HEAD\r?\n[\s\S]*?=======\r?\n(const WAITING_WIRING = [^\n]*\n)>>>>>>> origin\/main\r?\n/, (m, line) => line.replace("'app/lib/backdrops/cyclical/deepfield.ts', ", ''));
if (/<<<<<<<|>>>>>>>/.test(s) || s.includes("deepfield.ts', 'app/lib/backdrops/cyclical/chart") || s.includes("'app/lib/life/where.ts'")) throw 'structure';
fs.writeFileSync(f, s);
// dive.ts: both imports; both readings, with `shown` shared.
f = 'app/lib/backdrops/cyclical/dive.ts'; s = fs.readFileSync(f, 'utf8');
s = s.replace(/<<<<<<< HEAD\r?\nimport \{ LY_PER_UNIT \} from '\.\/layout';\r?\nimport \{ quietReadings \} from '\.\/quiet';\r?\n=======\r?\nimport \{ drawHomeLabel, HOME_READINGS, readHomeAction, type HomeSky \} from '\.\/home-arrival';\r?\nimport \{ armsOf, type Kind \} from '\.\/layout';\r?\n>>>>>>> origin\/main\r?\n/,
  "import { drawHomeLabel, HOME_READINGS, readHomeAction, type HomeSky } from './home-arrival';\nimport { armsOf, type Kind, LY_PER_UNIT } from './layout';\nimport { quietReadings } from './quiet';\n");
s = s.replace(/<<<<<<< HEAD\r?\n(    const shown = [^\n]*\n    out\.push\(\.\.\.structureReadings[^\n]*\n    \/\/ SCALE-STRETCH M2[^\n]*\n    out\.push\(\.\.\.quietReadings[^\n]*\n)=======\r?\n[^\n]*\n(    \/\/ HOME ARRIVAL[^\n]*\n)    if \(state\.seed === HOME_SEED\) out\.push\(\.\.\.homeReadings\(structure\.kind, typeof asked === 'number' \? Math\.round\(asked\) : galaxy\.systems\.length, ([^\n]*)\n>>>>>>> origin\/main\r?\n/,
  (m, mine, c, rest) => mine + c + '    if (state.seed === HOME_SEED) out.push(...homeReadings(structure.kind, shown, ' + rest + '\n');
if (/<<<<<<<|=======\r?\n|>>>>>>>/.test(s)) throw 'dive';
fs.writeFileSync(f, s);
console.log('ok');
