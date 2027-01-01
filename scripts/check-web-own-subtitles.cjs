/*
 * A viewer's own subtitle file over a KINO player (SPEC-language-picker.md; run by `npm run checks:web`, part of `npm run verify`):
 *   npx tsc app/lib/watch/own-subtitles.ts --outDir Temp/out-web-own-subtitles --rootDir app --module commonjs --target es2022 --lib es2022,dom --skipLibCheck --esModuleInterop --moduleResolution node
 *
 * - .srt and .vtt are read, their tags taken off; a file that is neither gives nothing
 * - an old Western code page file keeps its accents
 * - the words for a moment, two at once, and silence
 * - VidSrc's and VidLink's addresses of one episode are one film
 * - between a playing player's words the place runs on a little; a paused one holds
 * - only a few films keep their file, the newest first; broken storage throws nothing
 */
const { join } = require('node:path');

const subs = require(join(__dirname, '..', 'Temp', 'out-web-own-subtitles', 'lib', 'watch', 'own-subtitles.js'));

let passed = 0;
let failed = 0;
function check(condition, name) {
  if (condition) passed += 1;
  else {
    failed += 1;
    console.error(`FAIL ${name}`);
  }
}

const srt = '1\r\n00:00:01,000 --> 00:00:03,500\r\n<i>HELLO</i> &amp; {\\an8}WELCOME\r\nSECOND LINE\r\n\r\n2\r\n01:00:00,000 --> 01:00:02,000\r\nAN HOUR IN\r\n';
const vtt = 'WEBVTT\n\nNOTE made by hand\n\nlater\n00:05.000 --> 00:07.000 line:80%\n<v Ann>Later words\n\n00:01.000 --> 00:06.000\nFirst words\n';

const read = subs.parseCues(srt);
check(read.length === 2 && read[0].start === 1 && read[0].end === 3.5, 'srt times are read');
check(read[0]?.text === 'HELLO & WELCOME\nSECOND LINE', 'srt tags come off, two lines stay two');
check(read[1]?.start === 3600, 'hours are read');
const web = subs.parseCues(vtt);
check(web.length === 2 && web[0].text === 'First words' && web[1].start === 5, 'vtt without hours is read, in time order');
check(web[1]?.text === 'Later words', 'a vtt voice tag comes off');
check(subs.parseCues('<html>not subtitles</html>').length === 0, 'another file gives nothing');

check(subs.wordsAt(web, 0.5) === '', 'silence before');
check(subs.wordsAt(web, 2) === 'First words', 'the words of the moment');
check(subs.wordsAt(web, 5.5) === 'First words\nLater words', 'two at once are said together');
check(subs.wordsAt(web, 7) === '', 'silence after');

check(subs.decodeSubtitles(new Uint8Array([0x63, 0x61, 0x66, 0xe9])) === 'café', 'a Western code page file keeps its accents');
check(subs.decodeSubtitles(new TextEncoder().encode('café ☂')) === 'café ☂', 'utf-8 is read as utf-8');
check(subs.decodeSubtitles(new Uint8Array([0xff, 0xfe, 0x41, 0x00])) === 'A', 'utf-16 is read by its mark');

check(subs.isSubtitleName('a.SRT') && subs.isSubtitleName('a.en.vtt') && !subs.isSubtitleName('a.ass') && !subs.isSubtitleName('srt'), 'only .srt and .vtt');

check(subs.filmOfAddress('https://vidsrc.sh/embed/tv/1399/1/2?ds_lang=fr') === 'tv/1399/1/2', 'VidSrc episode');
check(subs.filmOfAddress('https://vidlink.pro/tv/1399/1/2') === 'tv/1399/1/2', 'VidLink says the same episode');
check(subs.filmOfAddress('https://vidlink.pro/movie/603') === 'movie/603', 'a film');
check(subs.filmOfAddress('https://example.com/') === null && subs.filmOfAddress('nonsense') === null, 'no film in another address');

let heard = subs.hear(null, 10, 1000);
check(subs.placeNow(heard, 2000) === 10, 'one word alone does not run');
heard = subs.hear(heard, 11, 2000);
check(subs.placeNow(heard, 2500) === 11.5, 'a playing one runs on');
check(subs.placeNow(heard, 60000) === 12.5, 'but only a little');
check(subs.placeNow(subs.hear(heard, 11, 3000), 4000) === 11, 'the same time again is a pause');

const box = new Map();
const store = () => ({ getItem: (key) => box.get(key) ?? null, setItem: (key, value) => box.set(key, value) });
for (let n = 1; n <= 7; n += 1) subs.keep(store, `movie/${n}`, { id: `movie/${n}`, name: `${n}.srt`, offset: 0, cues: web });
check(subs.keptFor(store, 'movie/7')?.name === '7.srt', 'the newest is kept');
check(subs.keptFor(store, 'movie/2') === null && subs.keptFor(store, 'movie/3') !== null, 'five are kept');
subs.keep(store, 'movie/7', null);
check(subs.keptFor(store, 'movie/7') === null && subs.keptFor(store, 'movie/6') !== null, 'OFF forgets that one alone');
box.set(subs.OWN_SUBTITLES_KEY, '{broken');
check(subs.keptFor(store, 'movie/6') === null, 'broken storage gives nothing');
const refused = () => {
  throw new Error('blocked');
};
let threw = false;
try {
  subs.keptFor(refused, 'movie/1');
  subs.keep(refused, 'movie/1', { id: 'movie/1', name: 'a.srt', offset: 0, cues: [] });
} catch {
  threw = true;
}
check(!threw, 'a refused store throws nothing');

console.log(`${failed === 0 ? 'PASS' : 'FAIL'} check-web-own-subtitles: ${passed} ok, ${failed} failed`);
process.exitCode = failed === 0 ? 0 : 1;
