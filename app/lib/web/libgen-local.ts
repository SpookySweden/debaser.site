/**
 * Local LibGen database search. The database lives on I:\DEBASER\libgen\libgen.db (SERVER only),
 * built by `node scripts/libgen-import.cjs` from LibGen's SQL dumps. It replaces the broken
 * network-based LibGen JSON API and Anna's Archive searches.
 *
 * The database has two tables (nonfiction, fiction) with FTS5 indexes for fast title+author search.
 * Each row carries: md5, title, author, year, extension, filesize, language.
 */
import path from 'path';
import type { ShadowCopy, ShadowExtension } from './shadow-books';

let _db: ReturnType<typeof import('better-sqlite3')> | null = null;
let _dbFailed = false;

const DB_PATH = path.join('I:', 'DEBASER', 'libgen', 'libgen.db');

function getDb(): ReturnType<typeof import('better-sqlite3')> | null {
  if (_dbFailed) return null;
  if (_db) return _db;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const Database = require('better-sqlite3') as typeof import('better-sqlite3');
    _db = new Database(DB_PATH, { readonly: true, fileMustExist: true });
    _db.pragma('journal_mode = WAL');
    return _db;
  } catch {
    _dbFailed = true;
    return null;
  }
}

type LocalRow = {
  md5: string;
  title: string;
  author: string;
  year: string;
  extension: string;
  filesize: number;
  language: string;
};

/** How well `candidate` carries `target`'s words: 0 to 1. */
function wordOverlap(target: string, candidate: string): number {
  const t = target.toLowerCase();
  const c = candidate.toLowerCase();
  if (t.length === 0 || c.length === 0) return 0;
  if (c.includes(t) || t.includes(c)) return 1;
  const words = Array.from(new Set(t.split(/[^a-z0-9]+/).filter((w) => w.length > 2)));
  if (words.length === 0) return 0;
  return words.filter((w) => c.includes(w)).length / words.length;
}

function scoreRow(row: LocalRow, wantTitle: string, wantAuthor: string): number {
  const titleScore = wordOverlap(wantTitle, row.title);
  if (titleScore < 0.5) return -1;
  const authorScore = wantAuthor ? wordOverlap(wantAuthor, row.author) : 0.5;
  const langBonus = /english|^en$/i.test(row.language) ? 1 : 0;
  const extBonus = row.extension === 'epub' ? 2 : 0;
  const yearNudge = /^\d{4}$/.test(row.year) ? Number(row.year) / 100_000 : 0;
  return titleScore * 2 + authorScore + langBonus + extBonus + yearNudge;
}

/**
 * Search the local LibGen database for a book by title and author. Returns the best match as a
 * ShadowCopy, or null when the database isn't available or no match passes the title check.
 *
 * This replaces the network-based findShadowCopy for the search step. The download step (openShadowBook)
 * still needs a network path to fetch the actual file by MD5.
 */
export function findLocalCopy(title: string, author: string): ShadowCopy | null {
  const db = getDb();
  if (!db) return null;

  const wantTitle = title.replace(/[\x00-\x1f\x7f]/g, '').trim().slice(0, 200);
  const wantAuthor = author.replace(/[\x00-\x1f\x7f]/g, '').trim().slice(0, 200);
  if (wantTitle.length < 3) return null;

  // Build FTS5 query: quote each word to avoid FTS syntax errors from special chars
  const queryWords = wantTitle
    .split(/[^a-zA-Z0-9]+/)
    .filter((w) => w.length > 2)
    .slice(0, 8)
    .map((w) => `"${w}"`)
    .join(' ');
  if (!queryWords) return null;

  const results: (LocalRow & { score: number })[] = [];

  // Search both tables
  for (const table of ['nonfiction_fts', 'fiction_fts'] as const) {
    const baseTable = table.replace('_fts', '');
    try {
      const rows = db
        .prepare(
          `SELECT b.md5, b.title, b.author, b.year, b.extension, b.filesize, b.language
           FROM ${table} f
           JOIN ${baseTable} b ON b.rowid = f.rowid
           WHERE ${table} MATCH ?
           AND b.extension IN ('epub', 'pdf')
           AND b.filesize > 0 AND b.filesize <= 83886080
           LIMIT 25`,
        )
        .all(queryWords) as LocalRow[];
      for (const row of rows) {
        const score = scoreRow(row, wantTitle, wantAuthor);
        if (score > 0) results.push({ ...row, score });
      }
    } catch {
      // FTS query might fail on unusual input; that's OK
    }
  }

  if (results.length === 0) return null;

  results.sort((a, b) => b.score - a.score);
  const best = results[0];

  return {
    md5: best.md5,
    extension: best.extension as ShadowExtension,
    filesize: best.filesize,
    title: best.title,
    author: best.author,
    year: best.year,
    language: best.language,
  };
}

/** Search for many hits (for the search page's shadow results). Returns up to `limit` scored matches. */
export function searchLocal(query: string, limit: number): (ShadowCopy & { table: 'fiction' | 'nonfiction' })[] {
  const db = getDb();
  if (!db) return [];

  const words = query
    .split(/[^a-zA-Z0-9]+/)
    .filter((w) => w.length > 2)
    .slice(0, 10)
    .map((w) => `"${w}"`)
    .join(' ');
  if (!words) return [];

  const results: (ShadowCopy & { table: 'fiction' | 'nonfiction'; score: number })[] = [];

  for (const tableBase of ['nonfiction', 'fiction'] as const) {
    try {
      const rows = db
        .prepare(
          `SELECT b.md5, b.title, b.author, b.year, b.extension, b.filesize, b.language,
                  bm25(${tableBase}_fts, 1.0, 0.5, 0.0) as rank
           FROM ${tableBase}_fts f
           JOIN ${tableBase} b ON b.rowid = f.rowid
           WHERE ${tableBase}_fts MATCH ?
           AND b.extension IN ('epub', 'pdf')
           AND b.filesize > 0 AND b.filesize <= 83886080
           ORDER BY rank
           LIMIT ?`,
        )
        .all(words, limit) as (LocalRow & { rank: number })[];
      for (const row of rows) {
        results.push({
          md5: row.md5,
          extension: row.extension as ShadowExtension,
          filesize: row.filesize,
          title: row.title,
          author: row.author,
          year: row.year,
          language: row.language,
          table: tableBase,
          score: -row.rank, // bm25 returns negative scores, more negative = better
        });
      }
    } catch {
      // Skip
    }
  }

  results.sort((a, b) => b.score - a.score);
  return results.slice(0, limit).map(({ score: _s, ...rest }) => rest);
}

/** Whether the local database is available and has data. */
export function isLocalDbAvailable(): boolean {
  const db = getDb();
  if (!db) return false;
  try {
    const row = db.prepare('SELECT COUNT(*) as c FROM nonfiction').get() as { c: number } | undefined;
    return (row?.c ?? 0) > 0;
  } catch {
    return false;
  }
}
