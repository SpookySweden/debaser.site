/* eslint-disable @typescript-eslint/no-require-imports */
/* What the drives of the phone's room share (drive-phone-seat.cjs, drive-room-try.cjs): a stand-in for YouTube's player, the keyboard, what lies on the picture, a film. */
const { writeFileSync } = require('node:fs');
const { join } = require('node:path');
const { sleep, ok, SHOTS, THEME } = require('./drive-disc.cjs');

/** YouTube's player as the site asks for it, with a film of our own: plain fields that move. */
const STAND_IN = `(() => {
  const film = '<style>html,body{margin:0;height:100%;overflow:hidden;background:#123}i{position:absolute;inset:0;background:linear-gradient(90deg,#234 50%,#465 50%);background-size:120px 100%;animation:m 2s linear infinite}b{position:absolute;left:40%;top:30%;width:20%;height:40%;background:#db8;animation:n 3s ease-in-out infinite alternate}@keyframes m{to{background-position:120px 0}}@keyframes n{to{transform:translateX(120%)}}body.held *{animation-play-state:paused}</style><i></i><b></b>';
  class Player {
    constructor(mount, options) {
      window.__made = (window.__made ?? 0) + 1;
      this.options = options; this.at = 0; this.since = 0; this.state = -1; this.quiet = false; this.loud = 100;
      this.frame = document.createElement('iframe');
      this.frame.srcdoc = film; this.frame.width = options.width; this.frame.height = options.height; this.frame.style.border = '0';
      mount.replaceWith(this.frame);
      this.frame.addEventListener('load', () => this.held(this.state !== 1));
      setTimeout(() => { options.events.onReady?.({ target: this }); if (options.playerVars.autoplay) this.playVideo(); }, 60);
    }
    held(yes) { this.frame.contentDocument?.body?.classList.toggle('held', yes); }
    say(state) { this.state = state; this.held(state !== 1); this.options.events.onStateChange?.({ data: state, target: this }); }
    playVideo() { this.since = performance.now(); this.say(1); }
    pauseVideo() { this.at = this.getCurrentTime(); this.say(2); }
    stopVideo() { this.pauseVideo(); }
    getCurrentTime() { return this.state === 1 ? this.at + (performance.now() - this.since) / 1000 : this.at; }
    seekTo(to) { this.at = to; this.since = performance.now(); }
    getDuration() { return 888; } getPlayerState() { return this.state; } getIframe() { return this.frame; }
    mute() { this.quiet = true; } unMute() { this.quiet = false; } isMuted() { return this.quiet; }
    setVolume(to) { this.loud = to; } getVolume() { return this.loud; }
    setPlaybackRate() {} getPlaybackRate() { return 1; } getVideoData() { return { isLive: false }; } setSize() {}
    getOption() { return undefined; } setOption() {} loadModule() {} unloadModule() {} getAvailableQualityLevels() { return []; } getPlaybackQuality() { return 'auto'; } getVideoLoadedFraction() { return 1; }
    destroy() { this.frame.remove(); }
  }
  window.YT = { Player, PlayerState: { UNSTARTED: -1, ENDED: 0, PLAYING: 1, PAUSED: 2, BUFFERING: 3, CUED: 5 }, ready: (then) => then() };
  window.onYouTubeIframeAPIReady?.();
})();`;

/** Everything a page asks of YouTube is answered here; nothing leaves this computer. */
const standIn = (context) => context.route('**/*youtube*/**', (route) => (/iframe_api/.test(route.request().url()) ? route.fulfill({ status: 200, contentType: 'text/javascript', body: STAND_IN }) : route.abort()));

/** The keyboard, as far as a browser without one can show it: the screen is that much lower while a field is written in. */
const keyboard = async (page, size, up) => { await page.setViewportSize({ width: size.width, height: up ? size.height - 300 : size.height }); await sleep(500); };
/** Whatever an eye would see lying on the picture: at nine spots of it, what is on top there. */
const onPicture = (page) => page.evaluate(() => {
  const box = document.querySelector('[data-rt-picture]');
  const r = box.getBoundingClientRect();
  const found = new Set();
  for (const x of [0.06, 0.5, 0.94]) for (const y of [0.06, 0.5, 0.94]) {
    const top = document.elementFromPoint(r.left + r.width * x, r.top + r.height * y);
    if (top === null || !box.contains(top)) found.add(top === null ? 'off the screen' : `${top.tagName} ${top.className}`);
  }
  return { on: [...found].join(', '), w: Math.round(r.width), h: Math.round(r.height), top: Math.round(r.top) };
});
const read = async (page, to) => { await page.evaluate((top) => document.querySelector('.disc-page[data-up]').scrollTo({ top, behavior: 'instant' }), to); await sleep(350); };
/** The pictures a page sent, as one film (as drive-disc.cjs makes its own). */
async function filmFrom(browser, frames, name) {
  const maker = await browser.newPage();
  await maker.route('http://film.test/**', (route) => {
    const name = route.request().url().split('/').pop();
    if (name === 'page') return route.fulfill({ status: 200, contentType: 'text/html', body: '<canvas></canvas>' });
    return route.fulfill({ status: 200, contentType: 'image/jpeg', body: Buffer.from(frames[Number(name)].data, 'base64') });
  });
  await maker.goto('http://film.test/page');
  const made = await maker.evaluate(async (times) => {
    const canvas = document.querySelector('canvas');
    const picture = async (i) => createImageBitmap(await (await fetch(`/${i}`)).blob());
    const ahead = new Map();
    for (let i = 0; i < 40 && i < times.length; i += 1) ahead.set(i, picture(i));
    const firstOne = await ahead.get(0);
    canvas.width = firstOne.width - (firstOne.width % 2);
    canvas.height = firstOne.height - (firstOne.height % 2);
    const draw = canvas.getContext('2d');
    draw.drawImage(firstOne, 0, 0);
    const type = ['video/mp4;codecs=avc1.64002A', 'video/mp4', 'video/webm;codecs=vp9'].find((each) => MediaRecorder.isTypeSupported(each));
    const recorder = new MediaRecorder(canvas.captureStream(30), { mimeType: type, videoBitsPerSecond: 3600000 });
    const parts = [];
    recorder.ondataavailable = (event) => parts.push(event.data);
    const over = new Promise((done) => { recorder.onstop = done; });
    recorder.start(1000);
    const from = performance.now();
    for (let i = 0; i < times.length; i += 1) {
      if (i + 40 < times.length) ahead.set(i + 40, picture(i + 40));
      const shot = await ahead.get(i);
      ahead.delete(i);
      const wait = times[i] * 1000 - (performance.now() - from);
      if (wait > 2) await new Promise((done) => setTimeout(done, wait));
      draw.drawImage(shot, 0, 0);
      shot.close();
    }
    await new Promise((done) => setTimeout(done, 400));
    recorder.stop();
    await over;
    const bytes = new Uint8Array(await new Blob(parts).arrayBuffer());
    let text = '';
    for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768));
    return { type, data: btoa(text) };
  }, frames.map((frame) => frame.at - frames[0].at));
  const file = join(SHOTS, `${name}-${THEME}.${made.type.includes('mp4') ? 'mp4' : 'webm'}`);
  writeFileSync(file, Buffer.from(made.data, 'base64'));
  await maker.close();
  ok(`a film: ${name}`, frames.length > 60 && made.data.length > 50000, `${file}, ${Math.round(frames.at(-1).at - frames[0].at)} s, ${Math.round((made.data.length * 0.75) / 1e5) / 10} MB`);
}

module.exports = { standIn, keyboard, onPicture, read, filmFrom };
