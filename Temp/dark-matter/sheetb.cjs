// node sheetb.cjs <out.png>: sheet B, the ending and the opening: five stills, the fullest at his screen's size, three of the sealing.
const { sky, blow, D, sharp } = require('./kit.cjs');
const out = process.argv[2];
const label = (big, small, w = 636) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="44"><text x="4" y="19" font-family="Consolas, monospace" font-size="18" font-weight="700" fill="#f5f1ff">${big}</text><text x="4" y="38" font-family="Consolas, monospace" font-size="14" fill="#a9a4b8">${small}</text></svg>`);
const frame = (f, k, n) => {
  D.DARK.look = 'unseen';
  const s = sky({ f, n });
  s.draw();
  return blow(s.pixels, 640, 0, 0, 640, 360, k);
};
(async () => {
  const tiles = [];
  let top = 0;
  const row = async (stills) => {
    for (let i = 0; i < stills.length; i += 1) {
      const [f, big, small, n] = stills[i];
      const b = frame(f, 1, n);
      const left = i * 640 + (i === 1 ? 1 : i === 2 ? 3 : 0);
      tiles.push({ input: label(big, small), left, top: top + 4 });
      const cut = await sharp(b.data, { raw: { width: 640, height: 360, channels: 3 } }).extract({ left: 1, top: 0, width: 637, height: 360 }).raw().toBuffer();
      tiles.push({ input: cut, raw: { width: 637, height: 360, channels: 3 }, left, top: top + 50 });
    }
    top += 424;
  };
  await row([
    [0.9905, '1. EVERYTHING DRAWS IN', 'the last of the old universe falls into the middle', 157],
    [0.9968, '2. ONE POINT', 'all of it', 157],
    [0.9995, '3. BLACK', 'one held beat, about five seconds', 157],
  ]);
  await row([
    [0.0006, '4. EVERY VAULT OPENS AT ONCE', 'thirty points, each in its own colours'],
    [0.0019, '5. IT POURS OUT', 'seven seconds on'],
    [0.0034, '6. ALONG THE HIDDEN THREADS', 'twelve seconds on'],
  ]);
  const big = frame(0.0125, 3);
  tiles.push({ input: label('7. COLOUR AT ITS FULLEST (your screen, full size)', 'the one time the dark matter itself is seen: the web the new universe will grow along. About a minute of every hour', 1900), left: 0, top: top + 4 });
  tiles.push({ input: big.data, raw: { width: 1920, height: 1080, channels: 3 }, left: 0, top: top + 50 });
  top += 50 + 1080 + 14;
  await row([
    [0.027, '8. IT SEALS', 'back to dark, point by point'],
    [0.0325, '9. THE THREADS LAST', 'the brightest of it is the last to go dark'],
    [0.06, '10. WHAT IS LEFT', 'the young matter (the 15%) and the sealed vaults'],
  ]);
  await sharp({ create: { width: 1920, height: top, channels: 3, background: '#17141f' } }).composite(tiles).png({ compressionLevel: 9 }).toFile(out);
})();
