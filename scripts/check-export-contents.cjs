/*
 * check-export-contents: DOWNLOAD MY THINGS, the gather list (SPEC-download-my-things.md, push 1; app/lib/export/).
 *
 * What it proves, by running the gather, not by reading its words:
 *   - every table the SPEC names is a part, and every part reads only by its owner column or by ids gathered before it
 *     (no read of a whole table), with exactly the columns named (no email, no unsubscribe code, no moderation columns);
 *   - TEST ACCOUNT A's file holds A's rows only: B's post, B's reply under A's post and B's COMMS line in A's conversation
 *     never reach it, and the COMMS read itself asks for A's lines only (`author_id = A`), so B's words never even leave
 *     the database; even a database that sent everything back (a loosened row rule) leaves A's owned parts clean;
 *   - a visitor and a guest (anonymous sign-in) are refused before a single read;
 *   - a part read in pages and by many ids comes back whole; a part that fails is named, in plain words, and the rest carry on;
 *   - the database reader asks as the member (their token, the public key), never with the service key, and never puts the
 *     token in an address.
 * Tracked in scripts/, not Temp/: the check that nobody else's words reach a member's file belongs with the site, and it
 * is the tool that reads repository.ts until the SERVER job imports it (push 2).
 * Red first (red-export.cjs, the lane's scratchpad): the COMMS owner filter removed, an owner filter dropped, `ownRows` emptied.
 *
 * Steps: the runner reads `npx tsc ...` lines inside this comment block.
 *   npx tsc app/lib/export/contents.ts app/lib/export/mock-export.ts --outDir Temp/export-contents-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --strict
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const OUT = process.env.EXPORT_CHECK_OUT || path.join(ROOT, 'Temp', 'export-contents-out');
const code = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');

const { EXPORT_PARTS, LEFT_OUT, BROWSER_ONLY, PAGE_ROWS, IDS_PER_ASK, ExportRefused, gatherMyThings, gatherPlan, ownRows } = require(path.join(OUT, 'contents.js'));
const { createMockExportReader, mockExportTables, MOCK_EXPORT_OTHER } = require(path.join(OUT, 'mock-export.js'));

let passed = 0;
async function step(what, run) {
  await run();
  passed += 1;
  console.log(`  ok   ${what}`);
}

const A = 'aaaaaaaa-0000-4000-8000-00000000000a';
const B = 'bbbbbbbb-0000-4000-8000-00000000000b';

/** A reader that records every query and answers from `tables`, honouring the filters unless `loose` (a broken row rule). */
function recordingReader(tables, { loose = false, failTable = null, serverCap = null } = {}) {
  const asked = [];
  const inner = createMockExportReader(tables);
  const everything = createMockExportReader(tables);
  return {
    asked,
    from(table) {
      return {
        select(columns) {
          const query = { table, columns, eq: [], in: [], is: [], order: [], range: null };
          asked.push(query);
          let real = (loose ? everything : inner).from(table).select(columns);
          const filter = {
            eq(c, v) { query.eq.push([c, v]); if (!loose) real = real.eq(c, v); return filter; },
            in(c, v) { query.in.push([c, [...v]]); if (!loose) real = real.in(c, v); return filter; },
            is(c, v) { query.is.push([c, v]); if (!loose) real = real.is(c, v); return filter; },
            order(c, o) { query.order.push(c); real = real.order(c, o); return filter; },
            // A server row cap: fewer rows per request than asked for, as PostgREST's max-rows does.
            range(f, t) { query.range = [f, t]; real = real.range(f, serverCap === null ? t : Math.min(t, f + serverCap - 1)); return filter; },
            then(done, failed) {
              if (table === failTable) return Promise.resolve({ data: null, error: { message: 'relation "secret_internal" does not exist' } }).then(done, failed);
              return real.then(done, failed);
            },
          };
          return filter;
        },
      };
    },
  };
}

/** A's and B's rows in every table, B's woven through A's: the same ids, the same conversation, replies under each other. */
function twoPeople() {
  const tables = mockExportTables(A);
  const swap = (rows) => rows.map((row) => Object.fromEntries(Object.entries(row).map(([k, v]) => [k, v === MOCK_EXPORT_OTHER ? B : v])));
  for (const name of Object.keys(tables)) tables[name] = swap(tables[name]);
  // One row of B's in every owned table, so a dropped filter anywhere shows up.
  for (const part of EXPORT_PARTS.filter((p) => p.owner)) {
    if ((tables[part.table] ?? []).some((row) => row[part.owner] === B)) continue;
    const row = { [part.owner]: B };
    for (const column of part.columns.split(',')) if (!(column in row)) row[column] = `B-${part.key}-${column}`;
    if (part.liveOnly) row[part.liveOnly] = null;
    (tables[part.table] = tables[part.table] ?? []).push(row);
  }
  return tables;
}

const rowsNaming = (gathered, id) => Object.entries(gathered.parts).flatMap(([key, rows]) => rows.filter((row) => JSON.stringify(row).includes(id) || JSON.stringify(row).includes('B-')).map((row) => [key, row]));

(async () => {
  await step('every table the SPEC names is in the gather list, each part owned or linked to parts before it', () => {
    const spec = code('SPEC-download-my-things.md');
    const named = [...new Set([...spec.matchAll(/`([a-z_]+)`/g)].map((m) => m[1]).filter((t) => /_/.test(t) || ['letters', 'profiles', 'docs'].includes(t)))]
      .filter((t) => !['profile_layout', 'zip_file', 'zip_job', 'zip_route', 'is_hidden'].includes(t));
    const tables = new Set(EXPORT_PARTS.map((p) => p.table));
    for (const table of ['forum_threads', 'forum_comments', 'comms_messages', 'profile_avatar_versions']) assert.ok(tables.has(table), table);
    for (const table of named) assert.ok(tables.has(table), `SPEC names ${table}, not gathered`);
    assert.equal(gatherPlan().length, EXPORT_PARTS.length);
    assert.ok(LEFT_OUT.length >= 5 && BROWSER_ONLY.map((b) => b.key).join() === 'reading-pace,downloads');
  });

  await step('exactly the named columns: no email, no unsubscribe code, no read marks, nothing about moderation', () => {
    const cols = (key) => EXPORT_PARTS.find((p) => p.key === key).columns.split(',');
    assert.ok(!cols('characters').includes('email'));
    assert.ok(!cols('notifications').includes('unsubscribe_code'));
    assert.ok(!cols('settings').includes('read_marks'));
    for (const part of EXPORT_PARTS) for (const column of part.columns.split(',')) assert.ok(!/^(banned_|hidden_|is_hidden|privacy_seen|email|unsubscribe)/.test(column), `${part.key}.${column}`);
    assert.deepEqual(cols('comms-people'), ['id', 'display_name']);
  });

  let asked;
  let gathered;
  await step('as TEST ACCOUNT A: every owned read asks for A\'s rows only, every other read only by ids already gathered', async () => {
    const reader = recordingReader(twoPeople());
    gathered = await gatherMyThings(reader, { id: A, anonymous: false });
    asked = reader.asked;
    for (const query of asked) {
      const part = EXPORT_PARTS.find((p) => p.table === query.table && (p.owner ? query.eq.some(([c, v]) => c === p.owner && v === A) : query.in.length > 0));
      assert.ok(part, `a read of ${query.table} with neither A's owner filter nor gathered ids: ${JSON.stringify(query)}`);
      assert.ok(query.range && query.range[1] - query.range[0] + 1 === PAGE_ROWS, `${query.table} is read in pages`);
      assert.ok(query.order.length > 0, `${query.table} has an order`);
    }
    assert.equal(gathered.failed.length, 0, JSON.stringify(gathered.failed));
  });

  await step('COMMS: the read itself asks for A\'s lines only (author_id = A); the conversation and names only for "to whom"', () => {
    const lines = asked.filter((q) => q.table === 'comms_messages');
    assert.ok(lines.length >= 1);
    for (const read of lines) assert.deepEqual(read.eq, [['author_id', A]]);
    assert.deepEqual(gathered.parts['comms-lines'].map((r) => r.body), ['YOUR LINE.']);
    assert.deepEqual(gathered.parts['comms-conversations'].map((r) => [r.participant_a, r.participant_b]), [[A, B]]);
    assert.deepEqual(gathered.parts['comms-people'].map((r) => r.display_name).sort(), ['SOMEONE ELSE', 'YOU']);
  });

  await step('A\'s file holds none of B\'s words: no post, no reply under A\'s post, no line, no row of any owned table', () => {
    const leaks = rowsNaming(gathered, B).filter(([key]) => !['comms-conversations', 'comms-people'].includes(key));
    assert.deepEqual(leaks, []);
    assert.deepEqual(gathered.parts.posts.map((r) => r.title), ['YOUR THREAD']);
    assert.deepEqual(gathered.parts.replies.map((r) => r.body), ['YOUR REPLY.']);
    assert.deepEqual(gathered.parts['reply-threads'].map((r) => r.title), ['THEIR THREAD']);
    assert.ok(!JSON.stringify(gathered).includes('THEIR WORDS') && !JSON.stringify(gathered).includes('THEIR LINE') && !JSON.stringify(gathered).includes('THEIR REPLY'));
    assert.deepEqual(gathered.parts.characters.map((r) => r.name), ['YOUR CHARACTER'], 'a deleted character stays out');
    assert.ok(gathered.parts.posts.every((r) => !('author_id' in r)), 'the owner column is a filter, not kept');
  });

  await step('even a database that sends everything back (a loosened row rule): A\'s owned parts keep only A\'s rows', async () => {
    const loose = await gatherMyThings(recordingReader(twoPeople(), { loose: true }), { id: A, anonymous: false });
    for (const part of EXPORT_PARTS.filter((p) => p.owner)) {
      for (const row of loose.parts[part.key]) assert.ok(!JSON.stringify(row).includes('B-') && !JSON.stringify(row).includes(B), `${part.key}: ${JSON.stringify(row)}`);
    }
    assert.deepEqual(loose.parts['comms-lines'].map((r) => r.body), ['YOUR LINE.']);
    assert.deepEqual(ownRows(EXPORT_PARTS.find((p) => p.key === 'comms-lines'), [{ author_id: B, body: 'x' }, { body: 'no owner' }, { author_id: A, body: 'y' }], A).map((r) => r.body), ['y']);
  });

  await step('a visitor and a guest are refused before a single read', async () => {
    for (const member of [null, { id: A, anonymous: true }]) {
      const reader = recordingReader(twoPeople());
      await assert.rejects(gatherMyThings(reader, member), (error) => error instanceof ExportRefused && /LOG IN|GUESTS/.test(error.message));
      assert.equal(reader.asked.length, 0);
    }
  });

  await step('paged and chunked reads come back whole: 2500 plays, a reply in each of 250 threads, even past a 300-row server cap', async () => {
    const tables = twoPeople();
    tables.user_plays = Array.from({ length: 2500 }, (_, i) => ({ id: i + 1, person: A, title: `PLAY ${i}` }));
    tables.forum_threads.push(...Array.from({ length: 250 }, (_, i) => ({ id: `t-${String(i).padStart(3, '0')}`, author_id: B, title: `T ${i}` })));
    tables.forum_comments.push(...Array.from({ length: 250 }, (_, i) => ({ id: `c-${i}`, thread_id: `t-${String(i).padStart(3, '0')}`, author_id: A, body: 'r', created_at: '2026-12-05' })));
    const reader = recordingReader(tables);
    const many = await gatherMyThings(reader, { id: A, anonymous: false });
    assert.equal(many.parts.plays.length, 2500);
    assert.equal(new Set(many.parts.plays.map((r) => r.id)).size, 2500);
    assert.equal(many.parts['reply-threads'].length, 251);
    assert.ok(reader.asked.filter((q) => q.table === 'forum_threads' && q.in.length).every((q) => q.in[0][1].length <= IDS_PER_ASK));
    const capped = await gatherMyThings(recordingReader(tables, { serverCap: 300 }), { id: A, anonymous: false });
    assert.equal(capped.parts.plays.length, 2500, 'a server that sends 300 at a time still gives every play');
    assert.equal(new Set(capped.parts.plays.map((r) => r.id)).size, 2500);
    assert.deepEqual(capped.capped, []);
  });

  await step('a part that cannot be read is named in plain words, without the database\'s message; the rest carry on', async () => {
    const some = await gatherMyThings(recordingReader(twoPeople(), { failTable: 'browse_history' }), { id: A, anonymous: false });
    assert.deepEqual(some.failed.map((f) => f.part), ['browsed']);
    assert.ok(!/relation|secret_internal/.test(some.failed[0].message) && /COULD NOT BE READ/.test(some.failed[0].message));
    assert.deepEqual(some.parts.posts.map((r) => r.title), ['YOUR THREAD']);
    // A part that others read from fails: those are named too, never shown as "nobody was in them".
    const lines = await gatherMyThings(recordingReader(twoPeople(), { failTable: 'comms_messages' }), { id: A, anonymous: false });
    assert.deepEqual(lines.failed.map((f) => f.part), ['comms-lines', 'comms-conversations', 'comms-members', 'comms-people']);
  });

  await step('the database reader asks as the member: their token in the header, the public key, never the service key', () => {
    const reader = code('app/lib/export/supabase-export.ts');
    const repo = code('app/lib/export/repository.ts');
    assert.match(reader, /NEXT_PUBLIC_SUPABASE_ANON_KEY/);
    assert.match(reader, /headers: \{ Authorization: `Bearer \$\{token\}` \}/);
    assert.match(reader, /persistSession: false/);
    for (const file of [reader, repo, code('app/lib/export/contents.ts'), code('app/lib/export/mock-export.ts')]) {
      assert.doesNotMatch(file, /SERVICE_ROLE|service_role|SERVICE_KEY/i);
      assert.doesNotMatch(file, /console\.|access_token=|[?&]token=/);
    }
    assert.match(repo, /token === null\) return Promise\.reject\(new ExportRefused/);
  });

  console.log(`check-export-contents: ${passed} passed`);
})().catch((error) => {
  console.log(`  FAIL ${String(error.message).split('\n')[0]}`);
  process.exit(1);
});
