/* Is ffmpeg here? node Temp/GALAXY/has.cjs */
const { spawnSync } = require('node:child_process'); for (const f of ['ffmpeg', 'ffmpeg.exe']) { const r = spawnSync(f, ['-version'], { encoding: 'utf8' }); console.log(f, r.error ? r.error.code : r.stdout.split('\n')[0]); }
