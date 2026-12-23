/*
 * One of a galaxy's own clouds from a place in it, drawn once for each cause changed by itself: node Temp/NEBULA-LOOK/grain.cjs which=3 cloud=3329552733 on=10110111 from=-0.27,0.01,-0.3 at=0,0,0 base:long=1.4 rough:long=1 ...
 * (name:options of still.cjs with + between; into Temp/shots/grain/<name>.png)
 */
const { spawn } = require('node:child_process'), path = require('node:path'), fs = require('node:fs');
const args = process.argv.slice(2), opt = Object.fromEntries(args.filter((a) => !a.includes(':')).map((a) => a.split('=')));
const { ROOT, home, loader } = require('../nebula-body/world.cjs'), L = loader(ROOT, []), H = L.of('cyclical/nebula-hookup.ts');
const minute = Number(opt.minute ?? 24), p = home(L, { w: 240, h: 135, minute, cycle: 60, which: Number(opt.which ?? 3), changes: { cell: 8 } }), g = p.sky();
const n = require('../NEBULAE/fly.cjs').clouds(p)(minute / 60).find((c) => c.seed === Number(opt.cloud));
const lamps = n.suns.map((k) => H.lampOf(k === n.sun ? { ...g.systems[k], heat: 1 } : g.systems[k], n)).filter((_, k) => (opt.on ?? '')[k] !== '0');
const own = [`kind=${n.kind}`, `seed=${n.seed}`, `along=${n.along}`, `stretch=${n.long}`, `thick=${n.thick}`, `dusty=${Math.round(n.dusty * 8) / 8}`, `age=${H.frontAt(n.age)}`, `lamps=${lamps.map((l) => [l.x, l.y, l.z, l.heat, l.power].map((q) => q.toFixed(4)).join(',')).join(';')}`, `from=${opt.from}`, `at=${opt.at ?? '0,0,0'}`, 'lampmarks=0', 'stars=0', `size=${opt.size ?? '640x360'}`, `dots=${opt.dots ?? 150}`, 'hands=1', 'big=1'];
console.log(own.join(' '));
const out = path.join('Temp', 'shots', 'grain'); fs.mkdirSync(out, { recursive: true });
Promise.all(args.filter((a) => a.includes(':')).map((a) => new Promise((done) => { const [, name, more] = /^(\w+):(.*)$/.exec(a); const c = spawn(process.execPath, [path.join('Temp', 'NEBULA-LOOK', 'still.cjs'), path.join(out, `${name}.png`), ...own, ...more.split('+').filter(Boolean)], { stdio: ['ignore', 'pipe', 'pipe'] }); let said = ''; c.stdout.on('data', (d) => (said += d)); c.stderr.on('data', (d) => (said += d)); c.on('close', () => { console.log(name, said.trim().slice(-300)); done(); }); }))).then(() => process.exit(0));
