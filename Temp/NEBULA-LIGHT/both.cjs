/* The claim on the old code and on the new, side by side: pc.cjs --host gaming-pc --old <commit> -- ../NEBULA-LIGHT/both.cjs OLD */
const { spawn } = require('node:child_process'), path = require('node:path');
const run = (name, args) => new Promise((done) => { let said = ''; const c = spawn(process.execPath, args); c.stdout.on('data', (d) => (said += d)); c.stderr.on('data', (d) => (said += d)); c.on('close', () => { console.log(`\n${name}\n${said}`); done(); }); });
const f = (n) => path.join(__dirname, n); Promise.all([run('OLD', [f('claim.cjs'), process.argv[2]]), run('NEW', [f('claim.cjs')]), run('AUDIT OF THE OLD', [f('audit.cjs'), process.argv[2]])]);
