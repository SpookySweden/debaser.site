/*
 * Scratch check for the phone half of the app hook-ups (docs/android/HOOKUP.md section 4, card R1130-71), run from the root:
 *   npx tsc app/components/phone/PhoneShellHookups.tsx app/components/phone/OutsideLink.tsx --rootDir app --outDir Temp/phone-hookups-render --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop --strictNullChecks
 *   node Temp/check-phone-hookups-render.cjs
 *
 * The real bridge (app/lib/shell/bridge.ts) talking to a pretend app, no browser. On a browser: an outside link is exactly
 * the plain new-tab link and a press is left to the browser. Inside the app: a debaser.site link the app opens goes to its
 * phone screen (and a bad one is refused); an outside link asks the app first and opens a new tab only when the app says
 * no; the SHARED sheet shows a stranger's text as plain text, OPEN only for a link, and OPEN sends a debaser.site address
 * to its phone screen and any other https address to the phone's browser, a javascript: address nowhere. (The sheet's
 * back step: usePhoneSheet, proved by the forum and media drives. The bridge's own checks: check-shell-bridge.cjs.)
 */
const assert = require('node:assert/strict');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const el = React.createElement;
const noop = () => undefined;

function stub(path, exports) {
  const resolved = require.resolve(path);
  require.cache[resolved] = { id: resolved, filename: resolved, loaded: true, exports: { __esModule: true, ...exports } };
}
stub('next/navigation', { useRouter: () => ({ back: noop, push: noop, replace: noop }) });

const OutsideLink = require('./phone-hookups-render/components/phone/OutsideLink.js').default;
const hookups = require('./phone-hookups-render/components/phone/PhoneShellHookups.js');
const bridge = require('./phone-hookups-render/lib/shell/bridge.js');
const mediaAsk = require('./phone-hookups-render/lib/phone/media/media-ask.js');

const tick = (ms = 0) => new Promise((resolve) => setTimeout(resolve, ms));
const msg = (o) => JSON.stringify({ v: 1, ...o });
const fakeEvent = () => {
  const event = { button: 0, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false, defaultPrevented: false };
  event.preventDefault = () => {
    event.defaultPrevented = true;
  };
  return event;
};

// Failures first: the checks runner shows only the first lines of a failed check.
const lines = [];
let failed = 0;
let passed = 0;
async function test(name, run) {
  try {
    await run();
    passed += 1;
    lines.push(`PASS  ${name}`);
  } catch (error) {
    failed += 1;
    lines.unshift(`FAIL  ${name}\n      ${String(error && error.message).replace(/\s+/g, ' ').slice(0, 900)}`);
  }
}

(async () => {
  /* On a browser: nothing found, nothing changed. ------------------------------------------------------------------- */
  await test('browser: an outside link is the plain new-tab link, and the press is left to the browser', () => {
    let pressed = 0;
    const link = OutsideLink({ href: 'https://example.com/a', className: 'phone-key', onClick: () => (pressed += 1), children: 'OPEN ON EXAMPLE ↗' });
    assert.equal(
      renderToStaticMarkup(link),
      '<a class="phone-key" href="https://example.com/a" target="_blank" rel="noopener noreferrer nofollow">OPEN ON EXAMPLE ↗</a>',
    );
    const event = fakeEvent();
    link.props.onClick(event);
    assert.equal(pressed, 1, "the card's own press (noting it was opened) still runs");
    assert.equal(event.defaultPrevented, false, 'the browser follows the link itself');
  });

  await test('the SHARED sheet: a stranger\'s text as plain text; OPEN only when there is a link', () => {
    const html = renderToStaticMarkup(
      el(hookups.SharedSheetBody, { shared: { title: '<script>alert(1)</script>', text: 'line one\nline two', href: 'https://example.com/x?a=1&b=2' }, onOpen: noop, onFind: noop }),
    );
    assert.ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'), `the title is text, not markup: ${html}`);
    assert.ok(!html.includes('<script'), 'no script element');
    assert.ok(html.includes('line one\nline two'), 'the text keeps its own line break');
    assert.ok(html.includes('https://example.com/x?a=1&amp;b=2'), 'the link is shown as text');
    assert.ok(!html.includes('<a '), 'nothing in the sheet is a link until OPEN is pressed');
    assert.ok(html.includes('>OPEN</button>') && html.includes('>FIND IN MEDIA</button>'), 'OPEN and FIND IN MEDIA');
    const textOnly = renderToStaticMarkup(el(hookups.SharedSheetBody, { shared: { title: '', text: 'just words', href: '' }, onOpen: noop, onFind: noop }));
    assert.ok(!textOnly.includes('>OPEN</button>'), 'no OPEN without a link');
    assert.ok(textOnly.includes('>FIND IN MEDIA</button>'));
  });

  await test('FIND IN MEDIA searches for the link, else the title, else the text', () => {
    assert.equal(hookups.sharedSearch({ title: 'A song', text: 'x', href: 'https://youtu.be/abc' }), '/m/media?q=https%3A%2F%2Fyoutu.be%2Fabc');
    assert.equal(hookups.sharedSearch({ title: 'A song', text: 'x', href: '' }), '/m/media?q=A%20song');
    assert.equal(hookups.sharedSearch({ title: '', text: '  some words ', href: '' }), '/m/media?q=some%20words');
  });

  await test('FIND IN MEDIA: an open MEDIA screen takes the words itself; with none open, MEDIA opens at the address', () => {
    const shared = { title: 'A song', text: 'x', href: '' };
    const went = [];
    hookups.findSharedInMedia(shared, (to) => went.push(to));
    assert.deepEqual(went, ['/m/media?q=A%20song'], 'no MEDIA open: go to the address');
    const taken = [];
    const stopMedia = mediaAsk.onMediaAsk((words) => taken.push(words));
    hookups.findSharedInMedia(shared, (to) => went.push(to));
    stopMedia();
    assert.deepEqual(taken, ['A song'], 'the open MEDIA screen is handed the words (a push would change only its address)');
    assert.deepEqual(went, ['/m/media?q=A%20song'], 'and nothing is pushed');
  });

  /* Inside the app. ------------------------------------------------------------------------------------------------- */
  const sent = [];
  const opened = [];
  let openAnswer = true;
  const app = {
    onmessage: null,
    postMessage(text) {
      const m = JSON.parse(text);
      sent.push(m);
      if (m.kind === 'hello') setTimeout(() => say({ kind: 'answer', id: m.id, ok: true, data: { shell: '0.1.0', can: ['hello', 'open-outside', 'share-out'] } }), 0);
      if (m.kind === 'open-outside') setTimeout(() => say({ kind: 'answer', id: m.id, ok: openAnswer }), 0);
    },
  };
  const say = (o) => app.onmessage({ data: msg(o) });
  global.window = {
    debaserShell: app,
    location: { href: 'https://debaser.site/m/media', origin: 'https://debaser.site' },
    open: (...args) => opened.push(args),
  };

  const pushed = [];
  const stop = hookups.listenForShellLinks((to) => pushed.push(to));
  await tick(5);

  await test('inside the app once hello is answered', () => {
    assert.equal(sent[0].kind, 'hello');
    assert.equal(bridge.isInShell(), true);
  });

  await test('a debaser.site link opened in the app goes to its phone screen; a bad one is refused', async () => {
    const answers = () => sent.filter((m) => m.kind === 'answer');
    say({ kind: 'link', id: 'L1', data: { path: '/forum#thread-t1' } });
    say({ kind: 'link', id: 'L2', data: { path: '/stream' } });
    say({ kind: 'link', id: 'L3', data: { path: '/browser' } }); // BROWSER stays a desktop page (step 12, Q13); /docs got its phone screen in 10b
    say({ kind: 'link', id: 'L4', data: { path: '//evil.example/x' } });
    await tick(5);
    assert.deepEqual(pushed, ['/m/thread/t1', '/m/stream', '/browser'], 'phone screens where there are ones, the address itself where not');
    assert.deepEqual(
      answers().map((m) => [m.id, m.ok]),
      [['L1', true], ['L2', true], ['L3', true], ['L4', false]],
    );
  });

  await test('an outside link asks the app first; a new tab only when the app says no', async () => {
    const link = OutsideLink({ href: 'https://example.com/b', children: 'OPEN' });
    const yes = fakeEvent();
    link.props.onClick(yes);
    assert.equal(yes.defaultPrevented, true, 'the press is the app\'s, not a new tab');
    await tick(5);
    assert.deepEqual(sent.filter((m) => m.kind === 'open-outside').map((m) => m.data.href), ['https://example.com/b']);
    assert.deepEqual(opened, [], 'the app opened it: no tab');
    openAnswer = false;
    const no = fakeEvent();
    link.props.onClick(no);
    await tick(5);
    assert.deepEqual(opened, [['https://example.com/b', '_blank', 'noopener,noreferrer']], 'the app said no: the new tab, as on a browser');
    const ctrl = fakeEvent();
    ctrl.ctrlKey = true;
    link.props.onClick(ctrl);
    assert.equal(ctrl.defaultPrevented, false, 'a ctrl-press is left alone');
    openAnswer = true;
    opened.length = 0;
  });

  await test("OPEN on the SHARED sheet: debaser.site on its phone screen, another https site outside, javascript: nowhere", async () => {
    pushed.length = 0;
    const before = sent.filter((m) => m.kind === 'open-outside').length;
    hookups.openSharedLink('https://debaser.site/forum#thread-t2', (to) => pushed.push(to));
    hookups.openSharedLink('https://example.com/c', (to) => pushed.push(to));
    hookups.openSharedLink('javascript:alert(1)', (to) => pushed.push(to));
    hookups.openSharedLink('http://example.com/plain', (to) => pushed.push(to));
    await tick(5);
    assert.deepEqual(pushed, ['/m/thread/t2']);
    assert.deepEqual(sent.filter((m) => m.kind === 'open-outside').slice(before).map((m) => m.data.href), ['https://example.com/c']);
    assert.deepEqual(opened, []);
  });

  stop();
  await test('after the unsubscribe a link is refused (the app then loads it itself)', async () => {
    say({ kind: 'link', id: 'L5', data: { path: '/stream' } });
    await tick(5);
    const answer = sent.find((m) => m.kind === 'answer' && m.id === 'L5');
    assert.equal(answer.ok, false);
  });

  lines.forEach((line) => console.log(line));
  console.log(`check-phone-hookups-render: ${passed}/${passed + failed} passed`);
  process.exit(failed === 0 ? 0 : 1);
})();
