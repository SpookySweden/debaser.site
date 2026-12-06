// Red proof for Temp/check-profile-autoplay.cjs (SPEC-profile-pages.md push 4): each planted wrong rule, in a copy of the compiled module, must fail the check.
//   node Temp/red-profile-autoplay.cjs   (after the check's compile line)
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const WT = path.join(__dirname, '..');
const SRC = path.join(WT, 'Temp/profile-autoplay-out');
const RED = path.join(WT, 'Temp/profile-autoplay-red');
const file = 'profile/autoplay.js';
const plants = [
  ['one end is enough (OR, not AND)', 'ask.ownerAllows && ask.viewerAllows', '(ask.ownerAllows || ask.viewerAllows)'],
  ['plays on your own profile', ' && !ask.ownProfile;', ';'],
  ['interrupts the viewer\'s choice', 'if (ask.chosenPlaying)', 'if (false)'],
  ['no wait for a press', "return ask.sound === 'open' ? 'play' : 'wait';", "return 'play';"],
  ['an untouched autoplayed song counts at 30 s', 'if (autoplayed)\n                    held = true;', 'if (false)\n                    held = true;'],
  ['played to its end does not count', 'if (autoplayed && src !== null && heard > 0 && (!logged || held))', 'if (false)'],
  ['muted ticks are heard', 'if (!muted)', 'if (true)'],
  ['your room told of an untouched autoplayed song', 'return now.autoplayedSrc !== now.src;', 'return true;'],
  ['RADI-OH written for it', 'return src !== autoplayedSrc;\n}\n/** The last', 'return true;\n}\n/** The last'],
];
let red = 0;
for (const [what, from, to] of plants) {
  fs.rmSync(RED, { recursive: true, force: true });
  fs.cpSync(SRC, RED, { recursive: true });
  const target = path.join(RED, file);
  const text = fs.readFileSync(target, 'utf8');
  if (!text.includes(from)) { console.log(`PLANT NOT FOUND: ${what}`); process.exitCode = 1; continue; }
  fs.writeFileSync(target, text.replace(from, to));
  const run = spawnSync(process.execPath, [path.join(WT, 'Temp/check-profile-autoplay.cjs')], { env: { ...process.env, AUTOPLAY_CHECK_OUT: RED }, encoding: 'utf8' });
  const failed = run.status !== 0;
  if (failed) red += 1;
  const why = (run.stderr.match(/AssertionError[^\n]*/) || [''])[0].slice(0, 100);
  console.log(`${failed ? 'RED  ' : 'GREEN'} ${what} ${why}`);
}
fs.rmSync(RED, { recursive: true, force: true });
console.log(`red ${red}/${plants.length}`);
if (red !== plants.length) process.exitCode = 1;
