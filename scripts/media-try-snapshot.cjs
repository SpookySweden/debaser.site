/* eslint-disable @typescript-eslint/no-require-imports */
/*
 * The real things the three MEDIA sketches show (`/m/disc/media?try=a|b|c`, app/components/phone/media/try/): one snapshot of
 * public catalogue rows (title, maker, year, picture address, words), so that a sketch has covers at once and asks nobody.
 *   node scripts/media-try-snapshot.cjs <pool.json> [--known] [--site https://debaser.site]
 * `pool.json`: rows of web_pool_items and web_items, read with `npm run db` (read-only; the query is at the foot of this file).
 * Each picture is opened once, 48 at a time, to keep only those that answer, are large enough and are not a stand-in many
 * things share. Writes app/components/phone/media/try/snapshot.json. Throwaway: it goes when a direction is built for real.
 */
const { createHash } = require('node:crypto');
const { readFileSync, writeFileSync, mkdirSync } = require('node:fs');
const { join } = require('node:path');

const args = process.argv.slice(2);
const SITE = args.includes('--site') ? args[args.indexOf('--site') + 1] : 'https://debaser.site';
const OUT = join(__dirname, '..', 'app/components/phone/media/try/snapshot.json');
const KEEP_OFF = /\b(sex\w*|erotic\w*|porn\w*|xxx|nude\w*|nudity|nudist|hentai|burlesque|strip\w*|nazi\w*|hitler|klan|birth of a nation|negro\w*|rape|suicide|murder of)\b/i;

/** Plain words a person would say, from the catalogue's run-together ones. Only these are ever shown. */
const WORDS = {
  oldtimeradio: 'old radio', 'old-timeradio': 'old radio', radiodrama: 'radio plays', radiocomedy: 'comedy', comedy: 'comedy', sitcom: 'comedy', humor: 'comedy',
  mystery: 'mystery', detective: 'detectives', crime: 'crime', suspense: 'suspense', thriller: 'thriller', horror: 'horror', spooky: 'spooky', filmnoir: 'film noir',
  sciencefiction: 'science fiction', 'science fiction': 'science fiction', fantasy: 'fantasy', adventure: 'adventure', action: 'action', western: 'westerns', drama: 'drama', romance: 'romance',
  documentary: 'documentary', history: 'history', nature: 'nature', travel: 'travel', animation: 'animation', cartoon: 'cartoons', family: 'family', children: 'for children', music: 'music',
  jazz: 'jazz', swing: 'swing', bigband: 'big band', rock: 'rock', folk: 'folk', country: 'country', electronic: 'electronic', blues: 'blues', classical: 'classical', ambient: 'ambient', punk: 'punk', hiphop: 'hip hop', psychedelic: 'psychedelic',
  liveconcert: 'concerts', concertrecording: 'concerts', jamband: 'concerts', homemovie: 'home movies', space: 'space', technology: 'technology', science: 'science', art: 'art', poetry: 'poetry', photography: 'photographs',
  war: 'war', wartime: 'wartime', worldwarii: 'wartime', coldwar: 'cold war', politics: 'politics', samurai: 'samurai', silentfilm: 'silent films', advertising: 'adverts', educational: 'learning', education: 'learning', cooking: 'cooking', trains: 'trains', architecture: 'buildings', sports: 'sport', gaming: 'games', videogames: 'games', magazine: 'magazines', comics: 'comics',
  surreal: 'strange', experimental: 'strange', calm: 'calm', dreamy: 'dreamy',
};
const GENRES = { 'sci-fi & fantasy': ['science fiction', 'fantasy'], 'action & adventure': ['action', 'adventure'], 'war & politics': ['war'], kids: ['for children'] };
const plainWords = (words) => [...new Set((words ?? []).flatMap((word) => GENRES[String(word).toLowerCase()] ?? [WORDS[String(word).toLowerCase()]]).filter(Boolean))].slice(0, 5);
const decadeOf = (words) => {
  const found = (words ?? []).map((word) => /^((?:18|19|20)\d0)s$/.exec(word)).filter(Boolean).map((hit) => Number(hit[1]));
  return found.length === 0 ? null : Math.min(...found);
};
const LANGUAGES = { ja: 'Japanese', fr: 'French', de: 'German', it: 'Italian', es: 'Spanish', ru: 'Russian', ko: 'Korean', sv: 'Swedish', pt: 'Portuguese', zh: 'Chinese', hi: 'Hindi', da: 'Danish', pl: 'Polish' };
const tidy = (text, most) => String(text ?? '').replace(/\s+/g, ' ').trim().slice(0, most);

async function inParallel(list, lanes, work) {
  const queue = [...list.entries()];
  await Promise.all(Array.from({ length: lanes }, async () => {
    for (let next = queue.shift(); next !== undefined; next = queue.shift()) await work(next[1], next[0]);
  }));
}

/** Width and height from a picture's own first bytes (JPEG, PNG, GIF, WebP), or null. */
function sizeOf(b) {
  if (b.length < 30) return null;
  if (b.readUInt32BE(0) === 0x89504e47) return [b.readUInt32BE(16), b.readUInt32BE(20)];
  if (b.toString('latin1', 0, 3) === 'GIF') return [b.readUInt16LE(6), b.readUInt16LE(8)];
  if (b.toString('latin1', 8, 12) === 'WEBP') {
    const form = b.toString('latin1', 12, 16);
    if (form === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
    if (form === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
    if (form === 'VP8L') {
      const bits = b.readUInt32LE(21);
      return [1 + (bits & 0x3fff), 1 + ((bits >> 14) & 0x3fff)];
    }
  }
  if (b.readUInt16BE(0) === 0xffd8) {
    for (let at = 2; at + 9 < b.length; ) {
      if (b[at] !== 0xff) return null;
      const mark = b[at + 1];
      if (mark >= 0xc0 && mark <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(mark)) return [b.readUInt16BE(at + 7), b.readUInt16BE(at + 5)];
      at += 2 + b.readUInt16BE(at + 2);
    }
  }
  return null;
}

(async () => {
  const pool = JSON.parse(readFileSync(args[0], 'utf8')).rows;
  const json = async (path) => (await fetch(`${SITE}${path}`, { signal: AbortSignal.timeout(45000) })).json();
  const asked = [];
  for (const source of ['tmdb', 'archive', 'youtube']) for (const part of ['movies', 'shows']) for (const page of [null, '2', '3']) asked.push({ source, part, page });
  const films = [];
  const [brief, live] = await Promise.all([
    json('/api/web/brief'),
    json('/api/web/live'),
    ...asked.map(async ({ source, part, page }) => {
      const answer = await json(`/api/web/films?part=${part}&source=${source}${page === null ? '' : `&page=${page}`}`).catch(() => null);
      for (const item of answer?.items ?? []) films.push({ item, part, poster: answer.posters?.[item.id] });
    }),
  ]);

  // What Wikidata's rows in the pool know of a film (its words), by its title.
  const key = (title) => title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
  const known = new Map(pool.filter((row) => row.platform === 'wikidata').map((row) => [key(row.title), row]));

  const things = [];
  const add = (thing) => things.push({ ...thing, title: tidy(thing.title, 120), maker: tidy(thing.maker, 60) || undefined });
  for (const { item, part, poster } of films) {
    const details = item.media?.details;
    const row = known.get(key(item.title));
    const words = plainWords([...(details?.genres ?? []), ...(row?.words ?? [])]);
    const date = details?.date ?? (item.platform === 'youtube' ? item.publishedAt : row?.published_at);
    const seconds = item.durationSeconds ?? (details?.runtimeMinutes ?? details?.lastEpisodeMinutes ?? 0) * 60;
    add({
      id: item.id, kind: part === 'movies' ? 'film' : 'show', platform: item.platform, title: details?.title ?? item.title, maker: item.platform === 'internet_archive' ? item.creator : undefined,
      pic: poster ?? (details?.posterPath ? `https://image.tmdb.org/t/p/w500${details.posterPath}` : item.thumbnailUrl), link: item.canonicalUrl,
      embed: item.embedUrl, tmdb: item.media?.tmdbId, year: date ? Number(String(date).slice(0, 4)) : (decadeOf(row?.words) ?? undefined), exact: date !== undefined,
      minutes: seconds > 0 ? Math.round(seconds / 60) : undefined, words, language: LANGUAGES[details?.language ?? item.language],
    });
  }
  for (const item of live.items) add({ id: item.id, kind: 'live', platform: item.platform, title: item.title, maker: item.creator, pic: item.thumbnailUrl, link: item.canonicalUrl, embed: item.embedUrl, year: 2027, exact: true, words: item.description ? [item.description.toLowerCase()] : [], language: LANGUAGES[item.language] });
  for (const { item } of brief.rows) {
    if (!['news', 'longread', 'tech'].includes(item.platform)) continue;
    add({ id: item.id, kind: item.platform === 'news' ? 'news' : 'read', platform: item.platform, title: item.title, maker: item.outlet ?? item.creator, pic: item.thumbnailUrl, link: item.url, year: Number(item.publishedAt.slice(0, 4)), exact: true, words: [item.platform === 'news' ? "today's news" : item.platform === 'tech' ? 'technology' : 'long reads'] });
  }
  for (const row of pool) {
    if (['wikidata', 'tvmaze'].includes(row.platform)) continue;
    const archive = row.platform === 'internet_archive';
    const words = plainWords(row.words);
    const talk = words.some((word) => ['old radio', 'radio plays'].includes(word)) || row.platform === 'podcast';
    const decade = decadeOf(row.words);
    add({
      id: row.id, platform: row.platform, kind: row.kind === 'audio' ? (talk ? 'talk' : 'music') : row.kind === 'text' ? 'book' : row.kind === 'image' ? 'picture' : 'video', title: row.title, maker: row.creator,
      pic: row.thumbnail_url ?? (archive ? `https://archive.org/services/img/${row.external_id}` : undefined), link: row.url ?? `https://archive.org/details/${row.external_id}`,
      embed: row.embed_url ?? (archive && row.kind !== 'text' ? `https://archive.org/embed/${row.external_id}` : undefined),
      year: decade ?? (archive ? undefined : Number(String(row.published_at).slice(0, 4))), exact: decade === null && !archive, minutes: row.duration_seconds ? Math.max(1, Math.round(row.duration_seconds / 60)) : undefined, words, language: LANGUAGES[row.language],
    });
  }

  // The words of a thing, in the catalogue's own spelling where it is already plain; only those several things share are kept,
  // so that holding one always leads somewhere.
  const rowOf = new Map(pool.map((row) => [row.id, row]));
  const DULL = /^(1[6-9]|20)\d\ds?$|century|^(archive|archival|historical|historical archive|video|narrative|community|classic|crowd|portrait|photograph|photography|television|english|vintage|fiction|nostalgic|nonfiction|non-fiction|librivox|audiobook|literature|periodical|government|no ?description|broadcast|contemporary|software|periodicals|correspondence|urban|news|current affairs|minimalist|manual|graphics|instructional|local news|community|classic literature)$/;
  const SAME = { 'silent film': 'silent films', 'early cinema': 'silent films', 'black and white': 'black and white', 'home movie': 'home movies', 'amateur film': 'home movies', 'live concert': 'concerts', 'live performance': 'concerts', 'jam band': 'concerts', 'video game': 'games', 'video games': 'games', 'film noir': 'film noir', 'world war two': 'wartime', 'world war i': 'wartime', 'cold war': 'cold war', 'educational film': 'learning', tutorial: 'learning', 'space agency': 'space', 'space exploration': 'space', nasa: 'space', astronomy: 'space', 'spy': 'spies', espionage: 'spies', intelligence: 'spies', '3d animation': 'animation', newspaper: 'newspapers', 'colonial newspaper': 'newspapers', 'student newspaper': 'newspapers', 'short stories': 'short stories', computing: 'computers', linux: 'computers', 'open source': 'computers', 'tech news': 'computers', aviation: 'aircraft', 'aerospace engineering': 'space', travelogue: 'travel', instrumental: 'instrumental', 'graphic design': 'design', typography: 'design', 'corporate identity': 'design', melancholy: 'sad', 'short film': 'short films', 'science fiction': 'science fiction' };
  for (const thing of things) {
    const row = rowOf.get(thing.id);
    if (row === undefined) continue;
    const own = (row.words ?? []).map((word) => String(word).toLowerCase()).filter((word) => !DULL.test(word)).map((word) => SAME[word] ?? WORDS[word] ?? (/^[a-z]+( [a-z]+)?$/.test(word) && (word.length < 9 || word.includes(' ')) ? word : undefined));
    thing.words = [...new Set([...thing.words, ...own].filter(Boolean))];
    if (row.kind === 'audio' && (row.platform === 'podcast' || (row.words ?? []).some((word) => /radio|audiobook|spoken ?word|librivox/.test(word)))) thing.kind = 'talk';
    // A decade among a recording's words is often the time it tells of: believed only where there could be a recording.
    if (['audio', 'video'].includes(row.kind) && thing.year < (row.kind === 'audio' ? 1900 : 1890)) delete thing.year;
  }
  // `--known`: the last snapshot's covers are believed, so a change of words opens no picture twice.
  const before = args.includes('--known') ? new Map(JSON.parse(readFileSync(OUT, 'utf8')).map((thing) => [thing.id, thing])) : null;
  const once = [...new Map(things.filter((thing) => thing.title !== '' && /[a-z]{3}/i.test(thing.title) && !(thing.year > 2027) && !KEEP_OFF.test(`${thing.title} ${thing.words.join(' ')}`)).map((thing) => [thing.id, thing])).values()];
  const seen = new Map();
  if (before === null)
    await inParallel(once.filter((thing) => thing.pic?.startsWith('https://')), 48, async (thing) => {
      try {
        const answer = await fetch(thing.pic, { signal: AbortSignal.timeout(6000), headers: { range: 'bytes=0-65535' } });
        if (!answer.ok) return;
        const bytes = Buffer.from(await answer.arrayBuffer());
        const size = sizeOf(bytes);
        if (size === null || Math.min(...size) < 110) return;
        [thing.w, thing.h] = size;
        thing.hash = createHash('md5').update(bytes).digest('hex');
        seen.set(thing.hash, (seen.get(thing.hash) ?? 0) + 1);
      } catch {
        // No answer: left out.
      }
    });
  let bare = 0;
  const good = once.filter((thing) => {
    const was = before?.get(thing.id);
    if (was?.w !== undefined) [thing.w, thing.h] = [was.w, was.h];
    const own = before === null ? thing.hash !== undefined && seen.get(thing.hash) === 1 : was?.w !== undefined;
    delete thing.hash;
    if (own) return thing.w / thing.h < 2.4 && thing.h / thing.w < 2;
    // Old radio has one stand-in picture for thousands of things: it goes by its name, in type.
    delete thing.pic;
    delete thing.w;
    delete thing.h;
    return thing.kind === 'talk' && thing.words.length > 1 && (bare += 1) <= 90;
  });
  const shared = new Map();
  for (const thing of good) for (const word of thing.words) shared.set(word, (shared.get(word) ?? 0) + 1);
  for (const thing of good) {
    thing.words = thing.words.filter((word) => shared.get(word) >= 5).sort((a, b) => (shared.get(a) > 40) - (shared.get(b) > 40)).slice(0, 4);
    if (thing.pic?.startsWith('https://image.tmdb.org/')) thing.pic = thing.pic.replace(/\/w\d+\//, '/w500/');
  }
  mkdirSync(join(OUT, '..'), { recursive: true });
  writeFileSync(OUT, `[\n${good.map((thing) => JSON.stringify(thing)).join(',\n')}\n]\n`);
  const count = (of) => good.reduce((all, thing) => ({ ...all, [of(thing)]: (all[of(thing)] ?? 0) + 1 }), {});
  console.log(`${things.length} read, ${once.length} once, ${good.length} kept`);
  console.log('kind', count((thing) => thing.kind));
  console.log('with year', good.filter((thing) => thing.year).length, 'with length', good.filter((thing) => thing.minutes).length, 'with words', good.filter((thing) => thing.words.length > 0).length);
  console.log([...shared].filter(([, n]) => n >= 5).sort((a, b) => b[1] - a[1]).slice(0, 110).map(([word, n]) => `${word} ${n}`).join(', '));
})();

/*
 * The query (read-only):
 *   with d as (select p.*, (select min(w) from unnest(p.words) w where w ~ '^(1[89]|20)[0-9]0s$') dec from web_pool_items p),
 *   r as (select d.*, row_number() over (partition by kind, dec order by md5(id)) n from d where platform = 'internet_archive' and kind in ('audio','video','text','image') and dec is not null)
 *   select id, platform, external_id, kind, title, creator, published_at, words, null thumbnail_url, null url, null embed_url, null::int duration_seconds, null language from r
 *     where n <= (case kind when 'image' then 8 when 'text' then 12 else 22 end)
 *   union all select id, platform, external_id, kind, title, creator, published_at, words, null, null, null, null, null from web_pool_items where platform = 'wikidata'
 *   union all select i.id, i.platform, i.external_id, i.kind, i.title, i.creator, i.published_at, t.words, i.thumbnail_url, i.url, i.embed_url, i.duration_seconds, i.language from web_items i left join web_item_tags t on t.item_id = i.id where i.enabled
 */
