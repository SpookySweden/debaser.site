/** The kernel `build.sh` made, as the text the page reads (kept in Temp/every-speck/out too, for the fleet to hand back). */
const fs = require('node:fs');
const b = fs.readFileSync(process.env.OUT), t = b.toString('base64').match(/.{1,190}/g).map((l) => `  '${l}'`).join(' +\n');
const text = `/** EVERY SPECK A SUN as WebAssembly (\`any-sun.ts\`): our own few sums, no library. Made from \`Temp/every-speck/crowd.c\` by \`Temp/every-speck/build.sh\`; never edited by hand. */\nexport const CROWD =\n${t};\n`;
fs.mkdirSync('Temp/every-speck/out', { recursive: true });
for (const to of ['app/lib/backdrops/cyclical/suns-by-address-kernel.ts', 'Temp/every-speck/out/suns-by-address-kernel.ts']) fs.writeFileSync(to, text);
console.log('KERNEL', b.length, 'bytes');
