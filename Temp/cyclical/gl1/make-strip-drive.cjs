// The strip for GL1: drive-cyclical's dive part, diving with the wheel at the middle instead of the = key (the = key's dive
// is red on the committed code before GL1 too). Written to Temp/cyclical/gl1/strip-drive.cjs; scripts/ is untouched.
const fs = require('fs');
let s = fs.readFileSync('scripts/drive-cyclical.cjs', 'utf8').replace(/\r\n/g, '\n');
const a = `      for (let n = 0; n < 14; n += 1) {
        await sky('=');
        await sleep(80);
      }`;
if (s.split(a).length !== 2) throw new Error('loop');
s = s.replace(a, `      await page.mouse.move(640, 360);
      for (let n = 0; n < 40 && !inside(await meter()); n += 1) {
        await page.mouse.wheel(0, -120);
        await sleep(350);
      }
      console.log('      (strip drive: dived with the wheel at the middle)');`);
s = s.split("require('./").join("require('../../../scripts/");
s = s.split('__dirname, \'..\'').join('__dirname, \'..\', \'..\', \'..\'');
fs.writeFileSync('Temp/cyclical/gl1/strip-drive.cjs', s);
console.log('ok');
