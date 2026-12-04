/*
 * The page's half of the bridge to DEBASER's Android app (R1201-21, docs/android/BRIDGE.md and HOOKUP.md):
 * every message the app may send is checked as if a stranger wrote it, the browser path does nothing, and the
 * player is paced to the app's own limits.
 *   npx tsc app/lib/shell/bridge.ts --rootDir app --outDir Temp/shell-bridge-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop
 *   node Temp/check-shell-bridge.cjs
 */
const assert = require('node:assert/strict');
const path = require('node:path');

const FILE = path.join(__dirname, 'shell-bridge-out', 'lib', 'shell', 'bridge.js');
function fresh(win) {
  global.window = win;
  for (const k of Object.keys(require.cache)) if (k.includes('shell-bridge-out')) delete require.cache[k];
  return require(FILE);
}
const tick = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const msg = (o) => JSON.stringify({ v: 1, ...o });

(async () => {
  /* The readers --------------------------------------------------------------------------------------------------- */
  const b = fresh(undefined);
  assert.equal(b.readEnvelope('not json {'), null, 'not JSON is dropped');
  assert.equal(b.readEnvelope('[1,2]'), null, 'an array is dropped');
  assert.equal(b.readEnvelope(12), null, 'not text is dropped');
  assert.equal(b.readEnvelope(msg({ kind: 'key' }).padEnd(16_001, ' ')), null, 'over 16,000 characters is dropped');
  assert.equal(b.readEnvelope(JSON.stringify({ v: 2, kind: 'key' })), null, 'another version is dropped');
  assert.equal(b.readEnvelope(msg({ kind: 'x'.repeat(41) })), null, 'a kind over 40 characters is dropped');
  assert.equal(b.readEnvelope(msg({ kind: 'key', id: 5 })), null, 'an id that is not text is dropped');
  assert.equal(b.readEnvelope(msg({ kind: 'key', id: 'a1' })).id, 'a1');

  assert.deepEqual(b.readKey({ do: 'pause' }), { do: 'pause' });
  assert.deepEqual(b.readKey({ do: 'seek', seconds: 12.5 }), { do: 'seek', seconds: 12.5 });
  assert.equal(b.readKey({ do: 'seek' }), null, 'seek must say where');
  assert.equal(b.readKey({ do: 'seek', seconds: -1 }), null, 'seek before the start is refused');
  assert.equal(b.readKey({ do: 'seek', seconds: 360_001 }), null, 'seek past 100 hours is refused');
  assert.equal(b.readKey({ do: 'explode' }), null, 'an unknown key is refused');

  assert.equal(b.readLink({ path: '/m' }), '/m');
  assert.equal(b.readLink({ path: '/forum?arcade=1#x' }), '/forum?arcade=1#x');
  assert.equal(b.readLink({ path: '//evil.example/x' }), null, 'two slashes (another site) are refused');
  assert.equal(b.readLink({ path: 'https://evil.example/' }), null, 'a whole address is refused');
  assert.equal(b.readLink({ path: '/\\evil.example' }), null, 'a backslash trick is refused');
  assert.equal(b.readLink({ path: '/a\nb' }), null, 'a control character is refused');
  assert.equal(b.readLink({ path: 5 }), null);

  assert.deepEqual(b.readShared({ title: 'T', text: 'x', href: 'https://example.com/a' }), { title: 'T', text: 'x', href: 'https://example.com/a' });
  assert.equal(b.readShared({ text: 'x', href: 'javascript:alert(1)' }).href, '', 'a javascript link is dropped, the text kept');
  assert.equal(b.readShared({ text: 'x', href: 'http://example.com/' }).href, '', 'an http link is dropped');
  assert.equal(b.readShared({ text: 'y'.repeat(5000) }).text.length, 4000, 'text cut to 4,000');
  assert.equal(b.readShared({ title: 5, text: {} }), null, 'nothing usable is nothing');

  assert.deepEqual(b.readState({ visible: false, online: true }), { visible: false, online: true });
  assert.equal(b.readState({ visible: 'no', online: true }), null);

  const p = b.playingData({ title: 'S', by: 'B', seconds: -3, length: Number.NaN, playing: true, can: ['next', 'seek', 'jump'] });
  assert.deepEqual(p, { title: 'S', by: 'B', seconds: 0, length: null, playing: true, can: ['next'] }, 'cleaned to what the app accepts; no seek without a length');
  assert.equal(b.playingData(null), null);

  const song = { title: 'S', by: 'B', seconds: 10, length: 180, playing: true, can: [] };
  assert.equal(b.playingPlan(null, song, 0), 'now', 'the first one goes at once');
  assert.equal(b.playingPlan({ data: song, at: 0 }, { ...song, seconds: 11 }, 1000), 'skip', 'the clock running on is not news');
  assert.equal(b.playingPlan({ data: song, at: 0 }, { ...song, seconds: 15 }, 5000), 'now', 'the time every 5 s');
  assert.equal(b.playingPlan({ data: song, at: 0 }, { ...song, playing: false }, 1000), 'now', 'a pause goes at once');
  assert.equal(b.playingPlan({ data: song, at: 0 }, { ...song, playing: false }, 100), 'later', 'never closer than 250 ms');
  assert.equal(b.playingPlan({ data: song, at: 0 }, { ...song, seconds: 90 }, 1000), 'now', 'a jump (a seek) goes at once');
  assert.equal(b.playingPlan({ data: song, at: 0 }, null, 1000), 'now', 'nothing loaded goes at once');

  /* A browser: nothing happens ------------------------------------------------------------------------------------ */
  const plain = fresh({});
  plain.startShell();
  assert.equal(plain.isInShell(), false, 'a browser is not the app');
  assert.equal(await plain.shareOut({ title: 't', text: 'x', href: '' }), false, 'share-out says no at once on a browser');
  assert.equal(await plain.openOutside('https://example.com/'), false);
  plain.tellPlaying(song);
  plain.haptic('tick');
  assert.equal(typeof plain.onShellKey(() => {}), 'function');
  const server = fresh(undefined);
  server.startShell();
  assert.equal(server.isInShell(), false, 'the server is not the app');

  /* Inside the app ------------------------------------------------------------------------------------------------ */
  const sent = [];
  const app = {
    onmessage: null,
    postMessage(text) {
      const m = JSON.parse(text);
      sent.push(m);
      if (m.kind === 'hello') setTimeout(() => say({ kind: 'answer', id: m.id, ok: true, data: { shell: '0.1.0', can: ['hello', 'playing', 'share-out', 'open-outside', 'haptic'] } }), 0);
      if (m.kind === 'share-out' || m.kind === 'open-outside' || m.kind === 'playing') setTimeout(() => say({ kind: 'answer', id: m.id, ok: true }), 0);
    },
  };
  const say = (o) => app.onmessage({ data: msg(o) });
  const s = fresh({ debaserShell: app });
  let changes = 0;
  s.onShellChange(() => (changes += 1));
  assert.equal(sent[0].kind, 'hello', 'the page says hello first');
  await tick(5);
  assert.equal(s.isInShell(), true, 'inside the app once hello is answered');
  assert.ok(changes >= 1, 'hooks are told');

  const keys = [];
  s.onShellKey((k) => keys.push(k));
  say({ kind: 'key', data: { do: 'pause' } });
  say({ kind: 'key', data: { do: 'explode' } });
  say({ kind: 'key', data: { do: 'seek' } });
  assert.deepEqual(keys, [{ do: 'pause' }], 'only a real key reaches the player');

  const answers = () => sent.filter((m) => m.kind === 'answer');
  say({ kind: 'link', id: 'L1', data: { path: '/m' } });
  assert.deepEqual(answers().at(-1), { v: 1, kind: 'answer', id: 'L1', ok: false, why: 'refused' }, 'no listener yet: no, so the app loads it itself');
  const went = [];
  s.onShellLink((pth) => went.push(pth));
  say({ kind: 'link', id: 'L2', data: { path: '/m/media' } });
  say({ kind: 'link', id: 'L3', data: { path: '//evil.example/' } });
  assert.deepEqual(went, ['/m/media'], 'only a site address moves the page');
  assert.equal(answers().find((a) => a.id === 'L2').ok, true);
  assert.equal(answers().find((a) => a.id === 'L3').ok, false);

  say({ kind: 'back', id: 'B1' });
  assert.deepEqual(answers().at(-1), { v: 1, kind: 'answer', id: 'B1', ok: false, why: 'refused' }, 'back is left to history');
  say({ kind: 'make-tea', id: 'U1' });
  assert.equal(answers().at(-1).why, 'unsupported', 'an unknown kind is unsupported, never a crash');
  const before = sent.length;
  app.onmessage({ data: 'rubbish {' });
  app.onmessage({ data: JSON.stringify({ v: 1, kind: 'back', id: 9 }) });
  assert.equal(sent.length, before, 'a dropped message gets no answer');

  say({ kind: 'shared-in', data: { title: 'A', text: 'look', href: 'javascript:alert(1)' } });
  const got = [];
  s.onSharedIn((x) => got.push(x));
  assert.deepEqual(got, [{ title: 'A', text: 'look', href: '' }], 'a share held for the first listener, its bad link dropped');

  say({ kind: 'state', data: { visible: false, online: true } });
  assert.deepEqual(s.shellState(), { visible: false, online: true });

  assert.equal(await s.shareOut({ title: 't', text: 'x', href: 'javascript:alert(1)' }), true);
  assert.equal(sent.filter((m) => m.kind === 'share-out').at(-1).data.href, '', 'a bad link is never sent out');
  assert.equal(await s.openOutside('http://example.com/'), false, 'http is refused before asking');
  assert.equal(await s.openOutside('https://example.com/'), true);

  s.tellPlaying(song);
  s.tellPlaying({ ...song, seconds: 10.1 });
  assert.equal(sent.filter((m) => m.kind === 'playing').length, 1, 'the clock alone is not sent again');
  s.tellPlaying({ ...song, playing: false });
  assert.equal(sent.filter((m) => m.kind === 'playing').length, 1, 'a pause within 250 ms waits');
  await tick(300);
  const plays = sent.filter((m) => m.kind === 'playing');
  assert.equal(plays.length, 2, 'then it goes');
  assert.equal(plays[1].data.playing, false, 'and it is the newest');

  /* The Google account sheet (SIGN-IN.md) ------------------------------------------------------------------------- */
  const jwt = 'eyJhbGc.eyJzdWIi-_.c2ln';
  assert.equal(b.readProof({ token: jwt }), jwt);
  assert.equal(b.readProof({ token: 'a.b' }), null, 'two parts is not a token');
  assert.equal(b.readProof({ token: 'a.b".c' }), null, 'a quote is not a token');
  assert.equal(b.readProof({ token: `a.${'b'.repeat(8000)}.c` }), null, 'over 8,000 characters is refused');
  assert.equal(b.readProof({ token: 5 }), null);
  assert.match(b.proofError('cancelled'), /CANCELLED/);
  assert.match(b.proofError('whatever'), /DID NOT WORK/, 'an unknown reason reads as a plain failure');

  assert.equal(await plain.googleSignInProof(), null, 'a browser: null, so the usual trip to Google happens');
  assert.equal(await s.googleSignInProof(), null, 'an app that does not offer the sheet: null too');

  const asked = [];
  let reply = (m) => ({ kind: 'answer', id: m.id, ok: true, data: { token: jwt } });
  const gApp = {
    onmessage: null,
    postMessage(text) {
      const m = JSON.parse(text);
      asked.push(m);
      if (m.kind === 'hello') setTimeout(() => gSay({ kind: 'answer', id: m.id, ok: true, data: { can: ['hello', 'google-proof', 'google-forget'] } }), 0);
      if (m.kind === 'google-proof') setTimeout(() => gSay(reply(m)), 0);
      if (m.kind === 'google-forget') setTimeout(() => gSay({ kind: 'answer', id: m.id, ok: true }), 0);
    },
  };
  const gSay = (o) => gApp.onmessage({ data: msg(o) });
  const g = fresh({ debaserShell: gApp });
  // No startShell first: the press is the page's first word to the app, and must still reach the sheet.
  const proof = await g.googleSignInProof();
  const sentNonce = asked.find((m) => m.kind === 'google-proof').data.nonce;
  assert.equal(proof.token, jwt, 'the token comes back');
  assert.match(proof.nonce, /^[0-9a-f]{64}$/, 'the plain code is 32 random bytes as hex');
  assert.match(sentNonce, /^[0-9a-f]{64}$/, 'the app is sent 64 hex characters');
  const crypto = require('node:crypto');
  assert.equal(sentNonce, crypto.createHash('sha256').update(proof.nonce).digest('hex'), 'the app only ever sees the SHA-256 of the plain code');
  assert.notEqual(sentNonce, proof.nonce, 'and never the plain code itself');
  const again = await g.googleSignInProof();
  assert.notEqual(again.nonce, proof.nonce, 'a fresh code every time');
  reply = (m) => ({ kind: 'answer', id: m.id, ok: false, why: 'cancelled' });
  assert.deepEqual(await g.googleSignInProof(), { error: b.proofError('cancelled') }, 'a cancel reads as a cancel');
  reply = (m) => ({ kind: 'answer', id: m.id, ok: true, data: { token: 'not a token' } });
  assert.deepEqual(await g.googleSignInProof(), { error: b.proofError(null) }, 'a malformed token is never handed on');

  // Signing out: the app is told to forget the last account picked; a browser and an app without the sheet are not.
  assert.equal(await plain.forgetGoogle(), false, 'a browser: nothing is sent');
  const sBefore = sent.length;
  assert.equal(await s.forgetGoogle(), false, 'an app without the sheet: nothing is sent');
  assert.equal(sent.slice(sBefore).some((m) => m.kind === 'google-forget'), false, 'not even asked');
  assert.equal(await g.forgetGoogle(), true, 'an app with the sheet answers yes');
  const forget = asked.filter((m) => m.kind === 'google-forget');
  assert.equal(forget.length, 1, 'one google-forget per sign-out');
  assert.equal(forget[0].data, undefined, 'and it carries nothing');

  /* The person's theme (BRIDGE.md section 13) --------------------------------------------------------------------- */
  assert.equal(b.readThemeId('sherbet-night'), 'sherbet-night');
  assert.equal(b.readThemeId('Sherbet'), null, 'capitals are not a theme id');
  assert.equal(b.readThemeId('a'.repeat(41)), null, 'over 40 characters is refused');
  assert.equal(b.readThemeId('x;color:red'), null, 'nothing but a-z, 0-9 and "-"');
  assert.equal(b.readThemeId(''), null);
  assert.equal(b.readThemeId(5), null);

  // A pretend <html> and attribute watcher: the theme system writes data-theme, the watcher hears it.
  const watchers = [];
  const html = { dataset: { theme: 'default' } };
  global.document = { documentElement: html };
  global.MutationObserver = class {
    constructor(run) { this.run = run; }
    observe(el, opts) { watchers.push({ el, opts, run: this.run }); }
  };
  const setTheme = (id) => { html.dataset.theme = id; for (const w of watchers) w.run(); };

  // The older pretend app above (no `theme` in its can) is never told, and no watcher is made for it.
  assert.equal(sent.some((m) => m.kind === 'theme'), false, 'an app that does not offer it hears nothing');

  const told = [];
  let themeReply = (m) => ({ kind: 'answer', id: m.id, ok: true });
  const tApp = {
    onmessage: null,
    postMessage(text) {
      const m = JSON.parse(text);
      if (m.kind === 'hello') setTimeout(() => tSay({ kind: 'answer', id: m.id, ok: true, data: { can: ['hello', 'theme'] } }), 0);
      if (m.kind === 'theme') {
        told.push(m.data);
        const r = themeReply(m);
        if (r) setTimeout(() => tSay(r), 0);
      }
    },
  };
  const tSay = (o) => tApp.onmessage({ data: msg(o) });
  const t = fresh({ debaserShell: tApp });
  t.startShell();
  assert.deepEqual(told, [], 'nothing before the app has answered hello');
  await tick(5);
  assert.deepEqual(told, [{ id: 'default' }], 'after hello: the theme on the page now, by id only');
  assert.equal(watchers.length, 1, 'one watcher');
  assert.deepEqual(watchers[0].opts, { attributes: true, attributeFilter: ['data-theme'] }, 'on data-theme alone');
  setTheme('sherbet-night');
  setTheme('sherbet-night');
  assert.deepEqual(told.at(-1), { id: 'sherbet-night' }, 'a change is sent');
  assert.equal(told.length, 2, 'the same id twice is sent once');
  setTheme('Not An Id');
  assert.equal(told.length, 2, 'a malformed id is never sent');
  themeReply = (m) => ({ kind: 'answer', id: m.id, ok: false, why: 'busy' });
  setTheme('clementine');
  await tick(5);
  themeReply = (m) => ({ kind: 'answer', id: m.id, ok: true });
  await tick(650);
  assert.deepEqual(told.slice(-2), [{ id: 'clementine' }, { id: 'clementine' }], 'answered busy: sent again a moment later');
  // No answer in time (the app slow): sent again, so the app does not keep the old theme (Claude review 20261202T095530Z).
  themeReply = () => null;
  setTheme('mint');
  await tick(5);
  themeReply = (m) => ({ kind: 'answer', id: m.id, ok: true });
  await tick(1400);
  assert.deepEqual(told.slice(-2), [{ id: 'mint' }, { id: 'mint' }], 'no answer: sent again a moment later');
  // An app that never answers is asked at most twice more, then left alone until the theme changes.
  themeReply = () => null;
  setTheme('rose');
  await tick(4500);
  assert.equal(told.filter((m) => m.id === 'rose').length, 3, 'a silent app: the first send and two more, then no more');
  themeReply = (m) => ({ kind: 'answer', id: m.id, ok: true });
  for (const m of told) assert.deepEqual(Object.keys(m), ['id'], 'never a colour, only the id');

  /* A file the page made (BRIDGE.md section 14) ------------------------------------------------------------------- */
  const saveApp = (canList, saveAnswer = null) => {
    const heard = [];
    const app = {
      onmessage: null,
      postMessage(m) {
        if (typeof m !== 'string') { heard.push({ bytes: m }); return; }
        const e = JSON.parse(m);
        heard.push(e);
        if (e.kind === 'hello') setTimeout(() => app.onmessage({ data: msg({ kind: 'answer', id: e.id, ok: true, data: { can: canList } }) }), 0);
        if (e.kind === 'save-file' && saveAnswer !== null) setTimeout(() => app.onmessage({ data: msg({ kind: 'answer', id: e.id, ...saveAnswer }) }), 0);
      },
    };
    return { app, heard };
  };
  const madeFile = new Blob([new Uint8Array([77, 84, 104, 100, 0, 0])], { type: 'audio/midi' });
  assert.equal(fresh({}).saveInApp(madeFile, 'debaser-beatbox.mid'), false, 'a browser: false at once, the caller keeps its link');
  const old = saveApp(['hello', 'theme']);
  const oldB = fresh({ debaserShell: old.app });
  oldB.startShell();
  await tick(5);
  assert.equal(oldB.saveInApp(madeFile, 'debaser-beatbox.mid'), false, 'an app without save-file: false, the caller keeps its link');
  await tick(5);
  assert.equal(old.heard.some((m) => m.kind === 'save-file' || m.bytes), false, 'an older app hears nothing of it');
  const sv = saveApp(['hello', 'save-file']);
  const svB = fresh({ debaserShell: sv.app });
  assert.equal(svB.saveInApp(madeFile, 'x.mid'), false, 'saveBefore hello is answered: false');
  svB.startShell();
  await tick(5);
  assert.equal(svB.saveInApp(madeFile, 'debaser-beatbox.mid'), true, 'an app with save-file: true, the caller does nothing more');
  await tick(5);
  const at = sv.heard.findIndex((m) => m.kind === 'save-file');
  assert.ok(at >= 0, 'the file is announced');
  assert.deepEqual(sv.heard[at].data, { name: 'debaser-beatbox.mid', type: 'audio/midi', size: 6 }, 'name, type and size only');
  assert.ok(sv.heard[at + 1] && sv.heard[at + 1].bytes instanceof ArrayBuffer, 'its bytes come right after, as one binary message');
  assert.deepEqual([...new Uint8Array(sv.heard[at + 1].bytes)], [77, 84, 104, 100, 0, 0], 'the bytes are the file');
  assert.equal(svB.saveInApp(new Blob([]), 'empty.txt'), false, 'an empty file: false');
  assert.equal(svB.saveInApp({ size: 32 * 1024 * 1024 + 1, type: '', arrayBuffer: async () => new ArrayBuffer(0) }, 'big.zip'), false, 'past 32 MiB: false');
  const saveBefore = sv.heard.length;
  svB.saveInApp(new Blob(['x'], { type: 'text/html; charset=utf-8' }), 'n'.repeat(250));
  await tick(5);
  const odd = sv.heard.slice(saveBefore).find((m) => m.kind === 'save-file');
  assert.equal(odd.data.type, 'application/octet-stream', 'a type with extra parts goes as a plain stream of bytes');
  assert.equal(odd.data.name.length, 200, 'the name is cut to 200');
  // The answer, for a caller that reports the save itself (ANIMATE's FILE SAVED): the app's own word, never a guess.
  assert.equal(fresh({}).saveInAppAnswer(madeFile, 'a.zip'), null, 'saveInAppAnswer on a browser: null at once, the caller keeps its link');
  const yes = saveApp(['hello', 'save-file'], { ok: true });
  const yesB = fresh({ debaserShell: yes.app });
  yesB.startShell();
  await tick(5);
  assert.equal(await yesB.saveInAppAnswer(madeFile, 'a.zip'), true, 'the app says written: true');
  const no = saveApp(['hello', 'save-file'], { ok: false, why: 'busy' });
  const noB = fresh({ debaserShell: no.app });
  noB.startShell();
  await tick(5);
  assert.equal(await noB.saveInAppAnswer(madeFile, 'a.zip'), false, 'the app refuses (busy): false, so FILE SAVED is not said');
  const unreadable = { size: 10, type: 'application/zip', arrayBuffer: async () => { throw new Error('gone'); } };
  assert.equal(await noB.saveInAppAnswer(unreadable, 'a.zip'), false, 'a file that cannot be read: false, nothing thrown');
  assert.equal(noB.saveInApp(unreadable, 'a.zip'), true, 'saveInApp still hands it over and says nothing more');
  await tick(5);

  // A browser with the same <html>: no app, so no watcher and nothing sent.
  watchers.length = 0;
  const plainT = fresh({});
  plainT.startShell();
  await tick(5);
  assert.equal(watchers.length, 0, 'a browser makes no watcher');
  delete global.document;
  delete global.MutationObserver;

  console.log('check-shell-bridge: all passed');
  // The sheet's two-minute wait timers would otherwise keep this program open after every answer has come.
  process.exit(0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
