/*
 * R1130-68 push 1 (SPEC-character-everywhere.md): the portraits' reading, nothing on screen yet (run from the root):
 *   npx tsc app/lib/character/portrait.ts app/lib/character/portrait-cache.ts app/lib/character/supabase-profile-character-repository.ts app/lib/character/mock-profile-character-repository.ts --outDir Temp/character-portrait-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop
 *   node Temp/check-character-portrait.cjs
 *
 * What this holds:
 *   1. the still frame is the first tick of the character's IDLE, at the cell `cellAt` gives; a stale sheet (baked
 *      before the newer motions) still gives one; a missing or broken sheet gives none;
 *   2. the fit inside the reserved square: a whole-number scale, the figure (head row to floor) inside the square, its
 *      feet on the square's floor, centred across; never below 1;
 *   3. the Supabase half's getShownMany is ONE read (`in('person', ids)`) with exactly getShown's columns, an answer for
 *      every id asked (null for nobody shown and for a broken sheet), and a refusal is an error;
 *   4. the mock half's getShownMany gives what its getShown gives, id by id;
 *   5. the cache: people asked for in the same moment go in one getShownMany (20 ids = one read), each reader gets their
 *      own answer, an id asked twice is asked once, past PORTRAIT_BATCH_MAX it splits, a held answer is not asked again
 *      until PORTRAIT_HOLD_MS has passed or the owner's change drops it, and a refused read is held for nobody.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const OUT = path.join(__dirname, 'character-portrait-out');
const find = (tail) => {
  for (const base of [OUT, path.join(OUT, 'character'), path.join(OUT, 'lib', 'character'), path.join(OUT, 'app', 'lib', 'character')]) {
    const file = path.join(base, tail);
    if (fs.existsSync(file)) return file;
  }
  throw new Error(`not compiled: ${tail} (run the header's npx tsc line)`);
};

// The mock half reads this browser's storage.
const storage = new Map();
global.window = {
  localStorage: {
    getItem: (key) => (storage.has(key) ? storage.get(key) : null),
    setItem: (key, value) => storage.set(key, String(value)),
    removeItem: (key) => storage.delete(key),
  },
};

const { CORE_MOTION_IDS, MOTION_IDS } = require(find('motion.js'));
const { stillFrame, portraitFit } = require(find('portrait.js'));
const { readPortrait, heldPortrait, knownPortrait, dropPortrait, forgetPortraits, PORTRAIT_BATCH_MAX, PORTRAIT_HOLD_MS } = require(find('portrait-cache.js'));
const { createSupabaseProfileCharacterRepository } = require(find('supabase-profile-character-repository.js'));
const { createMockProfileCharacterRepository } = require(find('mock-profile-character-repository.js'));

let failures = 0;
async function part(name, run) {
  try {
    await run();
    console.log(`ok   ${name}`);
  } catch (error) {
    failures += 1;
    console.log(`FAIL ${name}\n     ${error && error.message ? error.message.split('\n').join('\n     ') : error}`);
  }
}

/** A sheet as bake.ts writes it: 8x12 cells, 4 to a row; idle plays cells 5 then 6. `ids` picks which motions it has. */
function sheetWith(ids = MOTION_IDS, idleTicks = [5, 6]) {
  const motions = {};
  for (const id of ids) motions[id] = { facing: 'side', loop: true, ticks: id === 'idle' ? idleTicks : [0] };
  return { v: 1, cell: { w: 8, h: 12 }, columns: 4, cells: 8, fps: 8, floor: 11, head: 1, motions };
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 30));

(async () => {
  await part('1a. the still frame is IDLE\'s first tick, at its cell', () => {
    const frame = stillFrame(sheetWith());
    assert.ok(frame, 'a fresh sheet gives a frame');
    assert.equal(frame.motion, 'idle');
    assert.equal(frame.index, 5);
    assert.deepEqual({ x: frame.x, y: frame.y, w: frame.w, h: frame.h }, { x: 8, y: 12, w: 8, h: 12 });
    assert.equal(frame.stale, false);
    assert.equal(stillFrame(sheetWith(MOTION_IDS, [2])).x, 16, 'cell 2 is the third across');
  });

  await part('1b. a stale sheet (only the first set of motions) still gives the idle frame, marked stale', () => {
    const frame = stillFrame(sheetWith(CORE_MOTION_IDS));
    assert.ok(frame, 'a stale sheet gives a frame');
    assert.equal(frame.index, 5);
    assert.equal(frame.stale, true);
  });

  await part('1c. a missing or broken sheet gives no frame', () => {
    assert.equal(stillFrame(null), null);
    assert.equal(stillFrame(undefined), null);
    assert.equal(stillFrame({ v: 2 }), null);
    const noIdle = sheetWith(CORE_MOTION_IDS.filter((id) => id !== 'idle'));
    assert.equal(stillFrame(noIdle), null, 'no idle in the first set is no sheet');
    assert.equal(stillFrame(sheetWith(MOTION_IDS, [99])), null, 'a tick past the last cell is no sheet');
  });

  await part('2. the fit in the reserved square: whole scale, figure inside, feet on the floor, centred', () => {
    const sheet = sheetWith();
    const fit = portraitFit(sheet, 32);
    // head row 1 to floor row 11 is 11 rows: 32 / 11 -> 2.
    assert.equal(fit.scale, 2);
    assert.ok(Number.isInteger(fit.scale) && Number.isInteger(fit.left) && Number.isInteger(fit.top), 'whole pixels');
    assert.equal(fit.top + (sheet.floor + 1) * fit.scale, 32, 'the feet stand on the square\'s floor');
    assert.ok(fit.top + sheet.head * fit.scale >= 0, 'the head is inside the square');
    assert.equal(fit.left, Math.round((32 - sheet.cell.w * fit.scale) / 2), 'centred across');
    assert.equal(portraitFit(sheet, 5).scale, 1, 'never below one pixel a block');
  });

  // --- 3. Supabase: a fake client that records every read. ---------------------------------------------------------------
  const reads = [];
  let refuse = false;
  const rows = {
    a: { person: 'a', character_id: 'ca', mood: 'party', strip: 'a/1.png', sheet: sheetWith(), baked_at: '2026-12-01T00:00:00Z' },
    b: { person: 'b', character_id: 'cb', mood: 'calm', strip: 'b/1.png', sheet: sheetWith(CORE_MOTION_IDS), baked_at: '2026-12-01T00:00:00Z' },
    broken: { person: 'broken', character_id: 'cx', mood: 'calm', strip: 'x/1.png', sheet: { v: 9 }, baked_at: '2026-12-01T00:00:00Z' },
  };
  const client = {
    storage: { from: () => ({ getPublicUrl: (p) => ({ data: { publicUrl: `https://pics.test/${p}` } }) }) },
    from(table) {
      return {
        select(columns) {
          const answer = (found) => (refuse ? { data: null, error: { message: 'permission denied' } } : { data: found, error: null });
          return {
            eq(column, value) {
              reads.push({ table, columns, kind: 'eq', value });
              return { maybeSingle: async () => { const r = answer(Object.values(rows).filter((row) => row[column] === value)); return { data: r.data ? r.data[0] ?? null : null, error: r.error }; } };
            },
            in(column, values) {
              reads.push({ table, columns, kind: 'in', column, values: [...values] });
              const result = answer(Object.values(rows).filter((row) => values.includes(row[column])));
              return { limit(count) { reads[reads.length - 1].limit = count; return Promise.resolve(result); } };
            },
          };
        },
      };
    },
  };
  const supabase = createSupabaseProfileCharacterRepository(client);

  await part('3a. Supabase getShownMany is one read with getShown\'s columns, an answer for every id', async () => {
    reads.length = 0;
    const ids = ['a', 'b', 'broken', ...Array.from({ length: 17 }, (_, i) => `nobody${i}`)];
    assert.equal(typeof supabase.getShownMany, 'function', 'the Supabase half has getShownMany');
    const found = await supabase.getShownMany(ids);
    assert.equal(reads.length, 1, `20 ids are one read (made ${reads.length})`);
    assert.equal(reads[0].kind, 'in');
    assert.equal(reads[0].column, 'person');
    assert.equal(reads[0].limit, 20, 'the list has a limit: the ids asked');
    await supabase.getShown('a');
    assert.equal(reads[1].columns, reads[0].columns, 'the same columns as getShown');
    assert.equal(found.size, 20, 'every id asked has an answer');
    assert.equal(found.get('a').stripUrl, 'https://pics.test/a/1.png');
    assert.deepEqual(found.get('a'), await supabase.getShown('a'), 'the same answer getShown gives');
    assert.equal(found.get('b').stale, true);
    assert.equal(found.get('broken'), null, 'a broken sheet is nobody shown');
    assert.equal(found.get('nobody3'), null);
  });

  await part('3b. Supabase getShownMany: a refusal is an error, nothing asked is no read', async () => {
    refuse = true;
    await assert.rejects(() => supabase.getShownMany(['a']));
    refuse = false;
    reads.length = 0;
    assert.equal((await supabase.getShownMany([])).size, 0);
    assert.equal(reads.length, 0, 'no ids, no read');
  });

  await part('4. the mock half\'s getShownMany gives what its getShown gives', async () => {
    const mock = createMockProfileCharacterRepository();
    storage.set('debaser.profile-character.v1', JSON.stringify({
      a: { characterId: 'ca', mood: 'busy', stripUrl: 'data:image/png;base64,AAAA', sheet: sheetWith(), bakedAt: '2026-12-01T00:00:00Z' },
      b: { characterId: 'cb', mood: 'calm', stripUrl: 'https://not.a.data/address.png', sheet: sheetWith(), bakedAt: '2026-12-01T00:00:00Z' },
    }));
    assert.equal(typeof mock.getShownMany, 'function', 'the mock half has getShownMany');
    const found = await mock.getShownMany(['a', 'b', 'c']);
    assert.equal(found.size, 3);
    for (const id of ['a', 'b', 'c']) assert.deepEqual(found.get(id), await mock.getShown(id), `id ${id}`);
    assert.equal(found.get('a').mood, 'busy');
    assert.equal(found.get('b'), null, 'never an address somebody typed in');
  });

  // --- 5. The cache, over a counting stand-in store. ----------------------------------------------------------------------
  function counting() {
    const calls = [];
    let fail = false;
    return {
      calls,
      failWith(value) { fail = value; },
      async getShownMany(ids) {
        calls.push([...ids]);
        if (fail) throw new Error('refused');
        return new Map(ids.map((id) => [id, id.startsWith('none') ? null : { person: id, characterId: `c-${id}` }]));
      },
    };
  }

  await part('5a. twenty people asked for together are one read, each gets their own, a repeat id is asked once', async () => {
    forgetPortraits();
    const store = counting();
    const ids = Array.from({ length: 20 }, (_, i) => (i % 5 === 0 ? `none${i}` : `p${i}`));
    const answers = await Promise.all([...ids, 'p1', 'p1'].map((id) => readPortrait(store, id)));
    assert.equal(store.calls.length, 1, `one read (made ${store.calls.length})`);
    assert.equal(store.calls[0].length, 20, 'each id once');
    assert.equal(answers[1].person, 'p1');
    assert.equal(answers[0], null, 'nobody shown is an answer');
    assert.equal(answers[20].person, 'p1');
  });

  await part('5b. a held answer is handed out without a read, and read again after the hold or the owner\'s change', async () => {
    forgetPortraits();
    const store = counting();
    let now = 1_000_000;
    await readPortrait(store, 'p1', () => now);
    await readPortrait(store, 'none1', () => now);
    assert.equal(store.calls.length, 2);
    assert.equal(heldPortrait('p1', () => now).person, 'p1', 'held, for a first render');
    assert.equal(heldPortrait('none1', () => now), null, 'held "nobody shown"');
    assert.equal(heldPortrait('never', () => now), undefined, 'never asked is not held');
    await readPortrait(store, 'p1', () => now + PORTRAIT_HOLD_MS - 1);
    assert.equal(store.calls.length, 2, 'inside the hold: no read');
    assert.equal(heldPortrait('p1', () => now + PORTRAIT_HOLD_MS + 1), undefined, 'past the hold: not held');
    assert.equal(knownPortrait('p1').person, 'p1', 'but still known, to draw while it is read again');
    await readPortrait(store, 'p1', () => now + PORTRAIT_HOLD_MS + 1);
    assert.equal(store.calls.length, 3, 'past the hold: read again');
    now += PORTRAIT_HOLD_MS + 1;
    dropPortrait('p1');
    assert.equal(heldPortrait('p1', () => now), undefined, 'dropped');
    assert.equal(knownPortrait('p1'), undefined, 'dropped is not known either');
    await readPortrait(store, 'p1', () => now);
    assert.equal(store.calls.length, 4, 'the owner\'s change: read again');
  });

  await part('5c. past PORTRAIT_BATCH_MAX the read splits', async () => {
    forgetPortraits();
    const store = counting();
    const ids = Array.from({ length: PORTRAIT_BATCH_MAX + 3 }, (_, i) => `q${i}`);
    await Promise.all(ids.map((id) => readPortrait(store, id)));
    assert.equal(store.calls.length, 2);
    assert.equal(store.calls[0].length, PORTRAIT_BATCH_MAX);
    assert.equal(store.calls[1].length, 3);
  });

  await part('5d. a refused read fails each reader and is held for nobody', async () => {
    forgetPortraits();
    const store = counting();
    store.failWith(true);
    const results = await Promise.allSettled(['r1', 'r2'].map((id) => readPortrait(store, id)));
    assert.deepEqual(results.map((r) => r.status), ['rejected', 'rejected']);
    assert.equal(heldPortrait('r1'), undefined, 'not held');
    store.failWith(false);
    assert.equal((await readPortrait(store, 'r1')).person, 'r1', 'asked again, answered');
    assert.equal(store.calls.length, 2);
    await flush();
  });

  console.log(failures === 0 ? '\nALL PASS' : `\n${failures} FAILED`);
  process.exit(failures === 0 ? 0 : 1);
})();
