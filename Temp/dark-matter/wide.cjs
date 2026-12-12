// node wide.cjs <out.png> <f,f,...> [look look ...] [x,y,w,h,scale]: the widest view at those points of the cycle (rows) in
// each look (columns), that part of it, that many screen dots a cell (all of it, two, if left out). A look with a '+' after it
// has its far light as the numbers after that say: unseen+more:6,arc:2
const { sky, D, sharp, blow } = require('./kit.cjs');
const [out, fs, looks = 'goo unseen', part = '0,0,640,360,2'] = process.argv.slice(2);
const [px, py, pw, ph, scale] = part.split(',').map(Number);
(async () => {
  const tiles = [];
  const [rows, cols] = [fs.split(',').map(Number), looks.split(' ')];
  const was = { ...D.WIDE };
  const [tw, th] = [pw * scale + 6, ph * scale + 6];
  for (let r = 0; r < rows.length; r += 1) {
    for (let c = 0; c < cols.length; c += 1) {
      const [look, how] = cols[c].split('+');
      D.DARK.look = look;
      Object.assign(D.WIDE, was);
      if (how) for (const each of how.split(',')) D.WIDE[each.split(':')[0]] = Number(each.split(':')[1]);
      const s = sky({ f: rows[r] });
      for (let k = 0; k < 4; k += 1) s.draw();
      const b = blow(s.pixels, 640, px, py, pw, ph, scale);
      tiles.push({ input: b.data, raw: { width: b.w, height: b.h, channels: 3 }, left: c * tw, top: r * th });
    }
  }
  await sharp({ create: { width: cols.length * tw - 6, height: rows.length * th - 6, channels: 3, background: '#888' } }).composite(tiles).png().toFile(out);
})();
