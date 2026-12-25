/*
 * THE HOVER PREVIEW of the MEDIA window's cards (R1205-10 stage 1, SPEC-media-window.md; Luke, 2026-12-05: "when hovering a
 * video it can follow the design themes of the site and expand a bit and even autoplay", and his answers "All, no switch" and
 * "Whole card, YouTube-style"): which item previews and with what muted address, when nothing grows or previews, the Archive's
 * file, and one card at a time. In a browser: scripts/drive-media-window.cjs steps 3 and 10.
 *   npx tsc app/lib/web/hover-preview.ts --rootDir app --outDir Temp/hover-preview-out --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop --strictNullChecks
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8').replace(/\r\n/g, '\n');
const P = require('./hover-preview-out/lib/web/hover-preview.js');

const item = (platform, kind = 'video', externalId = 'x1') => ({ platform, kind, externalId });
const params = (preview) => (preview.kind === 'frame' ? new URL(preview.src).searchParams : null);

// 1. The rest and the longest play.
assert.equal(P.PREVIEW_REST_MS, 600, 'a 0.6 s rest before anything grows or plays (SPEC)');
assert.equal(P.PREVIEW_LONGEST_MS, 30000, 'a preview plays 30 s at most');

// 2. YouTube: its own nocookie player, muted, starting by itself, bare; the row's address otherwise as it was.
const yt = P.previewFor(item('youtube'), 'https://www.youtube-nocookie.com/embed/abcdefghijk?start=5', 'debaser.site');
assert.equal(yt.kind, 'frame');
assert.equal(new URL(yt.src).hostname, 'www.youtube-nocookie.com', 'the row\'s own checked embed, never a new host');
assert.equal(new URL(yt.src).pathname, '/embed/abcdefghijk');
const y = params(yt);
for (const [name, value] of [['autoplay', '1'], ['mute', '1'], ['controls', '0'], ['playsinline', '1'], ['fs', '0'], ['disablekb', '1']]) assert.equal(y.get(name), value, `YouTube ${name}=${value}`);
assert.equal(y.get('start'), '5', 'what the row\'s address already said is kept');
// A row whose address said mute=0 or autoplay=0 is still muted and starts: set, never added twice.
const forced = params(P.previewFor(item('youtube'), 'https://www.youtube-nocookie.com/embed/abcdefghijk?mute=0&autoplay=0', 'debaser.site'));
assert.deepEqual(forced.getAll('mute'), ['1'], 'mute set, not added beside a 0');
assert.deepEqual(forced.getAll('autoplay'), ['1']);

// 3. PeerTube, Vimeo and Twitch: each platform's own words for muted.
const pt = params(P.previewFor(item('peertube'), 'https://tilvids.com/videos/embed/1234-abcd', 'debaser.site'));
assert.equal(pt.get('muted'), '1', 'PeerTube muted=1');
assert.equal(pt.get('autoplay'), '1');
assert.equal(pt.get('controls'), '0');
assert.equal(pt.get('p2p'), '0', 'no peer-to-peer for a throwaway preview');
const vm = params(P.previewFor(item('vimeo'), 'https://player.vimeo.com/video/76979871', 'debaser.site'));
assert.equal(vm.get('muted'), '1', 'Vimeo muted=1');
assert.equal(vm.get('background'), '1', 'Vimeo background mode (muted, bare)');
const tw = params(P.previewFor(item('twitch'), 'https://player.twitch.tv/?channel=somebody', 'localhost'));
assert.equal(tw.get('muted'), 'true', 'Twitch muted=true');
assert.equal(tw.get('autoplay'), 'true');
assert.equal(tw.get('parent'), 'localhost', 'Twitch is told the page\'s own host (its rule)');
assert.equal(params(P.previewFor(item('twitch'), 'https://player.twitch.tv/?channel=somebody', '')).get('parent'), 'debaser.site', 'with the site\'s own name when none is known');

// 4. What never previews: anything but a video, a missing or bad address, a platform without a muted player.
assert.equal(P.previewFor(item('youtube', 'audio'), 'https://www.youtube-nocookie.com/embed/abcdefghijk', 'x').kind, 'none', 'a sound: no preview (muted it is nothing)');
assert.equal(P.previewFor(item('openverse', 'image'), null, 'x').kind, 'none', 'a picture: nothing to play');
assert.equal(P.previewFor(item('books', 'text'), null, 'x').kind, 'none', 'a book: nothing to play');
assert.equal(P.previewFor(item('youtube'), null, 'x').kind, 'none', 'no checked address: the still stays');
assert.equal(P.previewFor(item('youtube'), 'not a url', 'x').kind, 'none');
assert.equal(P.previewFor(item('youtube'), 'http://www.youtube-nocookie.com/embed/abcdefghijk', 'x').kind, 'none', 'only https');
assert.equal(P.previewFor(item('podcast', 'video'), 'https://example.com/a.mp4', 'x').kind, 'none', 'a platform with no muted player of its own');
assert.ok(!P.FRAME_PREVIEW_PLATFORMS.includes('internet_archive'), 'the Archive\'s embed page is not used (its own controls, no mute word)');

// 5. The Archive: its first video file, played muted in a plain <video>, found through the site's own series route.
assert.deepEqual(P.previewFor(item('internet_archive', 'video', 'night_of_the_living_dead'), 'https://archive.org/embed/night_of_the_living_dead', 'x'), { kind: 'archive', id: 'night_of_the_living_dead' });
assert.equal(P.previewFor(item('internet_archive', 'video', '../etc/passwd'), null, 'x').kind, 'none', 'an id that is not an Archive id: none');
assert.equal(P.previewFor(item('internet_archive', 'audio', 'some_tape'), null, 'x').kind, 'none', 'an Archive sound: none');
assert.equal(
  P.archivePreviewFile([
    { kind: 'youtube', url: 'https://www.youtube.com/watch?v=x' },
    { kind: 'file', url: 'https://archive.org/download/a/a.srt' },
    { kind: 'file', url: 'https://archive.org/download/a/a.mp4' },
    { kind: 'file', url: 'https://archive.org/download/a/b.webm' },
  ]),
  'https://archive.org/download/a/a.mp4',
  'the first video file of its own',
);
assert.equal(P.archivePreviewFile([{ kind: 'file', url: 'https://evil.example/a.mp4' }]), null, 'only archive.org');
assert.equal(P.archivePreviewFile([{ kind: 'file', url: 'http://archive.org/download/a/a.mp4' }]), null, 'only https');
assert.equal(P.archivePreviewFile([]), null);

// 6. When nothing grows or previews (Luke's answer 1: no switch; reduced motion, save-data and touch get none).
const all = { reducedMotion: false, saveData: false, canHover: true };
assert.equal(P.growAllowed(all), true);
assert.equal(P.previewAllowed(all), true, 'a mouse, motion on, no data saving: grow and preview');
assert.equal(P.growAllowed({ ...all, reducedMotion: true }), false, 'reduced motion: no grow');
assert.equal(P.previewAllowed({ ...all, reducedMotion: true }), false, 'reduced motion: no preview');
assert.equal(P.previewAllowed({ ...all, saveData: true }), false, 'save-data: no preview');
assert.equal(P.growAllowed({ ...all, saveData: true }), true, 'save-data still grows (it costs nothing)');
assert.equal(P.previewAllowed({ ...all, canHover: false }), false, 'touch: no preview');

// 7. One card at a time: the newest rest takes it, leaving gives it up, a card that no longer has it can't take it away.
let told = 0;
const stop = P.subscribeToResting(() => (told += 1));
assert.equal(P.restingCard(), null, 'nothing resting at first');
assert.equal(P.restingCardOnServer(), null);
P.restOn('a');
assert.equal(P.restingCard(), 'a');
P.restOn('b');
assert.equal(P.restingCard(), 'b', 'a new rest moves it: one at a time');
P.leaveCard('a');
assert.equal(P.restingCard(), 'b', 'a card that lost it leaving does not take it from the new one');
P.leaveCard('b');
assert.equal(P.restingCard(), null, 'leaving gives it up at once');
P.restOn('c');
P.restOn('c');
assert.equal(told, 4, 'told once per change, not for a rest on the card that already has it');
stop();

// 8. Wired as built: the preview frame never takes the pointer or the focus, keeps the platform's referrer rule, and the card
// asks for it only while it is the resting one and the reader allows it.
const frame = read('app/components/HoverPreview.tsx');
assert.match(frame, /pointer-events-none/, 'the preview never takes the pointer (the card\'s press stays under it)');
assert.match(frame, /tabIndex=\{-1\}/, 'nor the focus');
assert.match(frame, /aria-hidden="true"/, 'and is hidden from screen readers');
assert.match(frame, /sandbox="allow-scripts allow-same-origin"/, 'the page\'s own sandbox for a platform player');
assert.match(frame, /\bmuted\b/, 'an Archive file plays muted');
const card = read('app/components/MediaGridCard.tsx');
assert.match(card, /const grown = canGrow && resting === item\.id/, 'only the resting card grows');
assert.match(card, /grown && canPreview \? previewFor\(/, 'and previews only while grown, and only where allowed');
assert.match(card, /event\.pointerType === 'mouse' && startRest\(\)/, 'a finger never starts the rest');

// 9. None while a video plays (stage 6; coordinator-1206's GO, (1): "No preview while a video plays anywhere: floating player or
// own room"). In a browser: scripts/drive-media-window.cjs step 18.
const playing = (screen, screenPaused, room = null) => P.videoPlaying({ screen, screenPaused, room });
assert.equal(playing(null, null), false, 'nothing on: previews may play');
assert.equal(playing('video', null), true, 'a video on the floating player whose player has said nothing counts as playing');
assert.equal(playing('video', false), true, 'its player says it plays');
assert.equal(playing('video', true), false, 'its player says paused: previews come back');
assert.equal(playing('other', null), false, 'a song strip or a picture on the floating player is not a video');
assert.equal(playing(null, null, { playing: true, video: true }), true, 'a room playing a video on its own stage');
assert.equal(playing(null, null, { playing: false, video: true }), false, 'that room paused');
assert.equal(playing(null, null, { playing: true, video: false }), false, 'a room playing a song');
assert.equal(playing('video', true, { playing: true, video: true }), false, 'your room on the floating player: its player, not the room record, says paused');
const windowCode = read('app/components/MediaWindow.tsx');
assert.match(windowCode, /const canPreview = previewAllowed\(settings\) && !videoPlaying && !resting;/, 'the window\'s cards preview only while no video plays and the window is not folded away');

console.log('hover preview: all checks passed');
