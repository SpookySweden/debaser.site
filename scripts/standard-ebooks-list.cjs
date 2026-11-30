#!/usr/bin/env node
/*
 * Standard Ebooks' catalogue as a list the site keeps (board card R1130-01; Luke, 2026-11-30: "Yes, add it"). BOOKS search
 * and the reader read `app/lib/books/standard-ebooks-data.ts`; nothing asks Standard Ebooks or GitHub while someone searches.
 *
 *   node scripts/standard-ebooks-list.cjs           # read GitHub's listing of the standardebooks org, write the list
 *   node scripts/standard-ebooks-list.cjs --gh      # the same through `gh api` (signed in; a GET of public data only)
 *   node scripts/standard-ebooks-list.cjs --dry     # read and count, write nothing
 *
 * Where it comes from: Standard Ebooks keeps one GitHub repository per book (`api.github.com/orgs/standardebooks/repos`,
 * about 16 pages of 100, anonymous is 60 requests an hour). A repository is a book only when its description starts
 * "Epub source for the Standard Ebooks edition of" and its homepage is the book's page on standardebooks.org; its name is
 * that page's path with `/` written as `_` (their own rule), and the EPUB is `<page>/downloads/<name>.epub`. Everything else
 * (their tools, the website, a repository with an odd homepage) is skipped. Their own pages are never read here, and no
 * link found anywhere is followed (their pages carry a hidden `/honeypot` link that bans an address for a day).
 *
 * Re-run by hand when Standard Ebooks has released books worth having (they add a few a week); commit the list.
 * `scripts/check-web-search-standard-ebooks.cjs` holds `parseRepos` to its rules with a fixture of hostile repositories.
 */
const { writeFileSync } = require('node:fs');
const { join } = require('node:path');
const { execFileSync } = require('node:child_process');

const OUT = join(__dirname, '..', 'app', 'lib', 'books', 'standard-ebooks-data.ts');
const PAGE_HOST = 'standardebooks.org';
const DESCRIPTION = /^Epub source for the Standard Ebooks edition of (.+), by (.+?)(?:\. (?:Translated|Illustrated|Edited|Compiled|Introduced|Annotated) by .*)?\.?$/;
const ANONYMOUS = /^Epub source for the Standard Ebooks edition of ([^.,]+?)(?:\. (?:Translated|Illustrated|Edited|Compiled|Introduced|Annotated) by .*)?\.?$/;
/** A book page's path under /ebooks/: an author, a title, and up to two more parts (translator, illustrator). */
const PATH = /^[a-z0-9][a-z0-9_-]{0,120}(?:\/[a-z0-9][a-z0-9_-]{0,160}){1,3}$/;
const MAX_PAGES = 40;

/** Plain text of at most `max` characters: no markup, no control characters, single spaces. */
function plain(value, max) {
  if (typeof value !== 'string') return '';
  const text = value.replace(/<[^>]*>/g, ' ').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();
  return text.length > 0 && text.length <= max && !/[<>]/.test(text) ? text : '';
}

/**
 * GitHub's repositories as list entries: `{ id, path, title, author, released }`, sorted by id, one for each book. A
 * repository is kept only when every rule holds; anything else is left out, never mended.
 */
function parseRepos(repos) {
  const books = new Map();
  for (const repo of Array.isArray(repos) ? repos : []) {
    if (!repo || typeof repo !== 'object' || repo.fork === true || repo.archived === true || repo.private === true) continue;
    const description = typeof repo.description === 'string' ? repo.description.trim() : '';
    const named = DESCRIPTION.exec(description);
    // An anonymous work names no author ("... edition of Gudrun. Translated by ..."): only when its name says `anonymous_`.
    const unnamed = !named && String(repo.name ?? '').startsWith('anonymous_') ? ANONYMOUS.exec(description) : null;
    const match = named ?? (unnamed ? [unnamed[0], unnamed[1], 'Anonymous'] : null);
    if (!match) continue;
    let page;
    try {
      page = new URL(String(repo.homepage ?? ''));
    } catch {
      continue;
    }
    if (page.protocol !== 'https:' || page.hostname !== PAGE_HOST || page.port || page.username || page.password || page.search || page.hash) continue;
    if (!page.pathname.startsWith('/ebooks/')) continue;
    const path = page.pathname.slice('/ebooks/'.length).replace(/\/$/, '');
    // The URL parser has already folded `..` and `%2e%2e` away; the original must not have held them either.
    if (!PATH.test(path) || String(repo.homepage).includes('..') || String(repo.homepage).includes('%')) continue;
    const id = typeof repo.name === 'string' ? repo.name : '';
    if (id !== path.replace(/\//g, '_')) continue;
    const title = plain(match[1], 300);
    const author = plain(match[2], 200);
    if (!title || !author) continue;
    const created = typeof repo.created_at === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(repo.created_at) ? repo.created_at.slice(0, 10) : '';
    if (!created) continue;
    books.set(id, { id, path, title, author, released: created });
  }
  return [...books.values()].sort((a, b) => a.id.localeCompare(b.id));
}

async function readPage(page, viaGh) {
  const query = `orgs/standardebooks/repos?per_page=100&type=public&sort=full_name&page=${page}`;
  if (viaGh) return JSON.parse(execFileSync('gh', ['api', query], { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 }));
  const response = await fetch(`https://api.github.com/${query}`, {
    headers: { accept: 'application/vnd.github+json', 'user-agent': 'debaser-site-book-list', 'x-github-api-version': '2022-11-28' },
  });
  if (!response.ok) throw new Error(`GitHub answered ${response.status} on page ${page}${response.status === 403 ? ' (the hourly limit: try --gh)' : ''}`);
  return response.json();
}

async function main() {
  const viaGh = process.argv.includes('--gh');
  const dry = process.argv.includes('--dry');
  const repos = [];
  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const batch = await readPage(page, viaGh);
    if (!Array.isArray(batch)) throw new Error(`page ${page} was not a list`);
    repos.push(...batch);
    if (batch.length < 100) break;
  }
  const books = parseRepos(repos);
  console.log(`${repos.length} repositories read, ${books.length} books kept`);
  if (books.length < 100) throw new Error('fewer than 100 books: the listing looks wrong, nothing written');
  if (dry) return;
  writeFileSync(OUT, listFile(books));
  console.log(`written: ${OUT}`);
}

/** The list as a TypeScript file (not JSON: many checks compile the books code without JSON imports), one book a line. */
function listFile(books) {
  return [
    '/*',
    ' * GENERATED by `node scripts/standard-ebooks-list.cjs` (R1130-01): Standard Ebooks\' books, read from GitHub\'s listing of',
    ' * their repositories. Do not edit by hand: re-make it with the script and commit it. Read by `standard-ebooks-list.ts`.',
    ' */',
    'export const STANDARD_EBOOKS_DATA: readonly { id: string; path: string; title: string; author: string; released: string }[] = [',
    ...books.map((book) => `  ${JSON.stringify(book)},`),
    '];',
    '',
  ].join('\n');
}

module.exports = { parseRepos, listFile, PATH, DESCRIPTION };

if (require.main === module) {
  main().catch((error) => {
    console.error(`standard-ebooks-list: ${error.message}`);
    process.exit(1);
  });
}
