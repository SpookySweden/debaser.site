/**
 * The pictures of things found by their own id (THUMBNAILS part 3): a PeerTube video, a TVmaze show, a film from Wikidata (its poster
 * at TMDB), a book (a cover Open Library or Project Gutenberg holds for another of its editions). Each is a plain reading of the
 * source's own answer into the addresses a picture may be at, checked to the exact shape; the helper (helper.ts) fetches them through
 * the safe fetch and its judge. No title is ever matched: only ids. Nothing here is a rating, a count or a popularity. SERVER ONLY in
 * use; pure.
 */

export const TUBE_ID = /^peertube:([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/;
export const SHOW_ID = /^tvmaze:([1-9][0-9]{0,8})$/;
export const FILM_ID = /^wikidata:(Q[1-9][0-9]{0,11})$/;
export const BOOK_ID = /^books:(OL[1-9][0-9]{0,11}W)(?:-pg([1-9][0-9]{0,6}))?$/;

const record = (value: unknown): Record<string, unknown> | null => (value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : null);

/** TVmaze's own picture of a show: its large one, else its medium one; only TVmaze's picture host, https, a plain file name. */
export function showPicture(body: unknown): string | null {
  const image = record(record(body)?.image);
  for (const size of ['original', 'medium']) {
    const value = image?.[size];
    if (typeof value !== 'string' || value.length > 300) continue;
    try {
      const url = new URL(value);
      if (url.hostname === 'static.tvmaze.com' && url.port === '' && url.username === '' && url.search === '' && /^\/uploads\/images\/(?:original_untouched|medium_portrait|medium_untouched|original)\/[0-9]{1,6}\/[0-9]{1,12}\.(?:jpg|jpeg|png|webp)$/.test(url.pathname)) return `https://static.tvmaze.com${url.pathname}`;
    } catch {
      // Not an address.
    }
  }
  return null;
}

const POSTER = /^\/[A-Za-z0-9]{8,64}\.(?:jpg|jpeg|png|webp)$/;

/** TMDB's `find` answer for a Wikidata film (or a show): the poster of its first match, at TMDB's picture host. Never a rating or a count. */
export function filmPicture(body: unknown): string | null {
  const answer = record(body);
  for (const list of ['movie_results', 'tv_results']) {
    const found = answer?.[list];
    const first = Array.isArray(found) ? record(found[0]) : null;
    if (typeof first?.poster_path === 'string' && POSTER.test(first.poster_path)) return `https://image.tmdb.org/t/p/w500${first.poster_path}`;
  }
  return null;
}

const ARCHIVE_ID = /^[A-Za-z0-9][A-Za-z0-9._-]{0,100}$/;
const ISBN = /^(?:[0-9]{9}[0-9Xx]|[0-9]{13})$/;
const CANDIDATES_MOST = 4;

/**
 * The covers Open Library's editions of one work hold, best first: a cover number any edition has, then an ISBN's cover, then the
 * Archive's picture of an edition's own scan (`ocaid`), and last the book's Project Gutenberg cover when its id names one.
 * Large size throughout: the medium ones are under 200 wide and would be refused as icons.
 */
export function bookCovers(body: unknown, gutenberg: string | null): string[] {
  const entries = record(body)?.entries;
  const numbers: number[] = [];
  const isbns: string[] = [];
  const scans: string[] = [];
  for (const entry of Array.isArray(entries) ? entries.slice(0, 50) : []) {
    const edition = record(entry);
    if (!edition) continue;
    for (const n of Array.isArray(edition.covers) ? edition.covers : []) if (typeof n === 'number' && Number.isInteger(n) && n > 0 && !numbers.includes(n)) numbers.push(n);
    for (const list of [edition.isbn_13, edition.isbn_10]) for (const code of Array.isArray(list) ? list : []) if (typeof code === 'string' && ISBN.test(code) && !isbns.includes(code)) isbns.push(code);
    if (typeof edition.ocaid === 'string' && ARCHIVE_ID.test(edition.ocaid) && !scans.includes(edition.ocaid)) scans.push(edition.ocaid);
  }
  return [
    ...numbers.slice(0, 2).map((n) => `https://covers.openlibrary.org/b/id/${n}-L.jpg`),
    ...isbns.slice(0, 1).map((code) => `https://covers.openlibrary.org/b/isbn/${code}-L.jpg?default=false`),
    ...scans.slice(0, 1).map((id) => `https://archive.org/services/img/${id}`),
    ...(gutenberg === null ? [] : [`https://www.gutenberg.org/cache/epub/${gutenberg}/pg${gutenberg}.cover.medium.jpg`]),
  ].slice(0, CANDIDATES_MOST);
}
