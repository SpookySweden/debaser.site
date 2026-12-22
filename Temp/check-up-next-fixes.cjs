/*
 * The two review fixes of UP NEXT (7bebe1b7; SPEC-up-next.md steps 5 and 7), run as the code, offline: no browser, no
 * network, no database. The modules are transpiled here and handed stand-ins for what reads the account.
 *   1. FOR YOU and MEDIA's feed call `readLearned(userId)` with no songs: it must read the song likes and BARRs itself.
 *   2. The reader's route must give each book its own `ReaderPage` (keyed by the book), so what one book left behind
 *      (that it was finished, and its three books) does not stand under the next one.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const ROOT = path.resolve(__dirname, '..');

/** Loads a TypeScript module of the site's: `stubs` stand in by the exact words of an import, other relative ones are loaded the same way. */
function load(file, stubs, kept = new Map()) {
  const full = path.join(ROOT, file);
  if (kept.has(full)) return kept.get(full).exports;
  const { outputText } = ts.transpileModule(fs.readFileSync(full, 'utf8'), {
    fileName: full,
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
  });
  const module = { exports: {} };
  kept.set(full, module);
  const need = (name) => {
    if (Object.hasOwn(stubs, name)) return stubs[name];
    if (!name.startsWith('.')) return require(name);
    const base = path.join(path.dirname(full), name);
    const found = [`${base}.ts`, `${base}.tsx`, path.join(base, 'index.ts')].find((one) => fs.existsSync(one));
    assert.ok(found, `no file for ${name} from ${file}`);
    return load(path.relative(ROOT, found), stubs, kept);
  };
  new Function('module', 'exports', 'require', outputText)(module, module.exports, need);
  return module.exports;
}

let passed = 0;
async function check(name, fn) {
  await fn();
  passed += 1;
  console.log(`ok  ${name}`);
}

const SHELF = [
  { id: 't1', title: 'Tide Song', credit: 'Ann Harbour', src: '/tide.mp3' },
  { id: 't2', title: 'Rust Hymn', credit: 'Bo Anvil', src: '/rust.mp3' },
];

(async () => {
  await check('asked with no songs (FOR YOU, MEDIA), likes lean towards a song and a BARR away from it', async () => {
    const kept = new Map();
    const stubs = {
      '../audio/barrs': { barredSrcs: () => new Set(['/rust.mp3']) },
      '../audio/repository': { getMusicRepository: () => ({ listLikes: async () => ({ items: [{ trackId: 't1' }] }), listTracks: async () => SHELF }) },
      '../history/plays': { readPlays: async () => [] },
      '../history/visits/suggest': { readBrought: async () => ({ lines: [], failed: false }) },
      '../recommender/history': { readBrowserSuggests: async () => false },
      '../seeing/account': { accountHistory: async () => null, ON_THE_ACCOUNT: false },
      '../seeing/history': { rowsFrom: () => [] },
    };
    const { readLearned } = load('app/lib/watch/up-next-learned.ts', stubs, kept);
    const { formatTaste, leanOf } = load('app/lib/watch/up-next-taste.ts', stubs, kept);
    const lean = leanOf(formatTaste((await readLearned('user-1')).lessons, 'music'));
    assert.ok(lean({ title: 'Tide Song', maker: 'Ann Harbour' }) > 0, 'the liked song is leant towards');
    assert.ok(lean({ title: 'Rust Hymn', maker: 'Bo Anvil' }) < 0, 'the BARRd song is leant away from');
  });

  await check('each book gets a reader of its own, so a finished book is not carried to the next', async () => {
    const ReaderPage = () => null;
    const SiteWindow = () => null;
    const { default: ReadRoute } = load('app/read/[ref]/page.tsx', {
      '../../components/reader/ReaderPage': { __esModule: true, default: ReaderPage },
      '../../components/SiteWindow': { __esModule: true, default: SiteWindow },
      '../../lib/books/types': { isReadable: () => true },
    });
    const find = (element) => {
      if (element === null || typeof element !== 'object') return null;
      if (element.type === ReaderPage) return element;
      return [element.props?.children].flat(Infinity).map(find).find((one) => one !== null) ?? null;
    };
    const readerFor = async (ref) => find(await ReadRoute({ params: Promise.resolve({ ref }) }));
    const first = await readerFor('books%3AOL1W-pg11');
    const second = await readerFor('books%3AOL2W-pg12');
    assert.equal(first.props.bookRef, 'books:OL1W-pg11');
    // React keeps a component, and all it remembers, while its kind and key stay the same: the key has to be the book.
    assert.equal(first.key, 'books:OL1W-pg11');
    assert.equal(second.key, 'books:OL2W-pg12');
  });

  console.log(`${passed} passed`);
})().catch((failure) => {
  console.error(failure);
  process.exit(1);
});
