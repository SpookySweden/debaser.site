// THE WHOLE FLIGHT AS A STRIP: the real page (page.cjs), moved by a real mouse's wheel alone, down to the bank and back up past where it began; a still each roll, full size, and all of them in one sheet a way (needs python3 with PIL). It is paced as page.cjs is.
//   node Temp/fly-the-land/strip.cjs [--base http://localhost:PORT] [--rolls 27] [--each 13]        into Temp/fly-the-land/out/strip/: down-NN.png, up-NN.png, first-NN.png (from the page's opening until the land lies over today's)
const fs = require('node:fs'), path = require('node:path'), { execFileSync } = require('node:child_process'), { open } = require('./page.cjs'), OUT = path.join(__dirname, 'out/strip');
const opt = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]; }, two = (n) => String(n).padStart(2, '0');
(async () => {
  fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true }); const t0 = Date.now(), at = () => `${((Date.now() - t0) / 1000).toFixed(0)} s`, P = await open({ key: 'land=soft', base: opt('base'), wide: 1280, tall: 720 }), shot = (n) => P.page.screenshot({ path: path.join(OUT, `${n}.png`) }), told = [];
  const settle = async (most) => { for (let k = 0; k < most; k += 1) await P.next(); };
  let n = 0, said = '', after = 0; for (let k = 0; k < 900 && after < 45; k += 1) { await P.next(); const w = (await P.words()) ?? ''; if (w !== said) { said = w; console.log(at(), w); } if (w.includes('TODAY')) break; if (w.startsWith('THE NEW GROUND') && !w.includes('COMING')) after += 1; if (after > 0 ? after % 4 === 1 && after < 45 : k % 40 === 0) { await shot(`first-${two(n)}`); n += 1; } }
  for (const [way, by] of [['down', -100], ['up', 100]]) for (let roll = 0; roll <= +opt('rolls', 27) + (way === 'up' ? 6 : 0); roll += 1) {
    if (roll > 0) { await P.page.mouse.wheel(0, by); await settle(+opt('each', 13)); } if (way === 'down' && roll === +opt('rolls', 27)) await settle(80); await shot(`${way}-${two(roll)}`); const w = await P.words(); told.push(`${way} ${roll}: ${w?.match(/[\d.]+ K?M UP/)?.[0] ?? w}`); if (roll % 5 === 0) console.log(at(), told.at(-1)); }
  fs.writeFileSync(path.join(OUT, 'told.txt'), told.join('\n')); console.log('done', at(), JSON.stringify(await P.page.evaluate(() => window.__sky.failed)), P.wrong.slice(0, 4)); await P.close();
  execFileSync('python3', ['-c', `
import glob,os,re
from PIL import Image, ImageDraw
d=${JSON.stringify(OUT)}; told={l.split(':')[0]:l.split(': ')[1] for l in open(d+'/told.txt').read().split('\\n') if ': ' in l}
for w in ('first','down','up'):
  f=sorted(glob.glob(d+'/'+w+'-*.png')); c=4; I=Image.new('RGB',(c*484,((len(f)+c-1)//c)*290)); D=ImageDraw.Draw(I)
  for k,p in enumerate(f):
    I.paste(Image.open(p).convert('RGB').resize((480,270),Image.NEAREST),((k%c)*484,(k//c)*290+18)); D.text(((k%c)*484+4,(k//c)*290+3),told.get(f'{w} {k}',f'{w} {k}'),fill=(255,255,255))
  I.save(d+'/sheet-'+w+'.png')`]);
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
