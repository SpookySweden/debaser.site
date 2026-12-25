// BEFORE beside NEW, one place from orbit to the ground.  node Temp/dried-sea/sheet.cjs out.png --id s138p0 --views 2.2,1.12,1.03,1.008 [--back 0.24] [--turn 0] [--sun 0.62] [--clouds]
const { spawn } = require('node:child_process');
const path = require('node:path'), fs = require('node:fs'), os = require('node:os');
const sharp = require('sharp');
const { label } = require('../new-worlds/draw.cjs');
(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dry-')), rest = process.argv.slice(3);
  const one = (name, more) => new Promise((done, bad) => spawn(process.execPath, [path.join(__dirname, 'look.cjs'), path.join(dir, name), ...rest, '--across', '1', ...more], { stdio: 'inherit' }).on('close', (c) => (c === 0 ? done(path.join(dir, name)) : bad(new Error(name)))));
  const [was, now] = await Promise.all([one('was.png', ['--off']), one('now.png', [])]);
  const { width, height } = await sharp(now).metadata();
  await sharp({ create: { width: width * 2, height, channels: 3, background: '#fff' } }).composite([{ input: was, left: 0, top: 0 }, { input: now, left: width, top: 0 }, { input: label('BEFORE', 24), left: 8, top: 8 }, { input: label('NEW', 24), left: width + 8, top: 8 }]).png({ compressionLevel: 9 }).toFile(process.argv[2]);
  fs.rmSync(dir, { recursive: true });
})();
