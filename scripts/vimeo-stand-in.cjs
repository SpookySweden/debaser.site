/*
 * For the drives on mock data: an embedded player on in your room, with no account or network. The site's own floating picture
 * ([ ⧉ ], "floats over the site") is for embedded players; a plain file pops out into the browser's own little window instead.
 *
 *   await standInForVimeo(context);      before the page opens: Vimeo's player script is answered here
 *   await putVimeoOn(page);              your room (already made) plays it, told to this tab as another tab's change would be
 */
const PLAYER = `(() => {
  class Player {
    constructor(element, options) {
      this.handlers = {};
      this.time = 0;
      const face = document.createElement('div');
      face.setAttribute('data-vimeo-stand-in', '');
      face.style.cssText = 'width:100%;height:100%;background:#335';
      element.appendChild(face);
      if (options.autoplay) setTimeout(() => this.play(), 50);
    }
    on(type, handler) { (this.handlers[type] = this.handlers[type] || []).push(handler); }
    fire(type, data) { for (const handler of this.handlers[type] || []) handler(data || { seconds: this.time, duration: 600 }); }
    ready() { return Promise.resolve(); }
    play() { setTimeout(() => { this.fire('play'); this.fire('playing'); }, 30); return Promise.resolve(); }
    pause() { setTimeout(() => this.fire('pause'), 30); return Promise.resolve(); }
    setCurrentTime(seconds) { this.time = seconds; setTimeout(() => this.fire('seeked', { seconds }), 30); return Promise.resolve(seconds); }
    getDuration() { return Promise.resolve(600); }
    setVolume(volume) { return Promise.resolve(volume); }
    setMuted(muted) { return Promise.resolve(muted); }
    setPlaybackRate(rate) { return Promise.resolve(rate); }
    getQualities() { return Promise.resolve([]); }
    getTextTracks() { return Promise.resolve([]); }
    enableTextTrack() { return Promise.resolve(); }
    disableTextTrack() { return Promise.resolve(); }
    destroy() { return Promise.resolve(); }
  }
  window.Vimeo = { Player };
})();`;

const standInForVimeo = async (context) => {
  await context.route('https://player.vimeo.com/api/player.js', (route) => route.fulfill({ status: 200, contentType: 'text/javascript', body: PLAYER }));
  await context.route(/https:\/\/vimeo\.com\/api\/oembed\.json/, (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ title: 'DRIVE VIMEO', width: 640, height: 360 }) }),
  );
};

async function putVimeoOn(page) {
  await page.evaluate(() => {
    const tables = JSON.parse(localStorage.getItem('debaser.watch.v1'));
    const room = tables.rooms.find((held) => held.origin === 'music' && held.endedAt === null);
    const at = new Date().toISOString();
    const id = crypto.randomUUID();
    tables.queue.push({ id, roomId: room.id, position: 99, inQueue: true, mediaItemId: null, link: { url: 'https://vimeo.com/76979871', kind: 'vimeo', title: 'DRIVE VIMEO' }, series: null, addedBy: room.hostId, addedAt: at, playedAt: at, playIndex: 9 });
    Object.assign(room, { currentEntryId: id, positionSeconds: 0, isPlaying: true, updatedAt: at });
    localStorage.setItem('debaser.watch.v1', JSON.stringify(tables));
    const wire = new BroadcastChannel('debaser-watch');
    wire.postMessage({ type: 'changed', roomId: room.id });
    wire.close();
  });
  await page.waitForSelector('[data-room-pip][aria-label*="floats over the site"]', { timeout: 20000 });
}

module.exports = { standInForVimeo, putVimeoOn };
