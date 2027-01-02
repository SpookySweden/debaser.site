/*
 * Check for arranging the blocks of the one-page profile (app/lib/door/arrange.ts), run from the root:
 *   npx tsc app/lib/door/arrange.ts --outDir Temp/door-blocks-render --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop
 *   node Temp/check-door-blocks.cjs
 *
 * What it holds, over the page everybody begins with, an odd one, and 400 made up by chance:
 * 1. Nobody loses a block: seating a page under its head keeps every block, its size, its words and the order of the rest, and seating it twice is once.
 * 2. Whatever is done (put, before, step, resize, add, take off), what comes out is an arrangement the site's own rules let be kept, with the same blocks in it.
 * 3. Before and step put a block exactly where they say in reading order, and nothing else changes places.
 * 4. Put lands on the cell it was given; the head never moves.
 * 5. Larger is larger, smaller is smaller, and taking off takes one off.
 * 6. Only the door's own files know the blocks: nobody without `?try=` is sent them.
 * Planted faults (each must turn it red): node Temp/check-door-blocks.cjs --plant <lose|overlap|order|head|size>
 */
const assert = require('node:assert/strict');
const { readFileSync, readdirSync } = require('node:fs');
const { join } = require('node:path');

const OUT = join(__dirname, 'door-blocks-render');
const find = (dir, name) => {
  for (const each of readdirSync(dir, { withFileTypes: true })) {
    if (each.isDirectory()) { const at = find(join(dir, each.name), name); if (at) return at; }
    else if (each.name === name) return join(dir, each.name);
  }
  return null;
};
const real = require(find(OUT, 'arrange.js'));
const { PROFILE_BLOCKS, DEFAULT_PROFILE_LAYOUT, checkLayout, readingOrder, placeBlock } = require(find(OUT, 'layout.js'));

const PLANT = process.argv.includes('--plant') ? process.argv[process.argv.indexOf('--plant') + 1] : null;
const A = { ...real };
if (PLANT === 'lose') A.seated = (layout) => real.seated(layout).filter((block) => block.kind !== 'letters');
if (PLANT === 'overlap') A.put = (layout, id, to) => layout.map((block) => (block.id === id ? { ...block, ...to, y: to.y + real.firstRow(layout) } : block));
if (PLANT === 'order') A.before = (layout, id, target) => { const at = layout.find((each) => each.id === target); return at === undefined ? layout : real.put(layout, id, { ...layout.find((each) => each.id === id), x: 0, y: at.y - real.firstRow(layout) + 1 }); };
if (PLANT === 'head') A.put = (layout, id, to) => real.put(layout, id, to)?.map((block) => (block.kind === 'name' ? { ...block, x: block.x + 1 } : block)) ?? null;
if (PLANT === 'size') A.resize = (layout, id, by) => real.resize(layout, id, -by);

let failures = 0;
const test = (name, run) => {
  try { run(); console.log(`ok   ${name}`); } catch (error) { failures += 1; console.log(`FAIL ${name}\n     ${String(error.message).replace(/\s+/g, ' ').slice(0, 400)}`); }
};

// Chance that is the same every time.
let seed = 7;
const chance = (below) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor((seed / 2147483648) * below); };
const KINDS = Object.keys(PROFILE_BLOCKS);
function made() {
  let layout = [{ id: 'name', kind: 'name', x: chance(5), y: chance(12), w: 7, h: 4 }];
  for (let i = 0; i < 4 + chance(12); i += 1) {
    const kind = KINDS[chance(KINDS.length)];
    const next = placeBlock(layout, kind);
    if (next === null) continue;
    const fresh = next.at(-1);
    const moved = { ...fresh, x: chance(13 - fresh.w), y: chance(Math.max(1, 58 - fresh.h)) };
    if (moved.kind === 'textbox') moved.text = { title: `T${i}`, words: `words ${i}` };
    layout = checkLayout([...layout, moved]).ok ? [...layout, moved] : next;
  }
  return layout;
}
const ODD = [
  { id: 'name', kind: 'name', x: 2, y: 20, w: 8, h: 3 },
  { id: 'picture', kind: 'picture', x: 0, y: 40, w: 4, h: 14 },
  { id: 'room', kind: 'room', x: 0, y: 0, w: 12, h: 14 },
  { id: 'textbox-2', kind: 'textbox', x: 5, y: 41, w: 7, h: 12, text: { title: 'KEEP', words: 'these words' } },
];
const PAGES = [A.UNARRANGED, DEFAULT_PROFILE_LAYOUT, ODD, ...Array.from({ length: 400 }, made)];
const ids = (layout) => readingOrder(layout).map((block) => block.id);
const bodyIds = (layout) => A.underHead(layout).map((block) => block.id);
const matter = (layout) => JSON.stringify([...layout].sort((a, b) => a.id.localeCompare(b.id)).map(({ x, y, ...rest }) => (void x, void y, rest)));
const holds = (layout, what) => { const said = checkLayout(layout); assert.ok(said.ok, `${what}: ${(said.problems ?? []).join(', ')}`); };
const headOf = (layout) => JSON.stringify(layout.filter((block) => A.HEAD.includes(block.kind)).sort((a, b) => a.id.localeCompare(b.id)));

test('the pages to try are good ones to begin with', () => PAGES.forEach((page, n) => holds(page, `page ${n}`)));
test('a page nobody arranged has every block the older one begins with, and no hole at its top', () => {
  assert.deepEqual(A.UNARRANGED.map((block) => block.kind).sort(), DEFAULT_PROFILE_LAYOUT.map((block) => block.kind).sort());
  const under = A.underHead(A.seated(A.UNARRANGED));
  assert.deepEqual(under.filter((block) => block.y === 0).map((block) => block.kind), ['bio', 'comments']);
});
const SEATED = PAGES.map((page) => A.seated(page));
test('seating a page under its head loses nothing, and keeps the order of the rest', () => {
  PAGES.forEach((page, n) => {
    const next = SEATED[n];
    holds(next, `page ${n}`);
    assert.equal(matter(next), matter(page), `page ${n}`);
    assert.deepEqual(bodyIds(next), readingOrder(page).filter((block) => !A.HEAD.includes(block.kind)).map((block) => block.id), `page ${n}`);
    assert.equal(JSON.stringify(A.seated(next)), JSON.stringify(next), `page ${n} seated twice`);
    assert.ok(A.underHead(next).every((block) => block.y >= 0), `page ${n}: something stands beside the head`);
  });
});
test('a block put somewhere stands there, whole; the others give way and the head stays', () => {
  let room = 0;
  SEATED.forEach((page, n) => {
    for (const block of A.underHead(page)) {
      const to = { x: chance(13 - block.w), y: chance(20), w: block.w, h: block.h };
      const next = A.put(page, block.id, to);
      if (next === null) { room += 1; continue; }
      holds(next, `page ${n}, ${block.id}`);
      assert.equal(matter(next), matter(page));
      assert.equal(headOf(next), headOf(page), `page ${n}: the head moved`);
      const at = A.underHead(next).find((each) => each.id === block.id);
      assert.ok(at.x === to.x && at.y <= to.y, `page ${n}: ${block.id} went to ${at.x},${at.y}, not ${to.x},${to.y}`);
    }
  });
  assert.ok(room < 400, `too often no room: ${room}`);
});
test('up and down go one place, and a block carried goes right before the one it is let go on', () => {
  let asked = 0;
  let refused = 0;
  SEATED.forEach((page, n) => {
    const order = bodyIds(page);
    order.forEach((id, at) => {
      for (const target of [...order.filter((each) => each !== id), null]) {
        const want = order.filter((each) => each !== id);
        want.splice(target === null ? want.length : want.indexOf(target), 0, id);
        asked += 1;
        const next = A.before(page, id, target);
        if (next === null) { refused += 1; continue; }
        holds(next, `page ${n}, ${id} before ${target}`);
        assert.equal(matter(next), matter(page));
        assert.deepEqual(bodyIds(next), want, `page ${n}, ${id} before ${target}`);
        assert.equal(headOf(next), headOf(page));
      }
      const up = A.step(page, id, -1);
      assert.equal(at === 0, at === 0 && up === null);
      if (up !== null) assert.equal(bodyIds(up).indexOf(id), at - 1);
      const down = A.step(page, id, 1);
      if (down !== null) assert.equal(bodyIds(down).indexOf(id), at + 1);
    });
  });
  // (A page filled to its sixtieth row may have no row left to give.)
  assert.ok(refused < asked * 0.25, `${refused} of ${asked} refused`);
  const first = SEATED[0];
  for (const id of bodyIds(first)) for (const target of bodyIds(first)) if (id !== target) assert.notEqual(A.before(first, id, target), null, `the page everybody begins with refuses ${id} before ${target}`);
});
test('larger is larger, smaller is smaller', () => {
  let did = 0;
  SEATED.forEach((page, n) => {
    for (const block of A.underHead(page)) {
      for (const by of [1, -1]) {
        const next = A.resize(page, block.id, by);
        if (next === null) continue;
        did += 1;
        holds(next, `page ${n}, ${block.id}`);
        assert.equal(ids(next).length, ids(page).length);
        const now = next.find((each) => each.id === block.id);
        assert.ok((now.w * now.h - block.w * block.h) * by > 0, `page ${n}: ${block.kind} ${block.w}x${block.h} became ${now.w}x${now.h} by ${by}`);
      }
    }
  });
  assert.ok(did > 500);
});
test('every kind can be added to a page with room, stands at the foot, and can be taken off again', () => {
  let page = A.seated([{ id: 'name', kind: 'name', x: 0, y: 0, w: 7, h: 4 }]);
  for (const kind of A.canAdd(page, KINDS)) {
    const roomy = Math.max(...page.map((block) => block.y + block.h)) < 40;
    const next = A.add(page, kind);
    assert.ok(next !== null, kind);
    holds(next.layout, kind);
    if (roomy) assert.equal(bodyIds(next.layout).at(-1), next.id);
    const off = A.takeOff(next.layout, next.id);
    assert.deepEqual(ids(off), ids(page), kind);
    if (kind !== 'room' && kind !== 'showcase') page = next.layout;
  }
  assert.equal(A.canAdd(page, KINDS).includes('textbox'), true, 'more than one box of words');
  assert.equal(A.canAdd(page, KINDS).includes('bio'), false, 'one line about oneself');
  assert.ok(A.canAdd(page, KINDS).every((kind) => !A.HEAD.includes(kind)));
  assert.ok(A.takeOff(page, 'name').some((block) => block.id === 'name'), 'the name stays');
});
test('the blocks are fetched by the door’s page alone, and only when somebody is on one', () => {
  const root = join(__dirname, '..', 'app');
  const files = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((each) => (each.isDirectory() ? files(join(dir, each.name)) : /\.tsx?$/.test(each.name) ? [join(dir, each.name)] : []));
  const users = files(join(root, 'components')).concat(files(join(root, 'm')), files(join(root, 'profile'))).filter((file) => !/[\\/]door[\\/]blocks[\\/]/.test(file) && /door\/blocks|\.\/blocks\//.test(readFileSync(file, 'utf8')));
  assert.deepEqual(users.map((file) => file.split(/[\\/]/).at(-1)), ['PersonTry.tsx']);
  assert.match(readFileSync(users[0], 'utf8'), /dynamic\(\(\) => import\('\.\/blocks\/PersonBlocks'\), \{ ssr: false \}\)/);
});

console.log(failures === 0 ? 'check-door-blocks: passed' : `check-door-blocks: ${failures} FAILED`);
process.exit(failures === 0 ? 0 : 1);
