/*
 * One of a galaxy's own clouds from a place in it, drawn once for each cause changed by itself: node Temp/NEBULA-LOOK/grain.cjs which=3 cloud=3329552733 on=10110111 from=-0.27,0.01,-0.3 at=0,0,0 base:long=1.4 rough:long=1 ...
 * (name:options of still.cjs with + between; into Temp/shots/grain/<name>.png)
 */
const { spawn } = require('node:child_process'), path = require('node:path'), fs = require('node:fs');
const args = process.argv.slice(2), opt = Object.fromEntries(args.filter((a) => !a.includes(':')).map((a) => a.split('=')));
const { ROOT, home, loader } = require('../nebula-body/world.cjs'), L = loader(ROOT, []), H = L.of('cyclical/nebula-hookup.ts');
const minute = Number(opt.minute ?? 24), p = home(L, { w: 240, h: 135, minute, cycle: 60, which: Number(opt.which ?? 3), changes: { cell: 8 } }), g = p.sky();
const every = require('../NEBULAE/fly.cjs').clouds(p)(minute / 60);
if (opt.list) for (const c of every) console.log(`${c.kind} ${c.seed} size ${c.size.toFixed(0)} thick ${c.thick.toFixed(2)} long ${c.long.toFixed(2)} at ${[c.x, c.y, c.z].map((q) => q.toFixed(0)).join(',')}   stars nearest its middle (its sizes off): ${g.systems.map((s, k) => [Math.hypot(s.x - c.x, s.y - c.y, s.z - c.z) / c.size, k]).sort((a, b) => a[0] - b[0]).slice(0, 5).map(([o, k]) => `${k}@${o.toFixed(2)}`).join(' ')}`);
// (`cloud=dark0`: the largest dark one, and so on.)
const n = /^dark/.test(opt.cloud) ? every.filter((c) => c.kind === 'dark').sort((a, b) => b.size - a.size)[Number(opt.cloud.slice(4))] : every.find((c) => c.seed === Number(opt.cloud));
const lamps = n.suns.map((k) => H.lampOf(k === n.sun ? { ...g.systems[k], heat: 1 } : g.systems[k], n)).filter((_, k) => (opt.on ?? '')[k] !== '0');
const own = [`kind=${n.kind}`, `seed=${n.seed}`, `along=${n.along}`, `stretch=${n.long}`, `thick=${n.thick}`, `dusty=${Math.round(n.dusty * 8) / 8}`, `age=${H.frontAt(n.age)}`, `lamps=${lamps.length === 0 ? 'none' : lamps.map((l) => [l.x, l.y, l.z, l.heat, l.power].map((q) => q.toFixed(4)).join(',')).join(';')}`, `from=${opt.from}`, `at=${opt.at ?? '0,0,0'}`, 'lampmarks=0', `stars=${opt.stars ?? 0}`, ...(opt.ground ? [`ground=${opt.ground}`] : []), ...(H.skyLightOn && opt.nosky === undefined ? [`sky=${H.skyLightOn(n, n.kind === 'dark' ? g.systems : g.systems.filter((_, k) => !n.suns.includes(k)), g.portrait.field.radius).map((q) => q.toFixed(3)).join(',')}`, 'scattered=1'] : []), `size=${opt.size ?? '640x360'}`, `dots=${opt.dots ?? 150}`, 'hands=1', 'big=1'];
console.log(own.join(' '));
const out = path.join('Temp', 'shots', 'grain'); fs.mkdirSync(out, { recursive: true });
Promise.all(args.filter((a) => a.includes(':')).map((a) => new Promise((done) => { const [, name, more] = /^(\w+):(.*)$/.exec(a); const c = spawn(process.execPath, [path.join('Temp', 'NEBULA-LOOK', 'still.cjs'), path.join(out, `${name}.png`), ...own, ...more.split('+').filter(Boolean)], { stdio: ['ignore', 'pipe', 'pipe'] }); let said = ''; c.stdout.on('data', (d) => (said += d)); c.stderr.on('data', (d) => (said += d)); c.on('close', () => { console.log(name, said.trim().slice(-300)); done(); }); }))).then(() => process.exit(0));
