#!/usr/bin/env node
/**
 * Import LibGen SQL dumps into a local SQLite database on I:\DEBASER\libgen\.
 *
 * Usage:
 *   node scripts/libgen-import.cjs [--compact path.sql] [--fiction path.sql]
 *
 * Downloads the dumps from archive.org, extracts, and imports. The SQLite
 * database ends up at I:\DEBASER\libgen\libgen.db with two tables:
 *   nonfiction(md5, title, author, year, extension, filesize, language)
 *   fiction(md5, title, author, year, extension, filesize, language)
 * Both have an FTS5 virtual table for fast title+author search.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const readline = require('readline');
const Database = require('better-sqlite3');

const LIBGEN_DIR = path.join('I:', 'DEBASER', 'libgen');
const DB_PATH = path.join(LIBGEN_DIR, 'libgen.db');

// Column indices in LibGen `updated` table (the compact dump has the same full schema):
// ID(0) Title(1) VolumeInfo(2) Series(3) Periodical(4) Author(5) Year(6) Edition(7)
// Publisher(8) City(9) Pages(10) PagesInFile(11) Language(12) Topic(13) Library(14)
// Issue(15) Identifier(16) ISSN(17) ASIN(18) UDC(19) LBC(20) DDC(21) LCC(22) Doi(23)
// Googlebookid(24) OpenLibraryID(25) Commentary(26) DPI(27) Color(28) Cleaned(29)
// Orientation(30) Paginated(31) Scanned(32) Bookmarked(33) Searchable(34)
// Filesize(35) Extension(36) MD5(37) Generic(38) Visible(39) Locator(40) Local(41)
// TimeAdded(42) TimeLastModified(43) Coverurl(44) Tags(45) IdentifierWODash(46)
const NONFICTION_FIELD_MAP = { md5: 37, title: 1, author: 5, year: 6, extension: 36, filesize: 35, language: 12 };

// Column indices in LibGen fiction table:
// ID(0) MD5(1) Title(2) Author(3) Series(4) Edition(5) Language(6) Year(7) Publisher(8)
// Pages(9) Identifier(10) GooglebookID(11) ASIN(12) Coverurl(13) Extension(14) Filesize(15) ...
const FICTION_FIELD_MAP = { md5: 1, title: 2, author: 3, year: 7, extension: 14, filesize: 15, language: 6 };

function createDb() {
  const db = new Database(DB_PATH);
  db.pragma('journal_mode = WAL');
  db.pragma('synchronous = OFF');
  db.pragma('cache_size = -256000'); // 256 MB cache

  db.exec(`
    CREATE TABLE IF NOT EXISTS nonfiction (
      md5 TEXT PRIMARY KEY COLLATE NOCASE,
      title TEXT NOT NULL,
      author TEXT NOT NULL DEFAULT '',
      year TEXT NOT NULL DEFAULT '',
      extension TEXT NOT NULL DEFAULT '',
      filesize INTEGER NOT NULL DEFAULT 0,
      language TEXT NOT NULL DEFAULT ''
    );
    CREATE TABLE IF NOT EXISTS fiction (
      md5 TEXT PRIMARY KEY COLLATE NOCASE,
      title TEXT NOT NULL,
      author TEXT NOT NULL DEFAULT '',
      year TEXT NOT NULL DEFAULT '',
      extension TEXT NOT NULL DEFAULT '',
      filesize INTEGER NOT NULL DEFAULT 0,
      language TEXT NOT NULL DEFAULT ''
    );
  `);
  return db;
}

function createFts(db) {
  db.exec(`
    CREATE VIRTUAL TABLE IF NOT EXISTS nonfiction_fts USING fts5(
      title, author, md5 UNINDEXED,
      content=nonfiction, content_rowid=rowid
    );
    CREATE VIRTUAL TABLE IF NOT EXISTS fiction_fts USING fts5(
      title, author, md5 UNINDEXED,
      content=fiction, content_rowid=rowid
    );

    -- Triggers to keep FTS in sync
    CREATE TRIGGER IF NOT EXISTS nonfiction_ai AFTER INSERT ON nonfiction BEGIN
      INSERT INTO nonfiction_fts(rowid, title, author, md5) VALUES (new.rowid, new.title, new.author, new.md5);
    END;
    CREATE TRIGGER IF NOT EXISTS fiction_ai AFTER INSERT ON fiction BEGIN
      INSERT INTO fiction_fts(rowid, title, author, md5) VALUES (new.rowid, new.title, new.author, new.md5);
    END;
  `);
}

/**
 * Parse a MySQL VALUES tuple from the SQL. This handles:
 *  - Single-quoted strings with \' and \\ escapes
 *  - NULL keyword
 *  - Unquoted numbers
 *  - Nested parentheses in strings
 */
function parseValues(line) {
  const rows = [];
  let i = 0;
  const len = line.length;

  while (i < len) {
    // Find start of a tuple
    while (i < len && line[i] !== '(') i++;
    if (i >= len) break;
    i++; // skip '('

    const fields = [];
    let field = '';
    let inString = false;

    while (i < len) {
      const ch = line[i];

      if (inString) {
        if (ch === '\\' && i + 1 < len) {
          const next = line[i + 1];
          if (next === "'") { field += "'"; i += 2; continue; }
          if (next === '\\') { field += '\\'; i += 2; continue; }
          if (next === 'n') { field += '\n'; i += 2; continue; }
          if (next === 'r') { field += '\r'; i += 2; continue; }
          if (next === 't') { field += '\t'; i += 2; continue; }
          if (next === '0') { field += '\0'; i += 2; continue; }
          // Any other escaped char: keep the char itself
          field += next; i += 2; continue;
        }
        if (ch === "'") {
          // Check for '' (SQL double-quote escape)
          if (i + 1 < len && line[i + 1] === "'") {
            field += "'";
            i += 2;
            continue;
          }
          inString = false;
          i++;
          continue;
        }
        field += ch;
        i++;
        continue;
      }

      // Not in string
      if (ch === "'") {
        inString = true;
        i++;
        continue;
      }
      if (ch === ',') {
        fields.push(field.trim());
        field = '';
        i++;
        continue;
      }
      if (ch === ')') {
        fields.push(field.trim());
        rows.push(fields);
        i++;
        break;
      }
      field += ch;
      i++;
    }
  }
  return rows;
}

function extractRow(fields, fieldMap) {
  const md5 = (fields[fieldMap.md5] || '').toLowerCase();
  if (!/^[0-9a-f]{32}$/.test(md5)) return null;
  const extension = (fields[fieldMap.extension] || '').toLowerCase();
  if (extension !== 'epub' && extension !== 'pdf') return null;
  const filesize = parseInt(fields[fieldMap.filesize] || '0', 10);
  if (!Number.isFinite(filesize) || filesize <= 0 || filesize > 80 * 1024 * 1024) return null;
  const title = (fields[fieldMap.title] || '').slice(0, 500);
  if (title.length < 2) return null;
  return {
    md5,
    title,
    author: (fields[fieldMap.author] || '').slice(0, 500),
    year: (fields[fieldMap.year] || '').slice(0, 10),
    extension,
    filesize,
    language: (fields[fieldMap.language] || '').slice(0, 50),
  };
}

async function importSqlFile(db, sqlPath, table, fieldMap) {
  const insert = db.prepare(`
    INSERT OR IGNORE INTO ${table} (md5, title, author, year, extension, filesize, language)
    VALUES (@md5, @title, @author, @year, @extension, @filesize, @language)
  `);

  const stream = fs.createReadStream(sqlPath, { encoding: 'utf8', highWaterMark: 16 * 1024 * 1024 });
  const rl = readline.createInterface({ input: stream, crlfDelay: Infinity });

  let count = 0;
  let skipped = 0;
  let batch = [];
  const BATCH_SIZE = 5000;

  const flushBatch = db.transaction((rows) => {
    for (const row of rows) insert.run(row);
  });

  let buffer = '';

  for await (const line of rl) {
    // MySQL dumps may split long INSERT across lines, but typically each INSERT is one line.
    // We look for INSERT INTO and VALUES keywords.
    const combined = buffer + line;
    buffer = '';

    if (!combined.includes('INSERT INTO') && !combined.includes('VALUES')) continue;

    // If line doesn't end with ';', it's a continuation
    if (!combined.trimEnd().endsWith(';')) {
      buffer = combined;
      continue;
    }

    const valuesIdx = combined.indexOf('VALUES');
    if (valuesIdx === -1) continue;

    const valuesStr = combined.slice(valuesIdx + 6);
    let tuples;
    try {
      tuples = parseValues(valuesStr);
    } catch {
      skipped++;
      continue;
    }

    for (const fields of tuples) {
      const row = extractRow(fields, fieldMap);
      if (row) {
        batch.push(row);
        if (batch.length >= BATCH_SIZE) {
          flushBatch(batch);
          count += batch.length;
          if (count % 100000 === 0) process.stdout.write(`  ${(count / 1000).toFixed(0)}k rows...\r`);
          batch = [];
        }
      } else {
        skipped++;
      }
    }
  }

  // Flush remaining
  if (buffer.length > 0) {
    const valuesIdx = buffer.indexOf('VALUES');
    if (valuesIdx !== -1) {
      try {
        const tuples = parseValues(buffer.slice(valuesIdx + 6));
        for (const fields of tuples) {
          const row = extractRow(fields, fieldMap);
          if (row) batch.push(row);
        }
      } catch { /* skip partial */ }
    }
  }

  if (batch.length > 0) {
    flushBatch(batch);
    count += batch.length;
  }

  console.log(`  ${table}: ${count.toLocaleString()} rows imported, ${skipped.toLocaleString()} skipped`);
  return count;
}

async function main() {
  const args = process.argv.slice(2);
  let compactPath = null;
  let fictionPath = null;

  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--compact' && args[i + 1]) compactPath = args[++i];
    if (args[i] === '--fiction' && args[i + 1]) fictionPath = args[++i];
  }

  if (!compactPath && !fictionPath) {
    // Default paths
    const dir = LIBGEN_DIR;
    const files = fs.readdirSync(dir);
    compactPath = files.find(f => f.includes('compact') && f.endsWith('.sql'));
    fictionPath = files.find(f => f.includes('fiction') && !f.includes('compact') && f.endsWith('.sql'));
    if (compactPath) compactPath = path.join(dir, compactPath);
    if (fictionPath) fictionPath = path.join(dir, fictionPath);
  }

  if (!compactPath && !fictionPath) {
    console.error('No SQL files found. Run extraction first or pass --compact / --fiction paths.');
    process.exit(1);
  }

  console.log('Creating database at', DB_PATH);
  const db = createDb();

  if (compactPath) {
    console.log('Importing non-fiction from', compactPath);
    const start = Date.now();
    await importSqlFile(db, compactPath, 'nonfiction', NONFICTION_FIELD_MAP);
    console.log(`  Done in ${((Date.now() - start) / 1000).toFixed(1)}s`);
  }

  if (fictionPath) {
    console.log('Importing fiction from', fictionPath);
    const start = Date.now();
    await importSqlFile(db, fictionPath, 'fiction', FICTION_FIELD_MAP);
    console.log(`  Done in ${((Date.now() - start) / 1000).toFixed(1)}s`);
  }

  console.log('Building full-text search index...');
  createFts(db);

  // Rebuild FTS content from the tables
  db.exec(`INSERT INTO nonfiction_fts(nonfiction_fts) VALUES('rebuild');`);
  db.exec(`INSERT INTO fiction_fts(fiction_fts) VALUES('rebuild');`);

  const nfCount = db.prepare('SELECT COUNT(*) as c FROM nonfiction').get();
  const fCount = db.prepare('SELECT COUNT(*) as c FROM fiction').get();
  console.log(`\nDatabase ready:`);
  console.log(`  Non-fiction: ${nfCount.c.toLocaleString()} books`);
  console.log(`  Fiction: ${fCount.c.toLocaleString()} books`);
  console.log(`  Path: ${DB_PATH}`);

  db.close();
}

main().catch(err => { console.error(err); process.exit(1); });
