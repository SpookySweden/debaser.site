const v = require(process.argv[2]);
for (const t of v.tags) console.log(`${t.family.padEnd(10)} ${t.id.padEnd(24)} ${t.word.padEnd(24)} ${t.means}`);
