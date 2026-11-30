/*
 * FREE MODELS step 6 (SPEC-free-models.md): the changelog after a deploy, the nightly bug hunt and the lore reader
 * (Luke, 2026-11-30: "Plain-English changelog, Failed-check explainer, Nightly bug hunt, Lore consistency reader").
 *   node Temp/check-free-models-nightly.cjs
 * A pretend model, a pretend git and a pretend database in a temporary folder: nothing is asked of any model, no database.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const ROOT = path.join(__dirname, '..');
let passed = 0;
let failed = 0;
async function check(what, run) {
  try {
    await run();
    passed += 1;
  } catch (error) {
    failed += 1;
    console.log(`FAIL ${what}: ${String(error.message).split('\n')[0]}`);
  }
}

const A = 'a'.repeat(40);
const B = 'b'.repeat(40);

(async () => {
  const nightly = await import(pathToFileURL(path.join(ROOT, 'scripts/free-models/nightly.mjs')).href);
  const dirs = [];
  const home = () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fm-night-'));
    dirs.push(dir);
    return dir;
  };
  const model = (dir, answers) => {
    const asked = [];
    return {
      asked,
      state: { dir },
      async ask(kind, request) {
        asked.push({ kind, ...request });
        const next = typeof answers === 'function' ? answers(asked.length) : answers;
        if (next === null) return { ok: false, why: 'no free model available' };
        if (next === 'refuse') throw Object.assign(new Error('refused'), { name: 'Refused' });
        return { ok: true, text: next };
      },
    };
  };
  const lines = (dir, list, date) => JSON.parse(fs.readFileSync(path.join(dir, list, `${date}.json`), 'utf8')).lines;
  const now = new Date('2026-01-05T12:00:00Z');

  await check("a model's list is read as plain lines", () => {
    assert.deepEqual(nightly.linesOf('Here are the changes:\n- The bar remembers your place.\n2. **The forum** key says `what` it does.\n\nNONE\n## Notes\nok'), ['The bar remembers your place.', 'The forum key says what it does.']);
    assert.deepEqual(nightly.linesOf('NONE.'), []);
    assert.deepEqual(nightly.linesOf('**Visuals & Experience**\n* **Sky & Galaxy**: Added a band of stars.\n* **Functionality & Performance**\nFaster drawing now.'), ['Sky & Galaxy: Added a band of stars.', 'Faster drawing now.'], 'headings dropped, bold names kept');
  });

  await check('the changelog: once per deploy, local only, newest first', async () => {
    const dir = home();
    const board = model(dir, '- The bar remembers your place.');
    const seen = [];
    const log = (root, ...args) => (seen.push(args), '--- a commit\nwords\nCo-Authored-By: someone\n');
    assert.equal(await nightly.changelog({ board, now, live: async () => A, log }), true);
    assert.ok(seen[0].includes('--since=24 hours ago'), 'the first time reads the last day');
    assert.equal(board.asked[0].privacy, 'local-only');
    assert.ok(!board.asked[0].text.includes('Co-Authored-By'));
    assert.equal(await nightly.changelog({ board, now, live: async () => A, log }), false);
    assert.equal(board.asked.length, 1, 'the same deploy is not written twice');
    const second = model(dir, '- A key says what it does.');
    await nightly.changelog({ board: second, now, live: async () => B, log });
    assert.ok(seen.at(-1).includes(`${A}..${B}`), 'then what went live since');
    assert.deepEqual(lines(dir, 'changelog', '2026-01-05'), ['A key says what it does.', 'The bar remembers your place.']);
  });

  await check('the changelog waits when the site or the card cannot be asked', async () => {
    const dir = home();
    const log = () => '--- a commit\n';
    assert.equal(await nightly.changelog({ board: model(dir, 'x'), now, live: async () => null, log }), false);
    assert.equal(await nightly.changelog({ board: model(dir, null), now, live: async () => A, log }), false);
    const later = model(dir, '- The bar remembers your place.');
    assert.equal(await nightly.changelog({ board: later, now, live: async () => A, log }), true, 'asked again next time');
  });

  await check('words the guard refuses are passed over, not retried for ever', async () => {
    const dir = home();
    const log = () => '--- a commit\n';
    assert.equal(await nightly.changelog({ board: model(dir, 'refuse'), now, live: async () => A, log }), false);
    const after = model(dir, 'x');
    await nightly.changelog({ board: after, now, live: async () => A, log });
    assert.equal(after.asked.length, 0);
  });

  await check('the live commit is only believed when it is one', async () => {
    const answer = (body) => async () => ({ json: async () => body });
    assert.equal(await nightly.liveCommit(answer({ commit: A })), A);
    assert.equal(await nightly.liveCommit(answer({ commit: '' })), null);
    assert.equal(await nightly.liveCommit(async () => { throw new Error('offline'); }), null);
  });

  const gitFor = (files) => (root, ...args) => {
    if (args[0] === 'rev-list') return `${A}\n`;
    if (args[0] === 'rev-parse') return `${B}\n`;
    if (args.includes('--name-only')) return `${files.join('\n')}\n`;
    return 'diff --git a b\n+ something\n';
  };

  await check('the bug hunt: code only, once a day, each line says where', async () => {
    const dir = home();
    const board = model(dir, (n) => (n === 1 ? '- An empty list divides by zero here.' : n === 2 ? 'REAL: nothing stops an empty list.' : 'NONE'));
    assert.equal(await nightly.bugHunt({ board, now, log: gitFor(['app/a.ts', 'app/b.tsx', 'app/c.png', 'docs/d.md']) }), true);
    assert.equal(board.asked.length, 3, 'two code files, and a second look at the one claim');
    assert.ok(board.asked.every((a) => a.privacy === 'local-only'));
    assert.deepEqual(lines(dir, 'bughunt', '2026-01-05'), ['app/a.ts: An empty list divides by zero here.']);
    assert.equal(await nightly.bugHunt({ board, now, log: gitFor(['app/a.ts']) }), false);
    assert.equal(board.asked.length, 3, 'not twice in a day');
  });

  await check('the bug hunt drops guesses, and claims a second look does not bear out', async () => {
    const dir = home();
    const board = model(dir, (n) =>
      n === 1 ? '- This may throw when the list is empty.\n- The count could drift apart here.\n- A null room throws a TypeError here.' : 'FALSE: line 62 checks for null.',
    );
    await nightly.bugHunt({ board, now, log: gitFor(['app/a.ts']) });
    assert.equal(board.asked.length, 2, 'guesses are not worth a second look');
    assert.ok(board.asked[1].question.includes('A null room throws'));
    assert.ok(!fs.existsSync(path.join(dir, 'bughunt', '2026-01-05.json')), 'nothing is listed');
  });

  await check('the bug hunt comes back when the card was taken', async () => {
    const dir = home();
    assert.equal(await nightly.bugHunt({ board: model(dir, null), now, log: gitFor(['app/a.ts']) }), false);
    const again = model(dir, 'NONE');
    await nightly.bugHunt({ board: again, now, log: gitFor(['app/a.ts']) });
    assert.equal(again.asked.length, 1);
  });

  const questions = (answers) => {
    const dir = home();
    const asked = [];
    return { dir, asked, board: { state: { dir }, async ask(kind, request) { asked.push(request); const text = answers(request); return text === null ? { ok: false, why: 'no free model available' } : { ok: true, text }; } } };
  };
  const names = Array.from({ length: 11 }, (_, n) => `app/f${String(n).padStart(2, '0')}.ts`);

  await check('the bug hunt reads every changed file, a few at a time, then rests until tomorrow', async () => {
    const { board, asked, dir } = questions(() => 'NONE');
    let rounds = 0;
    while ((await nightly.bugHunt({ board, now, log: gitFor(names) })) && rounds < 9) rounds += 1;
    assert.equal(asked.length, 11);
    assert.equal(rounds, 3, 'four, four, three');
    // The next night starts from where this one ended, so nothing in between is missed.
    const seen = [];
    await nightly.bugHunt({ board, now: new Date('2026-01-06T12:00:00Z'), log: (root, ...args) => (seen.push(args), gitFor(['app/a.ts'])(root, ...args)) });
    assert.ok(seen.some((args) => args[0] === 'diff' && args.includes(B)), 'from the last hunt');
    assert.ok(!seen.some((args) => args[0] === 'rev-list'));
    assert.ok(fs.existsSync(path.join(dir, 'bughunt', 'done.json')));
  });

  await check('a file the model keeps failing on is passed over, and what was found is kept', async () => {
    const { board, dir } = questions((request) => {
      if (request.question.includes('app/b.ts')) return null;
      if (request.question.startsWith('A reviewer')) return 'REAL';
      return request.question.includes('app/a.ts') ? '- The count is one short here.' : 'NONE';
    });
    const go = () => nightly.bugHunt({ board, now, log: gitFor(['app/a.ts', 'app/b.ts', 'app/c.ts']) });
    assert.equal(await go(), false, 'the card is let go after a failure');
    assert.deepEqual(lines(dir, 'bughunt', '2026-01-05'), ['app/a.ts: The count is one short here.'], 'listed already');
    await go();
    await go();
    assert.deepEqual(lines(dir, 'bughunt', '2026-01-05').sort(), ['1 changed file could not be read by the local model.', 'app/a.ts: The count is one short here.']);
    assert.equal(await go(), false, 'the day is finished');
  });

  await check('a part of the lore that keeps failing does not hold back the rest', async () => {
    const pages = [{ title: 'A', body_text: 'a'.repeat(27_000) }, { title: 'B', body_text: 'b'.repeat(27_000) }, { title: 'C', body_text: 'c'.repeat(27_000) }];
    const { board, dir, asked } = questions(() => null);
    board.ask = async (kind, request) => {
      asked.push(request);
      if (request.text.startsWith('=== B ===')) return { ok: false };
      return { ok: true, text: `- ${request.text.slice(4, 5)} contradicts itself here.` };
    };
    const go = () => nightly.lore({ board, now, read: () => pages });
    assert.equal(await go(), false);
    assert.deepEqual(lines(dir, 'lore', '2026-01-05'), ['A contradicts itself here.'], 'kept already');
    await go();
    assert.equal(await go(), true);
    assert.deepEqual(lines(dir, 'lore', '2026-01-05').sort(), ['A contradicts itself here.', 'C contradicts itself here.']);
    assert.equal(asked.length, 5, 'A once, B three times, C once');
  });

  await check('the lore reader: the model on the PC only, again only when the lore changed', async () => {
    const dir = home();
    let pages = [{ title: 'One', body_text: 'born 1990' }, { title: 'Two', body_text: 'born 1991' }];
    const board = model(dir, '- One and Two give different birth years.');
    assert.equal(await nightly.lore({ board, now, read: () => pages }), true);
    assert.equal(board.asked[0].privacy, 'local-only');
    assert.ok(board.asked[0].text.includes('=== One ===') && board.asked[0].text.includes('born 1991'));
    assert.equal(await nightly.lore({ board, now: new Date('2026-01-06T12:00:00Z'), read: () => pages }), false);
    assert.equal(board.asked.length, 1, 'unchanged lore is not read again');
    pages = [...pages, { title: 'Three', body_text: 'new' }];
    assert.equal(await nightly.lore({ board, now: new Date('2026-01-07T12:00:00Z'), read: () => pages }), true);
  });

  await check('no lore, or a database that cannot be read, asks no model', async () => {
    const dir = home();
    const board = model(dir, 'x');
    assert.equal(await nightly.lore({ board, now, read: () => null }), false);
    assert.equal(await nightly.lore({ board, now, read: () => [] }), false);
    assert.equal(board.asked.length, 0);
  });

  await check('a long lore is split into questions that fit', () => {
    const page = (n) => ({ title: `P${n}`, body_text: 'w'.repeat(400) });
    const chunks = nightly.loreChunks([1, 2, 3, 4, 5].map(page), 1000);
    assert.equal(chunks.length, 3);
    assert.ok(chunks.every((chunk) => chunk.length <= 1000));
    assert.equal(nightly.loreChunks([{ title: 'big', body_text: 'w'.repeat(5000) }], 1000)[0].length, 1000);
  });

  await check('the lore is only ever read: one select on one line', () => {
    assert.ok(/^with recursive .* select title, body_text from public\.docs where .*;$/.test(nightly.LORE_SQL));
    assert.ok(!/\b(insert|update|delete|drop|alter|truncate)\b/i.test(nightly.LORE_SQL));
    const rows = nightly.readLore(ROOT, (file, args) => {
      assert.ok(args[0].endsWith('db.cjs') && args[1] === '--json' && !args.includes('--write'));
      return { status: 0, stdout: 'read :: the live database\n     select ...\n\n{"rows":[{"title":"A","body_text":"x"},{"title":"B","body_text":"  "}],"warning":"w"}\n' };
    });
    assert.deepEqual(rows.map((r) => r.title), ['A']);
    assert.equal(nightly.readLore(ROOT, () => ({ status: 1, stdout: '' })), null);
  });

  for (const dir of dirs) fs.rmSync(dir, { recursive: true, force: true });
  console.log(`free models (nightly): ${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
})();
