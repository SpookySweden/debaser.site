// The rebase's one conflict: dive.ts's imports, STARFIELD's stopFlight kept with DIVE part 4's.
const fs = require('fs');
const f = 'app/lib/backdrops/cyclical/dive.ts';
let s = fs.readFileSync(f, 'utf8');
const crlf = s.includes('\r\n');
s = s.replace(/\r\n/g, '\n');
const re = /<<<<<<< HEAD\n[\s\S]*?\n=======\n([\s\S]*?)\n>>>>>>> [^\n]*\n/;
if (!re.test(s)) throw new Error('no conflict');
s = s.replace(re, (all, mine) => mine.replace("import { fromWeb, middleCell, roadIn, roadOut, toMiddle, turnCamera, webZoom } from './road';", "import { fromWeb, middleCell, roadIn, roadOut, stopFlight, toMiddle, turnCamera, webZoom } from './road';") + '\n');
if (s.includes('<<<<<<<') || !s.includes('stopFlight, toMiddle')) throw new Error('not merged');
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log('ok');
