/*
 * LOOK BACK, stills: today above, this below, at one minute, twice as large as the window.
 *   node Temp/look-back/still.cjs <out folder> <minute,minute> [--stage world] [--out 6] [--turn left,left] [--alone: the far galaxies by themselves]
 */
const fs = require('node:fs'), path = require('node:path'), sharp = require('sharp');
const K = require('./kit.cjs'), opt = (n, d) => { const i = process.argv.indexOf(n); return i < 0 ? d : process.argv[i + 1]; };
const ALONE = process.argv.includes('--alone'), [, , dir, list] = process.argv, S = 2, HEAD = 40, how = { stage: opt('--stage', 'world'), out: Number(opt('--out', 0)), turn: opt('--turn', '').split(',').filter(Boolean) };
const name = `${ALONE ? 'alone-' : ''}${how.stage}-${how.out}${how.turn.map((t) => t[0]).join('')}`;
const big = (px) => sharp(Buffer.from(px.buffer.slice(0)), { raw: { width: K.W, height: K.H, channels: 4 } }).removeAlpha().resize(K.W * S, K.H * S, { kernel: 'nearest' }).png().toBuffer();
const head = (t) => sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${K.W * S}" height="${HEAD}"><rect width="100%" height="100%" fill="#15171a"/><text x="14" y="29" font-family="DejaVu Sans" font-weight="bold" font-size="25" fill="#f0f0e6">${t}</text></svg>`)).png().toBuffer();
(async () => {
  fs.mkdirSync(dir, { recursive: true });
  const sides = [false, true].map((on) => K.stand(on, how));
  for (const m of list.split(',').map(Number)) {
    const clock = `${Math.floor(m)}:${String(Math.round((m % 1) * 60)).padStart(2, '0')}`, made = [];
    for (const me of sides) { me.at(m); made.push({ px: (ALONE ? me.alone : me.px).slice(), specks: me.specks }); }
    let differ = 0; for (let i = 0; i < made[0].px.length; i += 1) if (made[0].px[i] !== made[1].px[i]) differ += 1;
    console.log(`${name} ${clock}: far galaxies in view ${made[0].specks} today, ${made[1].specks} this; ${differ} cells differ`);
    await sharp({ create: { width: K.W * S, height: 2 * (HEAD + K.H * S), channels: 3, background: '#000' } }).composite([
      { input: await head(`${clock} · TODAY`), left: 0, top: 0 }, { input: await big(made[0].px), left: 0, top: HEAD },
      { input: await head(`${clock} · LIGHT TAKES TIME`), left: 0, top: HEAD + K.H * S }, { input: await big(made[1].px), left: 0, top: 2 * HEAD + K.H * S },
    ]).png().toFile(path.join(dir, `${name}-${clock.replace(':', '')}.png`));
  }
})().catch((e) => { console.error(e); process.exitCode = 1; });
