/*
 * KINO's remembered sound and subtitle languages (SPEC-language-picker.md; run by `npm run checks:web`, part of `npm run verify`):
 *   npx tsc app/lib/web/language-prefs.ts app/lib/web/embed-language.ts --outDir Temp/out-web-language-prefs --rootDir app --module commonjs --target es2022 --lib es2022,dom --skipLibCheck --esModuleInterop --moduleResolution node --resolveJsonModule
 *
 * - a subtitle choice made on one episode is there on the next, and after a reload
 * - OFF is remembered, and beats the automatic subtitles
 * - with no choice made, subtitles come on only for sound known to be in another language
 * - broken or refused storage gives the defaults and nothing throws
 * - the chosen language goes into VidSrc's address, on every episode, and into no other player's
 * - VidLink is listed first only when English subtitles are wanted
 */
const { join } = require('node:path');

const prefs = require(join(__dirname, '..', 'Temp', 'out-web-language-prefs', 'lib', 'web', 'language-prefs.js'));

// Failing until the last line says otherwise (an early end is a failure, never a silent pass).
process.exitCode = 1;
let passed = 0;
const same = (a, b, message) => {
  if (JSON.stringify(a) !== JSON.stringify(b)) {
    console.log(`FAIL ${message} (got ${JSON.stringify(a)})`);
    process.exit(1);
  }
  passed += 1;
};

const browser = () => {
  const held = new Map();
  return { held, getItem: (key) => held.get(key) ?? null, setItem: (key, value) => held.set(key, value) };
};

const kept = browser();
const first = prefs.readLanguagePrefs(() => kept);
same(first, { audio: 'en', subtitle: null, autoSubOnForeign: true }, 'a new viewer');
same(prefs.subtitleWanted(first, 'ja'), 'en', 'Japanese sound: English subtitles by themselves');
same(prefs.subtitleWanted(first, 'en-US'), null, 'English sound: none');
same(prefs.subtitleWanted(first, null), null, 'unknown sound: none');
same(prefs.subtitleWanted({ ...first, autoSubOnForeign: false }, 'ja'), null, 'automatic subtitles switched off');

prefs.rememberLanguagePrefs(() => kept, { subtitle: 'fr' });
// A later episode, and a reload: both are a fresh read of what the browser kept.
const later = prefs.readLanguagePrefs(() => kept);
same(prefs.subtitleWanted(later, 'ja'), 'fr', 'the chosen language on the next episode');
same(prefs.subtitleWanted(later, 'en'), 'fr', 'the chosen language whatever the sound');

prefs.rememberLanguagePrefs(() => kept, { subtitle: 'off' });
same(prefs.subtitleWanted(prefs.readLanguagePrefs(() => kept), 'ja'), null, 'OFF is remembered and beats the automatic ones');

prefs.rememberLanguagePrefs(() => kept, { audio: 'ja' });
same(prefs.readLanguagePrefs(() => kept), { audio: 'ja', subtitle: 'off', autoSubOnForeign: true }, 'one change leaves the rest');

same(prefs.parseLanguagePrefs('{"audio":"xx","subtitle":7'), prefs.DEFAULT_LANGUAGE_PREFS, 'cut-short storage');
same(prefs.parseLanguagePrefs('{"audio":"xx","subtitle":7,"autoSubOnForeign":"yes"}'), prefs.DEFAULT_LANGUAGE_PREFS, 'wrong kinds of value');

const refused = () => {
  throw new Error('SecurityError');
};
same(prefs.readLanguagePrefs(refused), prefs.DEFAULT_LANGUAGE_PREFS, 'storage refused on read');
same(prefs.rememberLanguagePrefs(refused, { subtitle: 'es' }).subtitle, 'es', 'storage refused on write');

const viewer = require(join(__dirname, '..', 'Temp', 'out-web-language-prefs', 'lib', 'web', 'embed-language.js'));
const french = { ...prefs.DEFAULT_LANGUAGE_PREFS, subtitle: 'fr' };
for (const episode of [2, 3]) {
  const address = `https://vidsrc.sh/embed/tv/12609/1/${episode}`;
  same(viewer.addressForViewer(address, french), `${address}?ds_lang=fr`, `VidSrc episode ${episode} in French`);
  same(viewer.addressForViewer(address, prefs.DEFAULT_LANGUAGE_PREFS), address, 'nothing chosen: the address as it was');
}
same(viewer.addressForViewer('https://vidlink.pro/tv/12609/1/2', french), 'https://vidlink.pro/tv/12609/1/2', 'VidLink takes no language');
same(viewer.addressForViewer('https://example.com/embed/movie/1', french), 'https://example.com/embed/movie/1', 'nobody else gets it');

same(viewer.vidlinkFirst(prefs.DEFAULT_LANGUAGE_PREFS, 'ja'), true, 'Japanese sound: VidLink first');
same(viewer.vidlinkFirst(prefs.DEFAULT_LANGUAGE_PREFS, 'en'), false, 'English sound, nothing chosen: the usual order');
same(viewer.vidlinkFirst({ ...french, subtitle: 'en' }, null), true, 'English chosen: VidLink first');
same(viewer.vidlinkFirst(french, 'ja'), false, 'French chosen: VidSrc stays first');

console.log(`PASS check-web-language-prefs: ${passed} checks`);
process.exitCode = 0;
