// Titles on the film's pictures, and the film: node Temp/living-ground/reel.cjs <pictures> <out.mp4> [fps]
const sharp = require('sharp'); const fs = require('node:fs'); const path = require('node:path'); const { spawn } = require('node:child_process');
const CHAPTERS = process.env.TITLES ? JSON.parse(process.env.TITLES) : require('./film.cjs').CHAPTERS;
const [dir, out, fps] = process.argv.slice(2);
const files = fs.readdirSync(dir).filter((f) => /^f\d+\.png$/.test(f)).sort(); const all = files.length;
const W = 1440, H = 810, BAR = 110;
const title = (t) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${BAR}"><rect width="100%" height="100%" fill="#000"/><text x="30" y="74" font-family="Arial" font-weight="700" font-size="54" fill="#fff">${t}</text></svg>`);
const ff = spawn(process.env.FFMPEG ?? 'ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${W}x${H + BAR}`, '-r', String(fps ?? 15), '-i', '-', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '15', '-preset', 'veryfast', '-threads', '2', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
(async () => {
  const bars = await Promise.all(CHAPTERS.map(([, t]) => sharp(title(t)).removeAlpha().raw().toBuffer()));
  for (const [i, f] of files.entries()) {
    let k = 0; while (k + 1 < CHAPTERS.length && i / all >= CHAPTERS[k + 1][0]) k += 1;
    const px = await sharp(path.join(dir, f)).resize(W, H, { kernel: 'nearest' }).removeAlpha().raw().toBuffer();
    if (!ff.stdin.write(Buffer.concat([bars[k], px]))) await new Promise((d) => ff.stdin.once('drain', d));
  }
  ff.stdin.end();
})();
ff.on('close', (c) => process.exit(c));
