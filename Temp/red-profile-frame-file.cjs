// Red proof for Temp/check-profile-editor.cjs, section 3b (SPEC-profile-pages.md push 5a, Luke's 2B, 2026-12-06): a
// PICTURE FRAME's own picture never becomes the main picture. Each plant, in a copy of the compiled modules, makes the
// frame's upload the main picture one way or another, and the check must fail on it.
//   node Temp/run-check-profile-editor.cjs   (compiles; then)   node Temp/red-profile-frame-file.cjs
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const WT = path.join(__dirname, '..');
const SRC = path.join(WT, 'Temp/profile-editor-out');
const RED = path.join(WT, 'Temp/profile-editor-red');
const findIn = (base, tail) => [base, path.join(base, 'lib'), path.join(base, 'app', 'lib')].map((dir) => path.join(dir, tail)).find((file) => fs.existsSync(file));
const plants = [
  ['the frame asks for the main picture', 'profile/frame-picture.js', ['note: exports.FRAME_PICTURE_NOTE, makeMain: false', 'note: exports.FRAME_PICTURE_NOTE, makeMain: true']],
  ['the mock store ignores the switch', 'profile/mock-profile-repository.js', ['if (input.makeMain === false)', 'if (false)']],
  [
    'the mock store keeps the main picture but resets its square (code review, 2026-12-06)',
    'profile/mock-profile-repository.js',
    [
      'return { ...profile, avatar: { ...profile.avatar, versions: [...profile.avatar.versions, entry] } };',
      'return { ...profile, avatar: { ...profile.avatar, versions: [...profile.avatar.versions, entry] }, avatarCrop: { ...profile.avatarCrop, x: avatar_crop_1.DEFAULT_AVATAR_CROP.x, y: avatar_crop_1.DEFAULT_AVATAR_CROP.y } };',
    ],
  ],
  ['the supabase store ignores the switch','profile/supabase-profile-repository.js', ['if (input.makeMain !== false)', 'if (true)']],
];
let red = 0;
for (const [what, tail, [from, to]] of plants) {
  fs.rmSync(RED, { recursive: true, force: true });
  fs.cpSync(SRC, RED, { recursive: true });
  const target = findIn(RED, tail);
  const text = target === undefined ? '' : fs.readFileSync(target, 'utf8');
  if (!text.includes(from)) {
    console.log(`PLANT NOT FOUND: ${what} (${from})`);
    process.exitCode = 1;
    continue;
  }
  fs.writeFileSync(target, text.replace(from, to));
  const run = spawnSync(process.execPath, [path.join(WT, 'Temp/check-profile-editor.cjs')], { env: { ...process.env, PROFILE_EDITOR_CHECK_OUT: RED }, encoding: 'utf8' });
  const failed = run.status !== 0;
  if (failed) red += 1;
  const why = (run.stderr.match(/AssertionError \[ERR_ASSERTION\]: [^\n]*/) || [''])[0].slice(0, 140);
  console.log(`${failed ? 'RED  ' : 'GREEN'} ${what} | ${why}`);
}
fs.rmSync(RED, { recursive: true, force: true });
console.log(`red ${red}/${plants.length}`);
if (red !== plants.length) process.exitCode = 1;
