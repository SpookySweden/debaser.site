/*
 * Scratch check for MEDIA's warm-up host (R1130-64 step 3), run from the root:
 *   npx tsc app/components/MediaWarm.tsx --rootDir app --outDir Temp/media-warm-render --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop --strictNullChecks
 *   node Temp/check-media-warm-render.cjs
 *
 * A server render of app/components/MediaWarm.tsx with FORUM's state and the address faked, on every page and in every
 * FORUM state: it draws nothing, touches no browser API while it renders, and never loads the warm-up
 * (app/lib/web/media-warm.ts) on the server, so no page's first load carries it. When it starts in a browser (only after
 * FORUM's own read, never on MEDIA) is scripts/drive-media-warm.cjs, green, and red under --mutant noready.
 */
const assert = require('node:assert/strict');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const OUT = './media-warm-render';

function stub(path, exports) {
  const resolved = require.resolve(path);
  require.cache[resolved] = { id: resolved, filename: resolved, loaded: true, exports: { __esModule: true, ...exports } };
}

let forum = { ready: false, fromKept: false };
let pathname = '/forum';
stub(`${OUT}/components/ForumProvider.js`, { useForum: () => forum });
stub('next/navigation', { usePathname: () => pathname });

const MediaWarm = require('./media-warm-render/components/MediaWarm.js').default;

let failures = 0;
function test(name, run) {
  try {
    run();
    console.log(`  ok  ${name}`);
  } catch (error) {
    failures += 1;
    console.log(`  FAIL ${name}\n       ${error.message.split('\n')[0]}`);
  }
}

const warmLoaded = () => Object.keys(require.cache).some((file) => /media-warm\.js$/.test(file) && !/media-warm-render[\\/]components/.test(file));

for (const page of ['/forum', '/users', '/media', '/media/x']) {
  for (const state of [{ ready: false, fromKept: false }, { ready: true, fromKept: true }, { ready: true, fromKept: false }]) {
    test(`on ${page}, FORUM ${state.ready ? (state.fromKept ? 'kept board' : 'fresh board') : 'not landed'}: draws nothing, no browser API, no warm-up`, () => {
      forum = state;
      pathname = page;
      assert.equal(typeof globalThis.window, 'undefined');
      assert.equal(renderToStaticMarkup(React.createElement(MediaWarm)), '');
      assert.equal(warmLoaded(), false, 'media-warm was loaded on the server');
    });
  }
}

console.log(failures === 0 ? 'check-media-warm-render: all passed' : `check-media-warm-render: ${failures} failed`);
process.exit(failures === 0 ? 0 : 1);
