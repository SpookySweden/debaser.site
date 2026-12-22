// One of the paused game's own checks, brought over with its rules: it claims what it claimed there. Run by
// Temp/check-life-core.cjs on the compiled app/lib/life/core/sim/legends.ts.
const LIFE = require('node:path').resolve(process.env.LIFE_CORE_OUT || 'Temp/life-core-out');
// Checks the rules for which facts of a world's pre-history are kept (src/sim/legends.ts): (Temp/check-life-core.cjs).
const legends_1 = require(`${LIFE}/core/sim/legends.js`);
const data = { perYear: 2, notable: ['gone', 'born'], notDeaths: ['left'], causeSteps: 2 };
const fact = (id, type, caused_by = null, details = {}) => ({ id, tick: Number(id.slice(1)), type, details, caused_by });
let fails = 0;
const ok = (good, what) => {
    if (!good) {
        fails++;
        console.error(`FAIL: ${what}`);
    }
};
const ids = (l) => l.map((f) => f.id).join(',');
ok((0, legends_1.isDeath)(fact('e1', 'gone', null, { cause: 'starved' }), data), 'starving is dying');
ok(!(0, legends_1.isDeath)(fact('e1', 'gone', null, { cause: 'left' }), data), 'leaving is not dying');
ok(!(0, legends_1.isDeath)(fact('e1', 'born'), data), 'a birth is not dying');
const original = fact('e1', 'born', null, { name: 'A' });
const marked = (0, legends_1.asLegend)(original);
ok(marked.details.legend === true && marked.details.name === 'A', 'a legend is marked and keeps its details');
ok(original.details.legend === undefined, 'marking leaves the original alone');
// The most notable first, at most perYear of them; what isn't notable isn't kept; leavings aren't notable.
let l = new legends_1.Legends(data);
l.add([fact('e1', 'born'), fact('e2', 'starving'), fact('e3', 'gone', null, { cause: 'left' }), fact('e4', 'born'), fact('e5', 'gone', null, { cause: 'old' })]);
ok(ids(l.kept()) === 'e1,e5', `one death and the earliest birth, in the order they happened: ${ids(l.kept())}`);
ok(l.kept().every((f) => f.details.legend === true), 'all kept are marked');
// A hard year's deaths don't crowd out its births.
l = new legends_1.Legends(data);
l.add([fact('e1', 'gone', null, { cause: 'old' }), fact('e2', 'gone', null, { cause: 'old' }), fact('e3', 'gone', null, { cause: 'old' }), fact('e4', 'born')]);
ok(ids(l.kept()) === 'e1,e4', `one of each kind in turn: ${ids(l.kept())}`);
// Causes are kept within causeSteps; beyond that the link is cut, so no kept fact points at one let go.
l = new legends_1.Legends(data);
l.add([fact('e1', 'couple'), fact('e2', 'expecting', 'e1'), fact('e3', 'starving', 'e2'), fact('e4', 'gone', 'e3', { cause: 'starved' })]);
const kept = l.kept();
ok(ids(kept) === 'e2,e3,e4', `two steps of causes kept: ${ids(kept)}`);
ok(kept[0].caused_by === null, 'the cause past causeSteps is cut');
ok(kept[2].caused_by === 'e3', 'a kept cause stays');
// A cause in the year before is found; one further back isn't; the cap is each year's own.
l = new legends_1.Legends(data);
l.add([fact('e1', 'starving'), fact('e2', 'born'), fact('e3', 'born'), fact('e4', 'born')]);
l.add([fact('e5', 'starving', 'e1')]);
l.add([fact('e6', 'gone', 'e5', { cause: 'starved' }), fact('e7', 'gone', 'e1', { cause: 'starved' })]);
const across = l.kept();
ok(ids(across) === 'e2,e3,e5,e6,e7', `a year's cause kept, an older one not: ${ids(across)}`);
ok(across.find((f) => f.id === 'e6')?.caused_by === 'e5' && across.find((f) => f.id === 'e7')?.caused_by === null, 'links across the years');
ok(across.every((f) => f.caused_by === null || across.some((c) => c.id === f.caused_by)), 'every cause is a kept fact');
// The same facts give the same legends.
const twice = () => {
    const x = new legends_1.Legends(data);
    x.add([fact('e1', 'born'), fact('e2', 'gone', 'e1', { cause: 'old' })]);
    return JSON.stringify(x.kept());
};
ok(twice() === twice(), 'the same facts give the same legends');
if (fails)
    process.exit(1);
console.log('legends: all good');
