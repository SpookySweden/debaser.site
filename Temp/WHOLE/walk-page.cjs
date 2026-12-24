// WALK.md as one page with its pictures inside: node walk.cjs <WHOLE folder> <out.html>
const fs = require('fs'), path = require('path'), sharp = require(require.resolve('sharp', { paths: [__dirname, path.join(__dirname, '..', '..', '..', '..', '..')] }));
const [, , dir, out] = process.argv, esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const inline = (s) => esc(s).replace(/\[\*\*(.+?)\*\*\]\((.+?)\)/g, '<a href="$2">$1</a>').replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
(async () => {
  const lines = fs.readFileSync(path.join(dir, 'WALK.md'), 'utf8').split(/\r?\n/), html = []; let list = false, n = 0;
  const close = () => { if (list) { html.push('</ul>'); list = false; } };
  for (const l of lines) {
    let m;
    if (/^STATE:/.test(l) || l.trim() === '') { continue; }
    if ((m = /^!\[(.*?)\]\((.*?)\)/.exec(l))) { close(); const buf = await sharp(path.join(dir, m[2])).resize({ width: 1200, withoutEnlargement: true }).webp({ quality: 74, effort: 6 }).toBuffer(), meta = await sharp(buf).metadata(); html.push(`<img src="data:image/webp;base64,${buf.toString('base64')}" width="${meta.width}" height="${meta.height}" alt="${esc(m[1])}"${n++ < 0 ? '' : ''}>`); continue; }
    if ((m = /^(#{1,2}) (.*)/.exec(l))) { close(); const h = m[1].length === 1 ? (html.length ? 'h2' : 'h1') : 'h3'; html.push(`<${h}>${inline(m[2])}</${h}>`); continue; }
    if (/^---$/.test(l)) { close(); html.push('<hr>'); continue; }
    if ((m = /^- (.*)/.exec(l))) { if (!list) { html.push('<ul>'); list = true; } html.push(`<li>${inline(m[1])}</li>`); continue; }
    close(); html.push(`<p>${inline(l)}</p>`);
  }
  close();
  fs.writeFileSync(out, `<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>The walk: from everything, down to one galaxy</title><style>
:root{color-scheme:dark}*{box-sizing:border-box}body{margin:0;background:#0b0a10;color:#f3eee4;font:400 23px/1.5 Verdana,Tahoma,"DejaVu Sans",sans-serif;-webkit-text-size-adjust:100%}
main{max-width:1000px;margin:0 auto;padding:22px 18px 80px}h1{font-size:38px;line-height:1.2;margin:14px 0 22px}h2{font-size:32px;line-height:1.25;margin:44px 0 14px;color:#ffd27a}h3{font-size:27px;line-height:1.3;margin:34px 0 8px;color:#ffc1a6}
p{margin:14px 0}ul{padding-left:1.1em;margin:12px 0}li{margin:12px 0}strong{color:#fff}img{display:block;width:calc(100% + 36px);max-width:none;height:auto;margin:18px -18px;border:0}hr{border:0;border-top:2px solid #3a3347;margin:44px 0 0}a{color:#9fc7ff;text-underline-offset:4px}a:focus-visible{outline:4px solid #ffd27a;outline-offset:4px}
@media(min-width:1040px){img{width:100%;margin:22px 0}}
</style></head><body><main>\n${html.join('\n')}\n</main></body></html>\n`);
  console.log(`${n} pictures, ${(fs.statSync(out).size / 1e6).toFixed(1)} MB`);
})();
