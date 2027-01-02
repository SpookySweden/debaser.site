/**
 * LAST HAND (docs/lanes/last-hand/BRIEF.md): a background's finished picture goes over the graphics card and no cell of it changes.
 * A real browser runs the site's own thread file (`app/lib/backdrops/backdrop.worker.ts`), and after every picture what lies on
 * its canvas is read back and held against the same picture put there with `putImageData`, today's way.
 *
 *   node Temp/check-last-hand.cjs             the claims, then every planted fault (each must turn its claim red)
 *   node Temp/check-last-hand.cjs --stills    also writes docs/lanes/last-hand/stills/door.png
 *
 * The browser's card here is the software one, which the site rightly refuses; `Temp/last-hand/thread.js` lets it through for
 * the runs that need a card. So this proves that the way is right, not how fast it is, nor what a real card's driver does.
 *
 * Nothing is compiled beforehand: each module is turned into JavaScript as the browser asks for it, so no old copy can be
 * tested. A planted fault is a change to one line on that way; it fails loudly if the line is no longer there.
 */
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const ts = require('typescript');
const { chromium } = require('playwright-core');
const { findChrome, GL_ARGS } = require('../scripts/browser.cjs');

const ROOT = path.join(__dirname, '..');
const LIB = path.join(ROOT, 'app', 'lib');
setTimeout(() => { console.error('check-last-hand: over its own time limit (240 s), stopped'); process.exit(3); }, 240_000).unref();

const HAND = 'backdrops/last-hand.js', THREAD = 'backdrops/backdrop.worker.js';
const FAULTS = {
  smooth: [HAND, /uvec4 p = (texelFetch\(picture, ivec2\()int\(gl_FragCoord\.x\)(, high - 1 - int\(gl_FragCoord\.y\)\), 0\));/, 'uvec4 p = ($1int(gl_FragCoord.x)$2 + $1max(0, int(gl_FragCoord.x) - 1)$2) / 2u;'],
  flag: [HAND, /imageSmoothingEnabled = false/, 'imageSmoothingEnabled = true'],
  twice: [HAND, /premultipliedAlpha: true/, 'premultipliedAlpha: false'],
  unnoticed: [HAND, /\.isContextLost\(\)/g, '.isEnabled(0x0be2)'],
  dropped: [THREAD, /context\.drawImage\(last, 0, 0, message\.w, message\.h\);/, ''],
  trusting: [HAND, /IMITATED\.test\([^\n]*\)\) \{/, 'false) {'],
  edges: [HAND, /antialias: false/, 'antialias: true'],
};
const HELPERS = /(bake-boot|nebula\/boot|block-boot)\.js$/;
const made = new Map();
function code(name, fault) {
  const file = path.join(LIB, name.replace(/\.js$/, '.ts'));
  if (!file.startsWith(LIB) || !fs.existsSync(file)) return null;
  // The helper threads stay away (their files are not found): what they bake arrives when it likes, and two runs could not be held together.
  if (HELPERS.test(name)) return null;
  if (!made.has(name)) {
    const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
    made.set(name, js.replace(/((?:from|import)\s*\(?\s*)(['"])(\.[^'"]*)\2/g, (_, a, q, to) => `${a}${q}${to}${fs.existsSync(path.join(path.dirname(file), `${to}.ts`)) ? '' : '/index'}.js${q}`));
  }
  const js = made.get(name), plant = FAULTS[fault];
  if (plant === undefined || plant[0] !== name) return js;
  const bad = js.replace(plant[1], plant[2]);
  if (bad === js) throw new Error(`the fault "${fault}" found nothing to spoil in ${name}`);
  return bad;
}

const asked = new Map();
const server = http.createServer((request, response) => {
  const [, job, fault, ...rest] = new URL(request.url, 'http://x').pathname.split('/'), name = rest.join('/');
  let body = null;
  try {
    if (job === '') body = '<!doctype html><title>last hand</title>';
    else if (name === 'thread.js') body = fs.readFileSync(path.join(__dirname, 'last-hand', 'thread.js'), 'utf8');
    else if (name) { if (!asked.has(job)) asked.set(job, []); asked.get(job).push(name); body = code(name, fault); if (body === null && !HELPERS.test(name)) throw new Error(`no such module: ${name}`); }
  } catch (e) { console.error(e.message); process.exitCode = 1; }
  response.writeHead(body === null ? 404 : 200, { 'content-type': job === '' ? 'text/html' : 'text/javascript' });
  response.end(body ?? '');
});

let reds = 0, greens = 0;
const claim = (good, words) => { if (good) greens += 1; else reds += 1; console.log(`${good ? 'ok  ' : 'RED '} ${words}`); };

(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const browser = await chromium.launch({ executablePath: findChrome(), args: GL_ARGS });
  try {
    const page = await browser.newPage();
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    let id = 0;
    const jobs = [];
    // As many runs at once as there are processors to spare.
    const room = Math.max(1, Math.min(4, os.cpus().length - 1));
    let busy = 0;
    const waiting = [];
    const run = (wish) => {
      const job = { on: true, card: 'real', kind: 'run', engine: 'fluid', w: 384, h: 216, ground: 0, pictures: 60, ...wish }, name = `j${(id += 1)}`;
      const it = (async () => {
        if (busy >= room) await new Promise((r) => waiting.push(r)); else busy += 1;
        const began = Date.now();
        try {
          const got = await page.evaluate(({ job, url }) => new Promise((yes) => {
            const canvas = document.createElement('canvas'), errors = [];
            document.body.append(canvas);
            const off = canvas.transferControlToOffscreen(), worker = new Worker(url, { type: 'module' });
            worker.onerror = (e) => { errors.push(e.message || 'did not load'); yes({ errors }); };
            worker.addEventListener('message', (e) => { worker.terminate(); canvas.remove(); if (e.data.notes.cells) e.data.notes.cells = Array.from(e.data.notes.cells); yes({ ...e.data, errors }); });
            worker.postMessage({ ...job, canvas: off }, [off]);
          }), { job, url: `/${name}/${wish.fault ?? 'none'}/thread.js` });
          if (process.env.TIMES) console.log(`     ${name} ${job.kind} ${job.engine} ${job.w} x${job.pictures}: ${((Date.now() - began) / 1000).toFixed(1)} s`);
          got.asked = asked.get(name) ?? [];
          if (got.errors.length > 0 || got.failed?.length > 0) got.broke = [...got.errors, ...(got.failed ?? [])].join('; ');
          return got;
        } finally {
          const next = waiting.shift();
          if (next) next(); else busy -= 1;
        }
      })();
      jobs.push(it);
      return it;
    };
    const same = (a, b) => !a.broke && !b.broke && a.hashes.length === b.hashes.length && a.hashes.every((h, n) => h === b.hashes[n]);
    const right = (r) => !r.broke && r.pictures > 0 && r.differ === 0;
    // (Every colour with every see-throughness: solid ones to the bit; the rest within one step of 255 as they are seen. Two canvases of one browser no longer round a see-through cell alike when it is read back:
    // on 2 January 2027 1,134 of 65,536 were apart, by 0.98 of a step at the most, none of them solid. In the real pictures, above, none is.)
    const rightTable = (r) => !r.broke && r.pictures > 0 && (r.most ?? 0) <= 1 && (r.solidBad ?? 0) === 0;
    const said = (r) => r.broke ?? `${r.differ} of ${r.pictures} pictures differ${r.firstBad ? `, first at ${r.firstBad.picture} by ${r.firstBad.cells} cells, at the most ${(r.most ?? 0).toFixed(2)} steps of 255 as seen, ${r.solidBad ?? 0} of them solid` : ''}`;
    const HALF = 0x80604020, GROUND = 0xff281218;
    const changes = { kind: 'changes', engine: 'cyclical', w2: 500, h2: 281 };
    const lost = { pictures: 1000, loseAfter: 500 };

    // Everything is set going at once and read in order below.
    const thousand = [];
    for (const engine of ['fluid', 'starfieldplus']) for (const [w, h] of [[384, 216], [600, 323]]) for (const ground of [0, GROUND]) thousand.push(run({ engine, w, h, ground, pictures: 125 }));
    const halves = [run({ ground: HALF, engine: 'starfieldplus' }), run({ ground: HALF, engine: 'starfieldplus', w: 600, h: 323 })];
    const table = run({ kind: 'table' });
    const gone = run(lost), goneToday = run({ ...lost, on: false });
    const inside = run({ loseInside: 30 });
    const slow = run({ slowFrom: 21, pictures: 100 });
    const changed = run(changes), changedToday = run({ ...changes, on: false });
    // PHOTO in the other world: it is the one whose own key it is (and there a new size begins the world anew).
    const pictures = { ...changes, engine: 'starfieldplus', photos: true }, taken = run(pictures), takenToday = run({ ...pictures, on: false });
    const today = run({ on: false }), refused = Object.fromEntries(['honest', 'unflagged', 'none'].map((card) => [card, run({ card })]));
    const door = run({ kind: 'door', engine: 'starfieldplus', w: 600, h: 323, ground: GROUND });
    const bad = {
      smooth: run({ fault: 'smooth' }), flag: run({ fault: 'flag' }), twice: run({ fault: 'twice', ground: HALF, engine: 'starfieldplus' }), twiceTable: run({ fault: 'twice', kind: 'table' }),
      unnoticed: run({ fault: 'unnoticed', loseAfter: 30 }), unnoticedInside: run({ fault: 'unnoticed', loseInside: 30 }),
      dropped: run({ ...changes, fault: 'dropped' }), trusting: run({ fault: 'trusting', card: 'unflagged' }), edges: run({ fault: 'edges', kind: 'door', engine: 'starfieldplus', w: 600, h: 323, ground: GROUND }),
    };
    const broken = [...new Set((await Promise.all(jobs)).map((r) => r.broke).filter(Boolean))];
    if (broken.length === 1 || broken.length > 3) { console.error(`the runs broke: ${broken.join(' | ')}`); process.exitCode = 1; return; }

    console.log('1. A thousand pictures, cell for cell');
    const all = await Promise.all(thousand), sum = (list, k) => list.reduce((s, r) => s + (r[k] ?? 0), 0);
    claim(all.every(right) && sum(all, 'pictures') === 1000, `two worlds, two sizes, ground on and off: ${all.filter((r) => !right(r)).map(said).join('; ') || `${sum(all, 'pictures')} pictures, none differs`}`);
    claim(sum(all, 'byCard') === 1000 && sum(all, 'oldWay') === 0, `all of them came by the card (${sum(all, 'byCard')}; the old way: ${sum(all, 'oldWay')})`);
    claim(sum(all, 'empty') > 1e6, `empty cells among them stayed empty (${sum(all, 'empty')})`);
    console.log(`     half see-through cells in these: ${sum(all, 'partial')}`);
    const h2 = await Promise.all(halves);
    claim(h2.every(right) && sum(h2, 'partial') > 1e6, `a ground that is half see-through: ${h2.map(said).join('; ')} (${sum(h2, 'partial')} such cells)`);
    const t = await table;
    claim(rightTable(t), `every colour with every see-throughness: ${said(t)}`);

    console.log('2. The card taken away');
    const g = await gone, gt = await goneToday;
    claim(right(g) && g.byCard === 500 && g.oldWay === 500, `at picture 500 of 1000: ${said(g)}; ${g.byCard} by the card, then ${g.oldWay} the old way`);
    claim(same(g, gt), `every one of the 1000 is the picture of the same world run without the switch: its clock has not jumped${same(g, gt) ? '' : ` (${gt.broke ?? ''} first other one: ${g.hashes?.findIndex((h, n) => h !== gt.hashes?.[n]) + 1})`}`);
    const i = await inside;
    claim(right(i) && i.byCard === 30 && i.oldWay === 31, `lost while it draws picture 30: ${said(i)}`);
    const s = await slow;
    claim(right(s) && s.oldWay > 60 && s.byCard < 30, `a card grown slow after 20: ${said(s)}; ${s.byCard} by the card, ${s.oldWay} the old way`);

    console.log('3. PHOTO, a new window size, a new theme');
    const c = await changed, ct = await changedToday;
    const keeps = (r) => !r.broke && r.notes.kept.hash === ct.notes.kept.hash;
    claim(right(c) && c.oldWay === 0 && same(c, ct) && c.notes.theme, `${c.pictures ?? 0} pictures through all of it are today's: ${said(c)}`);
    const f = await taken, ft = await takenToday;
    claim(right(f) && same(f, ft) && f.oldWay === 0 && f.photos.length === 2 && f.photos.every((p, n) => p !== null && p.lit > 0 && p.hash === ft.photos[n]?.hash), `both photos are today's (${f.photos?.map((p) => p?.lit).join(' and ')} dots off the ground): ${said(f)}`);
    claim(keeps(c) && c.notes.kept.lit > 0, 'the last picture is kept, stretched, when the size changes');

    console.log('4. No card, or a software one');
    const off = await today;
    claim(right(off) && !off.asked.includes(HAND), 'switched off: last-hand.ts is never asked for');
    for (const [card, words] of [['honest', 'the software card, as this browser gives it'], ['unflagged', 'a software card that only its name gives away'], ['none', 'no WebGL2 at all']]) {
      const r = await refused[card], more = r.asked.filter((n) => !off.asked.includes(n));
      claim(right(r) && same(r, off) && r.byCard === 0 && r.oldWay === 60 && more.join() === HAND, `${words}: today's way, no error; loaded besides: ${more.join() || 'nothing'}`);
    }

    console.log('5. The door');
    const doorGood = (r) => !r.broke && r.notes.door.wrong === 0 && r.notes.door.sky > 1000 && r.notes.door.land > 1000 && r.notes.door.cloud > 1000;
    const d = await door;
    claim(doorGood(d) && right(d), `sky, land, cloud, each cell one of them: ${d.broke ?? JSON.stringify(d.notes.door)}; the picture after it: ${said(d)}`);

    console.log('Planted faults, each must turn its claim red');
    const b = Object.fromEntries(await Promise.all(Object.entries(bad).map(async ([k, v]) => [k, await v])));
    for (const [k, r] of Object.entries(b)) if (r.broke) claim(false, `the fault "${k}" broke the run instead: ${r.broke}`);
    claim(b.smooth.differ > 0, `smoothing (each cell mixed with its neighbour): ${said(b.smooth)}`);
    claim(b.twice.differ > 0 && !b.twiceTable.broke && !rightTable(b.twiceTable), `multiplied by see-throughness twice: ${said(b.twice)}; the table: ${said(b.twiceTable)}`);
    claim(b.unnoticed.differ > 0, `the lost card not noticed: ${said(b.unnoticed)}`);
    claim(b.unnoticedInside.differ > 0, `the card lost in the middle not noticed: ${said(b.unnoticedInside)}`);
    claim(!b.dropped.broke && !keeps(b.dropped), 'the last picture not kept: the canvas is another one after the size changed');
    claim(b.trusting.byCard > 0, `the software card taken for a real one: ${b.trusting.byCard} pictures by it`);
    claim(!b.edges.broke && !doorGood(b.edges), `soft edges at the door: ${JSON.stringify(b.edges.notes?.door)}`);
    console.log(`     (the smoothing switch alone, at one cell to one cell: ${said(b.flag)})`);

    if (process.argv.includes('--stills')) {
      const url = await page.evaluate(({ cells, w, h, by }) => {
        const small = new OffscreenCanvas(w, h), canvas = document.createElement('canvas');
        small.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(new Uint32Array(cells).buffer), w, h), 0, 0);
        canvas.width = w * by; canvas.height = h * by;
        const c = canvas.getContext('2d');
        c.imageSmoothingEnabled = false; c.drawImage(small, 0, 0, w * by, h * by);
        return canvas.toDataURL('image/png');
      }, { cells: d.notes.cells, w: 600, h: 323, by: 4 });
      const to = path.join(ROOT, 'docs', 'lanes', 'last-hand', 'stills');
      fs.mkdirSync(to, { recursive: true });
      fs.writeFileSync(path.join(to, 'door.png'), Buffer.from(url.split(',')[1], 'base64'));
    }
  } finally {
    await browser.close();
    server.close();
  }
  console.log(reds === 0 ? `check-last-hand: all ${greens} hold` : `check-last-hand: ${reds} RED of ${reds + greens}`);
  if (reds > 0) process.exitCode = 1;
})().catch((e) => { console.error(e); process.exit(1); });
