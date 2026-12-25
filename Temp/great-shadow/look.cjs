// This lane's views as pictures, the line as it was and as it is: node Temp/great-shadow/look.cjs --views town,valley [--what was,now] [--was <commit>] [--name after-1]      into out/<view>-<was|name>.png, 600 x 323
if (/town|first|morning/.test(process.argv.join())) process.env.ROUND_WORLD ??= 'temperate:8'; // (Views of one world at a time.)
const fs = require('node:fs'), path = require('node:path'), T = require('./stand.cjs'), { S } = T, { png } = require('../world-ladder/lib.cjs'), OUT = path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf(`--${n}`); return i < 0 ? d : args[i + 1]; }, LINE = opt('was', '536a31b24247'.slice(0, 9)), name = opt('name', 'now');
const deg = (v) => v / T.D, yawAz = (yaw) => ((90 - deg(yaw)) % 360 + 360) % 360, up = yawAz(T.q.yaw);
/** Each: the eye, and the light over its place. The landing's last hour has the sun behind the eye. */
const VIEWS = {
  town: () => [T.eyeOn(T.TOWN), T.lightOn(T.TOWN), T.unit(T.TOWN.at)], 'town-noon': () => [T.eyeOn(T.TOWN), T.lightOn(T.TOWN, 58, 0), T.unit(T.TOWN.at)], 'town-3': () => [T.eyeOn(T.TOWN, 3000, -21), T.lightOn(T.TOWN), T.unit(T.TOWN.at)], 'town-15': () => [T.eyeOn(T.TOWN, 15000, -24), T.lightOn(T.TOWN), T.unit(T.TOWN.at)],
  morning: () => [T.eyeOn(T.MORNING), T.lightOn(T.MORNING), T.unit(T.MORNING.at)], 'morning-back': () => [T.eyeAt(T.unit(T.MORNING.at), T.MORNING.height, 160, 330, -8), T.light(T.unit(T.MORNING.at), 90, 9, 330), T.unit(T.MORNING.at)],
  first: () => [T.eyeOn(T.FIRST), T.lightOn(T.FIRST), T.unit(T.FIRST.at)],
  valley: () => [T.fallen(160), T.light(T.q.at, up + 180 + +opt('aside', 0), +opt('high', 8), up), T.q.at],
  'valley-day': () => [T.fallen(160), T.light(T.q.at, 330, 32, up), T.q.at],
  'bank-32': () => [S.eyeOf('river'), S.sunAt(32), T.q.at], 'bank-12': () => [S.eyeOf('river'), S.sunAt(12), T.q.at],
  'high-3': () => [T.fallen(3000), T.light(T.q.at, up + 180 + 40, 14, up), T.q.at], 'high-15': () => [T.fallen(15000), T.light(T.q.at, up + 180 + 40, 14, up), T.q.at],
};
module.exports = { VIEWS };
if (require.main === module) (async () => { for (const what of opt('what', 'was,now').split(',')) { const st = await S.stage({ more: T.more, list: [], from: what === 'was' ? LINE : null }); try { for (const v of opt('views', 'town').split(',')) { const [eye, H, at] = VIEWS[v](), t = Date.now(), r = await st.run('seenAt', S.lookFor(H), eye, Buffer.from(T.behind(eye, at, H).buffer).toString('base64')); png(path.join(OUT, `${v}-${what === 'was' ? 'was' : name}.png`), st.cells(r.px), 600, 323); console.log(v, what, JSON.stringify(r.told), Date.now() - t, 'ms'); } } finally { await st.close(); } } process.exit(0); })().catch((e) => { console.error(e); process.exit(1); });
