/* Pictures (0xAABBGGRR, one after another) into a film, each dot drawn twice as large. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');

function encoder(file, w, h, fps) {
  fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
  const args = ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${w}x${h}`, '-r', String(fps), '-i', '-', '-vf', 'scale=iw*2:ih*2:flags=neighbor,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '21', '-maxrate', '9000k', '-bufsize', '18000k', '-movflags', '+faststart', file];
  const ff = spawn('ffmpeg', args, { stdio: ['pipe', 'inherit', 'inherit'] });
  const ended = new Promise((done, failed) => {
    ff.on('close', done);
    ff.on('error', failed);
  });
  return {
    add: async (frame) => {
      if (!ff.stdin.write(Buffer.from(new Uint8Array(frame.buffer.slice(0))))) await new Promise((go) => ff.stdin.once('drain', go));
    },
    end: async () => {
      ff.stdin.end();
      const code = await ended;
      if (code !== 0) throw new Error(`the encoder ended with ${code}`);
      return `${file}, ${(fs.statSync(file).size / 1e6).toFixed(1)} MB`;
    },
  };
}
module.exports = { encoder };
