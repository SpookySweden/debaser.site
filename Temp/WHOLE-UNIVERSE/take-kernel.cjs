/* The kernel built at GitHub, out of that run's logs (`base64 -w0` of the file), if it is of the source that stands here. node Temp/WHOLE-UNIVERSE/take-kernel.cjs <start of the run's folder in Temp/fleet> */
'use strict';
const fs = require('node:fs'), path = require('node:path'), root = path.join(__dirname, '../fleet'), own = require('node:crypto').createHash('sha256').update(fs.readFileSync(path.join(__dirname, '../../scripts/whole-kernel/lay.c'), 'utf8').replace(/\r\n/g, '\n')).digest('hex').slice(0, 16);
for (const dir of fs.readdirSync(root).filter((d) => d.startsWith(process.argv[2]))) for (const f of fs.readdirSync(path.join(root, dir)).filter((n) => n.endsWith('.log'))) for (const m of fs.readFileSync(path.join(root, dir, f), 'utf8').matchAll(/[A-Za-z0-9+/=]{1500,}/g)) {
  const text = Buffer.from(m[0], 'base64').toString('utf8'); if (!text.includes('WHOLE_KERNEL_OF')) continue;
  if (!text.includes(own)) { console.log('one of another source, left'); continue; }
  fs.writeFileSync(path.join(__dirname, '../../app/lib/backdrops/cyclical/whole-kernel.ts'), text); console.log('taken:', text.match(/\d+ bytes/)[0]); process.exit(0);
}
console.log('NONE of this source there'); process.exit(1);
