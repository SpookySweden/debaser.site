/* One call: the helper's check green, then every planted fault, each of which must turn it red. The planted runs go side by side. */
const { spawn } = require('node:child_process');
const { readFileSync } = require('node:fs');
const { execSync } = require('node:child_process');
const line = /npx (tsc .*)/.exec(readFileSync('scripts/check-web-pictures.cjs', 'utf8'))[1];
execSync(`"${process.execPath}" node_modules/typescript/bin/${line}`, { stdio: 'inherit' });
const run = (args) =>
  new Promise((done) => {
    const child = spawn(process.execPath, ['scripts/check-web-pictures.cjs', ...args]);
    let said = '';
    child.stdout.on('data', (text) => (said += text));
    child.stderr.on('data', (text) => (said += text));
    child.on('exit', (code) => done({ code, said: said.trim().split('\n').slice(0, 6).join('\n') }));
  });
(async () => {
  const green = await run([]);
  console.log(`as it is: exit ${green.code}: ${green.said}`);
  // Each fault, and the words of the one line it must turn red.
  const WANT = { blank: 'a black picture', counts: "GitHub's drawn card", stranger: 'an id the feed never named', pause: 'one site is visited once', label: "called the site's", private: 'leads inside the house' };
  const plants = Object.keys(WANT);
  const answers = await Promise.all(plants.map((name) => run(['--plant', name])));
  plants.forEach((name, i) => console.log(`planted ${name}: exit ${answers[i].code}: ${answers[i].said}`));
  process.exit(green.code === 0 && answers.every(({ code, said }, i) => code !== 0 && said.startsWith('FAIL') && said.includes(WANT[plants[i]])) ? 0 : 1);
})();
