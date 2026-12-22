/* The three browser runs, one after another on one server: AUTO; DETAIL HIGH picked; DOT SIZE 5 picked. node Temp/run-mock-drive.cjs Temp/AUTO-EVERYWHERE/drives.cjs */
const { spawn, spawnSync } = require('node:child_process');
const base = process.argv[process.argv.indexOf('--base') + 1];
// (A machine kept busy: that is what makes it slow.)
const busy = Array.from({ length: 6 }, () => spawn(process.execPath, ['-e', 'for (;;);']));
for (const more of [['--stay', '80'], ['--detail', 'high', '--stay', '25'], ['--cell', '5', '--stay', '25']]) { console.log('==', more.join(' ')); spawnSync(process.execPath, [`${__dirname}/drive.cjs`, '--base', base, ...more], { stdio: 'inherit' }); }
busy.forEach((b) => b.kill());
