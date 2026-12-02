/*
 * R1130-48: pages stop making requests that are bound to fail. A drawing the build did not find is not asked for; a
 * signed-out reader's page does not read who played a recommendation; an account refused as "not the owner of the other
 * devices" is not asked about again for ten minutes by that browser. R1201-03: a character's strip is asked cross-origin
 * under its own address (?cors), so the answer the page kept from drawing it as a background is not handed back.
 *   npx tsc app/lib/screens/devices.ts app/lib/recommendations/supabase-recommendations-repository.ts app/components/SpriteSlot.tsx app/components/ArtMark.tsx app/features/beatbox/ui/PixelSlot.tsx app/lib/ui/art/on-disk.ts app/lib/companion/draw.ts node_modules/next/types/global.d.ts --rootDir app --outDir Temp/doomed-render --module commonjs --target es2020 --lib es2020,dom,dom.iterable --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop
 *   node Temp/check-doomed-requests.cjs
 */
const assert = require('node:assert/strict');
const { existsSync, readFileSync } = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(__dirname, 'doomed-render');
const el = React.createElement;

function stub(file, exports) {
  const resolved = require.resolve(file);
  require.cache[resolved] = { id: resolved, filename: resolved, loaded: true, exports: { __esModule: true, ...exports } };
}

/** What the build tells the browser code, from next.config.ts itself. */
function buildEnv() {
  const js = ts.transpileModule(readFileSync(path.join(ROOT, 'next.config.ts'), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true } }).outputText;
  const here = { exports: {} };
  const was = process.cwd();
  process.chdir(ROOT);
  try {
    new Function('require', 'module', 'exports', js)(require, here, here.exports);
  } finally {
    process.chdir(was);
  }
  return (here.exports.default ?? here.exports).env;
}

/* 1. Art slots: a drawing that is not there is not asked for; one that is there still is. */
function art() {
  const env = buildEnv();
  process.env.ART_ON_DISK = env.ART_ON_DISK;
  process.env.ART_NOT_ON_DISK = env.ART_NOT_ON_DISK ?? '';
  const SpriteSlot = require(path.join(OUT, 'components', 'SpriteSlot.js')).default;
  const ArtMark = require(path.join(OUT, 'components', 'ArtMark.js')).default;
  const { PixelSlot } = require(path.join(OUT, 'features', 'beatbox', 'ui', 'PixelSlot.js'));
  const draw = {
    sprite: (src) => renderToStaticMarkup(el(SpriteSlot, { src, alt: '', width: 24, height: 24 })),
    mark: (src) => renderToStaticMarkup(el(ArtMark, { src, size: 16, fallback: 'WORD' })),
    pixel: (src) => renderToStaticMarkup(el(PixelSlot, { name: 'x', size: 'icon', src, showEmpty: false })),
  };
  const icons = ['tv', 'canvas', 'visualiser', 'pen', 'eraser', 'undo', 'save', 'send', 'up-wide', 'globe', 'speaker', 'speaker-muted', 'crown', 'crown-filled', 'add-queue'];
  const asked = [
    ...icons.map((name) => ['mark', `/assets/icons/${name}.png`]),
    ...['portal', 'profile', 'companion-book'].map((name) => ['sprite', `/assets/sprites/${name}.gif`]),
    ...['record-light', 'channel-1', 'channel-2', 'channel-3', 'channel-4', 'empty-bar'].map((name) => ['pixel', `/assets/beatbox/${name}.png`]),
  ];
  const wrong = asked.filter(([kind, src]) => draw[kind](src).includes('<img') !== existsSync(path.join(ROOT, src)));
  assert.deepEqual(wrong.map(([, src]) => src), [], 'a drawing is asked for only when it is on disk');
  assert.match(draw.mark('/assets/icons/tv.png'), /WORD/, 'the stand-in is still shown');
  assert.match(draw.sprite('/assets/sprites/portal.gif'), /portal\.gif is not in the assets folder yet/, 'the slot still names its file');
  assert.match(draw.pixel('/assets/beatbox/empty-bar.png'), /data-art-slot/, 'the beat box keeps the room for its drawing');
  assert.match(draw.mark('/assets/icons/never-watched.png'), /<img/, 'a path the build does not watch is asked for as before');
  console.log('  ok   a missing drawing is not asked for');
}

/* 2. A signed-out reader does not ask who played. */
async function plays() {
  const { createSupabaseRecommendationsRepository } = require(path.join(OUT, 'lib', 'recommendations', 'supabase-recommendations-repository.js'));
  let reads = 0;
  const client = (session) => ({
    auth: { getSession: async () => ({ data: { session } }) },
    from: () => {
      reads += 1;
      const chain = { select: () => chain, in: () => chain, order: () => chain, limit: async () => ({ data: [{ recommendation_id: 'a', person: 'p' }], error: null }) };
      return chain;
    },
  });
  assert.deepEqual(await createSupabaseRecommendationsRepository(client(null)).players(['a']), {});
  assert.equal(reads, 0, 'signed out: the table is not read');
  assert.deepEqual(await createSupabaseRecommendationsRepository(client({ user: { id: 'p' } })).players(['a']), { a: ['p'] });
  assert.equal(reads, 1, 'signed in: read as before');
  console.log('  ok   signed out, who played is not read');
}

/* 3. Refused once, an account is not asked again for a while in the same tab. */
async function devices() {
  let account = 'visitor';
  const token = () => `x.${Buffer.from(JSON.stringify({ sub: account })).toString('base64url')}.y`;
  stub(path.join(OUT, 'lib', 'screens', 'host-client.js'), { sessionHeaders: async () => ({ Authorization: `Bearer ${token()}` }) });
  stub(path.join(OUT, 'lib', 'screens', 'relay-client.js'), { STUN_ONLY: [], iceServersKept: () => [], iceServersNow: async () => [] });
  const store = () => {
    const kept = new Map();
    return { getItem: (key) => kept.get(key) ?? null, setItem: (key, value) => kept.set(key, String(value)), removeItem: (key) => kept.delete(key) };
  };
  global.window = { setTimeout: () => 0, clearTimeout: () => {}, sessionStorage: store(), localStorage: store(), devicePixelRatio: 1 };
  global.screen = { width: 100, height: 100 };
  // (2026-12-02) The page says every account may ask (the local proof's "open"), so what is tested here is the memory of
  // a refusal. Whose tab asks at all (the owner's hash in <meta name="debaser-remote">) is check-remote-hint.cjs.
  global.document = { querySelector: (sel) => (sel === 'meta[name="debaser-remote"]' ? { getAttribute: (n) => (n === 'content' ? 'open' : null) } : null) };
  let calls = 0;
  let status = 403;
  global.fetch = async () => {
    calls += 1;
    return { status, ok: status === 200, json: async () => ({ devices: [], mail: [] }) };
  };
  const real = Date.now;
  let later = 0;
  Date.now = () => real() + later;
  const file = require.resolve(path.join(OUT, 'lib', 'screens', 'devices.js'));
  const pageLoad = async () => {
    delete require.cache[file];
    require(file).startDeviceBeacon();
    for (let turn = 0; turn < 8; turn += 1) await new Promise((resolve) => setImmediate(resolve));
  };
  try {
    await pageLoad();
    assert.equal(calls, 1, 'the first page asks');
    await pageLoad();
    assert.equal(calls, 1, 'the next page in the tab does not ask again after a refusal');
    global.window.sessionStorage = store();
    await pageLoad();
    assert.equal(calls, 1, 'nor does another tab of this browser (R1201-03)');
    account = 'someone-else';
    await pageLoad();
    assert.equal(calls, 2, 'another account is asked about');
    later = 11 * 60 * 1000;
    await pageLoad();
    assert.equal(calls, 3, 'and after ten minutes it asks once more (a passing fault does not stick)');
    account = 'owner';
    status = 200;
    await pageLoad();
    await pageLoad();
    assert.equal(calls, 5, 'the owner is asked on every page');
  } finally {
    Date.now = real;
  }
  console.log('  ok   refused devices are not asked again for a while');
}

/* 4. The strip drawn as a CSS background is kept without the cross-origin answer: it is read back under its own address. */
async function strip() {
  const { measureInsets } = require(path.join(OUT, 'lib', 'companion', 'draw.js'));
  const asked = [];
  global.Image = class {
    set src(value) {
      asked.push([value, this.crossOrigin]);
    }
  };
  void measureInsets({ stripUrl: 'https://x.test/strip.png', sheet: {} }, 'splat');
  void measureInsets({ stripUrl: 'https://x.test/strip.png?v=2', sheet: {} }, 'splat');
  void measureInsets({ stripUrl: 'data:image/png;base64,AAAA', sheet: {} }, 'splat');
  assert.deepEqual(asked, [['https://x.test/strip.png?cors', 'anonymous'], ['https://x.test/strip.png?v=2&cors', 'anonymous'], ['data:image/png;base64,AAAA', 'anonymous']]);
  console.log('  ok   a strip is read back under its own address');
}

(async () => {
  let failed = 0;
  for (const [name, run] of Object.entries({ art, plays, devices, strip })) {
    try {
      await run();
    } catch (failure) {
      failed += 1;
      console.log(`  FAIL ${name}: ${failure.message.split('\n').slice(0, 4).join(' ').slice(0, 400)}`);
    }
  }
  if (failed > 0) process.exitCode = 1;
  else console.log('doomed requests: ok');
})();
