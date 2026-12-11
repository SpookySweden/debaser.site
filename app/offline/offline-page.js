/*
 * The OFFLINE page's own script (SPEC-listen-offline.md push 4, card R1205-23). `route.ts` writes it into the page when
 * the site is built, so the page has nothing to fetch. It is plain JavaScript on its own: no imports.
 *
 * It reads the keep as `app/lib/offline/keep-store.ts` writes it (the index in IndexedDB `debaser.keep.v1`, the files in
 * the browser's own folder `keep/<account>/`, else in IndexedDB `debaser.keep.v1.files`, else in the folder the person
 * picked), for the account `app/lib/offline/offline-page.ts` noted, and plays it. A change of shape there is a change here:
 * step r of `scripts/drive-listen-offline.cjs` holds the two together.
 */
(() => {
  'use strict';

  const STORE = 'debaser-offline-v1';
  const WHOSE = '/offline/whose';
  const FACE = '/offline/face';
  const RETRY_MS = 30000;
  /** How long one ask of the site may take before it counts as no answer. */
  const ASK_MS = 10000;

  const $ = (id) => document.getElementById(id);
  const el = (tag, className, text) => {
    const made = document.createElement(tag);
    if (className) made.className = className;
    if (text !== undefined) made.textContent = text;
    return made;
  };
  const sizeWords = (bytes) => {
    if (!(bytes > 0)) return '0 KB';
    if (bytes >= 1024 ** 3) return `${(bytes / 1024 ** 3).toFixed(1).replace(/\.0$/, '')} GB`;
    if (bytes >= 1024 ** 2) return `${Math.round(bytes / 1024 ** 2)} MB`;
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  };
  const clock = (seconds) => {
    if (!Number.isFinite(seconds)) return '-:--';
    const whole = Math.max(0, Math.floor(seconds));
    const hours = Math.floor(whole / 3600);
    const minutes = Math.floor((whole % 3600) / 60);
    return `${hours > 0 ? `${hours}:${String(minutes).padStart(2, '0')}` : minutes}:${String(whole % 60).padStart(2, '0')}`;
  };

  // --- The keep, read ------------------------------------------------------------------------------------------------

  /** One of the keep's databases. One that is not there yet is made as the site makes it, so the site can still use it. */
  function database(name, store) {
    return new Promise((resolve, reject) => {
      const ask = indexedDB.open(name);
      ask.onupgradeneeded = () => ask.result.createObjectStore(store);
      ask.onsuccess = () => resolve(ask.result);
      ask.onerror = () => reject(ask.error);
    });
  }
  async function read(name, store, key) {
    const db = await database(name, store);
    try {
      return await new Promise((resolve, reject) => {
        const ask = db.transaction(store).objectStore(store).get(key);
        ask.onsuccess = () => resolve(ask.result);
        ask.onerror = () => reject(ask.error);
      });
    } finally {
      db.close();
    }
  }
  const index = (key) => read('debaser.keep.v1', 'index', key).catch(() => undefined);

  let account = null;
  let kept = [];
  let folder = null;
  let folderOpen = false;

  const folderName = () => account.replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 120) || '_';

  /** A kept thing's file, or null: the browser's own folder, else its database, else the folder the person picked. */
  async function fileOf(one) {
    if (one.pcOnly !== true) {
      try {
        const root = await navigator.storage.getDirectory();
        const dir = await (await root.getDirectoryHandle('keep')).getDirectoryHandle(folderName());
        return await (await dir.getFileHandle(one.file)).getFile();
      } catch {
        // Not there: it may be in the database, or the person's folder.
      }
      const blob = await read('debaser.keep.v1.files', 'files', `${folderName()}/${one.file}`).catch(() => undefined);
      if (blob) return blob;
    }
    if (folderOpen && folder !== null && one.pc) {
      try {
        return await (await folder.getFileHandle(one.pc)).getFile();
      } catch {
        // Moved or deleted there.
      }
    }
    return null;
  }

  /** Marked played now, so what makes room in the browser goes by real plays (the site's `notePlayed`). */
  async function notePlayed(key) {
    const db = await database('debaser.keep.v1', 'index');
    const store = db.transaction('index', 'readwrite').objectStore('index');
    const ask = store.get(account);
    ask.onsuccess = () => {
      if (Array.isArray(ask.result)) store.put(ask.result.map((one) => (one && one.key === key ? { ...one, playedAt: new Date().toISOString() } : one)), account);
      db.close();
    };
    ask.onerror = () => db.close();
  }

  // --- The player ----------------------------------------------------------------------------------------------------

  const media = $('media');
  let queue = [];
  let at = -1;
  let address = null;
  let turn = 0;
  let played = false;
  /** Things whose file could not be read or played: passed over, and said on their row. */
  const broken = new Map();

  const nowOn = () => (at >= 0 && at < queue.length ? queue[at] : null);

  async function playAt(list, place, step = 1) {
    const mine = (turn += 1);
    played = true;
    for (let next = place; next >= 0 && next < list.length; next += step) {
      const one = list[next];
      const file = await fileOf(one);
      if (mine !== turn) return;
      if (file === null) {
        broken.set(one.key, one.pcOnly === true && !folderOpen ? 'IN YOUR FOLDER' : 'NOT FOUND');
        continue;
      }
      queue = list;
      at = next;
      if (address !== null) URL.revokeObjectURL(address);
      address = URL.createObjectURL(file);
      media.src = address;
      media.hidden = one.form !== 'video';
      draw();
      try {
        await media.play();
        broken.delete(one.key);
      } catch (failure) {
        if (mine !== turn) return;
        // The browser wants a press first: it stays loaded, PLAY is on the bar. Anything else can't be played here.
        if (failure && failure.name === 'NotAllowedError') return;
        broken.set(one.key, "CAN'T BE PLAYED");
        continue;
      }
      if (mine !== turn) return;
      void notePlayed(one.key).catch(() => undefined);
      tell(one);
      draw();
      return;
    }
    if (mine === turn) draw();
  }

  /** The computer's own media keys and its little player. */
  function tell(one) {
    if (!('mediaSession' in navigator) || typeof MediaMetadata === 'undefined') return;
    navigator.mediaSession.metadata = new MediaMetadata({ title: one.title, artist: 'DEBASER, KEPT OFFLINE' });
    navigator.mediaSession.setActionHandler('previoustrack', back);
    navigator.mediaSession.setActionHandler('nexttrack', forward);
  }

  function forward() {
    if (at + 1 < queue.length) void playAt(queue, at + 1);
  }
  function back() {
    if (media.currentTime > 3 || at <= 0) media.currentTime = 0;
    else void playAt(queue, at - 1, -1);
  }
  function press() {
    if (nowOn() === null) {
      const all = playable(kept);
      if (all.length > 0) void playAt(all, 0);
    } else if (media.paused) void media.play().catch(() => undefined);
    else media.pause();
  }

  const playable = (list) => list.filter((one) => one.pcOnly !== true || folderOpen);

  media.addEventListener('ended', forward);
  for (const name of ['play', 'pause', 'ended', 'emptied']) media.addEventListener(name, () => drawBar());
  for (const name of ['timeupdate', 'durationchange', 'loadedmetadata']) media.addEventListener(name, () => drawTime());
  media.addEventListener('error', () => {
    const one = nowOn();
    if (one === null || !media.getAttribute('src')) return;
    broken.set(one.key, "CAN'T BE PLAYED");
    if (at + 1 < queue.length) void playAt(queue, at + 1);
    else draw();
  });
  $('prev').addEventListener('click', back);
  $('next').addEventListener('click', forward);
  $('play').addEventListener('click', press);
  media.addEventListener('click', press);
  // Full screen has the browser's own keys; on the page the bar's are enough.
  $('full').addEventListener('click', () => void media.requestFullscreen?.().catch(() => undefined));
  document.addEventListener('fullscreenchange', () => {
    media.controls = document.fullscreenElement === media;
  });
  $('seek').addEventListener('input', () => {
    if (Number.isFinite(media.duration)) media.currentTime = (Number($('seek').value) / 1000) * media.duration;
  });
  $('vol').addEventListener('input', () => {
    media.volume = Number($('vol').value) / 100;
  });

  function drawTime() {
    $('time').textContent = `${clock(media.currentTime)} / ${clock(media.duration)}`;
    $('seek').value = Number.isFinite(media.duration) && media.duration > 0 ? String(Math.round((media.currentTime / media.duration) * 1000)) : '0';
  }
  function drawBar() {
    const one = nowOn();
    const running = one !== null && !media.paused && !media.ended;
    $('bar').hidden = kept.length === 0;
    $('name').textContent = one === null ? 'NOTHING PLAYING' : one.title;
    $('play').textContent = running ? '[ PAUSE ]' : '[ PLAY ]';
    $('prev').disabled = one === null;
    $('next').disabled = at < 0 || at + 1 >= queue.length;
    $('seek').disabled = one === null;
    $('full').hidden = media.hidden;
    for (const row of document.querySelectorAll('[data-row]')) {
      const on = one !== null && row.dataset.row === one.key;
      row.classList.toggle('on', on);
      const key = row.querySelector('button');
      if (key) key.textContent = on && running ? '[ PAUSE ]' : '[ PLAY ]';
    }
    drawTime();
  }

  // --- What is kept, drawn -------------------------------------------------------------------------------------------

  /** The kept playlists, then the things kept on their own, as the DOWNLOADS window groups them; songs in their order. */
  let groups = [];
  function group(names, seen) {
    const sorted = new Map();
    for (const one of kept) {
      const ids = one.lists.length === 0 ? [null] : one.own ? [...one.lists, null] : one.lists;
      for (const id of ids) sorted.set(id, [...(sorted.get(id) || []), one]);
    }
    const lists = [...sorted].filter(([id]) => id !== null).map(([id, things]) => {
      const order = new Map((Array.isArray(seen[id]) ? seen[id] : []).map((song, place) => [song, place]));
      const place = (one) => (order.has(one.thingId) ? order.get(one.thingId) : order.size);
      return { name: typeof names[id] === 'string' ? names[id] : 'A PLAYLIST', things: [...things].sort((a, b) => place(a) - place(b)) };
    });
    const single = sorted.get(null);
    return single === undefined ? lists : [...lists, { name: 'KEPT ON THEIR OWN', things: single }];
  }

  function draw() {
    const held = $('kept');
    held.replaceChildren();
    $('none').hidden = kept.length > 0;
    // Told only where there is something to play (the words are gone once the connection is back).
    const plays = $('plays');
    if (plays) plays.hidden = kept.length === 0;
    $('total').hidden = kept.length === 0;
    $('total').textContent = `KEPT OFFLINE · ${kept.length} ${kept.length === 1 ? 'THING' : 'THINGS'} · ${sizeWords(kept.reduce((sum, one) => sum + one.bytes, 0))}`;
    $('folder').hidden = folder === null || folderOpen || !kept.some((one) => one.pcOnly === true);
    for (const each of groups) {
      const part = el('section', 'group');
      const head = el('div', 'head');
      head.append(el('h2', '', each.name.toUpperCase()), el('span', 'fact', `${each.things.length} ${each.things.every((one) => one.form === 'audio') ? 'SONG' : 'THING'}${each.things.length === 1 ? '' : 'S'} · ${sizeWords(each.things.reduce((sum, one) => sum + one.bytes, 0))}`));
      const all = playable(each.things);
      if (all.length > 1) {
        const key = el('button', 'key', '[ PLAY ALL ]');
        key.type = 'button';
        key.setAttribute('aria-label', `Play all of ${each.name}`);
        key.addEventListener('click', () => void playAt(all, 0));
        head.append(key);
      }
      part.append(head);
      const list = el('ul');
      for (const one of each.things) {
        const row = el('li', 'row');
        row.dataset.row = one.key;
        row.append(el('span', 'name', one.title));
        const shut = one.pcOnly === true && !folderOpen;
        row.append(el('span', 'fact', [shut ? 'IN YOUR FOLDER' : broken.get(one.key), one.form === 'video' ? 'VIDEO' : 'SONG', sizeWords(one.bytes)].filter(Boolean).join(' · ')));
        if (!shut) {
          const key = el('button', 'key', '[ PLAY ]');
          key.type = 'button';
          key.setAttribute('aria-label', `Play ${one.title}`);
          key.addEventListener('click', () => {
            const on = nowOn();
            if (on !== null && on.key === one.key) press();
            else void playAt(all, all.indexOf(one));
          });
          row.append(key);
        }
        list.append(row);
      }
      part.append(list);
      held.append(part);
    }
    drawBar();
  }

  $('folder').addEventListener('click', async () => {
    try {
      folderOpen = folder !== null && (await folder.requestPermission({ mode: 'readwrite' })) === 'granted';
    } catch {
      folderOpen = false;
    }
    broken.clear();
    draw();
  });

  async function start() {
    try {
      const noted = await caches.match(WHOSE, { cacheName: STORE });
      account = noted ? await noted.text() : null;
    } catch {
      account = null;
    }
    void siteFace();
    if (!account) {
      $('none').textContent = 'NOBODY IS SIGNED IN HERE, SO NOTHING KEPT IS SHOWN.';
      draw();
      return;
    }
    const [things, names, seen, picked] = await Promise.all([index(account), index(`${account}|lists`), index(`${account}|seen`), index(`${account}|pc`)]);
    kept = (Array.isArray(things) ? things : []).filter((one) => one && one.accountId === account && typeof one.key === 'string' && typeof one.title === 'string' && typeof one.file === 'string' && Array.isArray(one.lists));
    groups = group(names || {}, seen || {});
    if (picked && typeof picked.getFileHandle === 'function') {
      folder = picked;
      try {
        folderOpen = (await picked.queryPermission({ mode: 'readwrite' })) === 'granted';
      } catch {
        folderOpen = false;
      }
    }
    draw();
    document.documentElement.dataset.offlineReady = 'yes';
  }

  /** The site's own lettering, kept beside the page. Without it, the machine's typewriter face. */
  async function siteFace() {
    try {
      const face = await caches.match(FACE, { cacheName: STORE });
      if (!face) return;
      const loaded = await new FontFace('Site Face', await face.arrayBuffer()).load();
      document.fonts.add(loaded);
    } catch {
      // The typewriter face stands.
    }
  }

  // --- Back to the site ----------------------------------------------------------------------------------------------

  const again = $('again');
  let asking = false;
  let back_ = false;
  /** Opened by the asleep page's key (push 5), which put the address that was asked for after the #. */
  const fromAsleep = location.pathname === '/offline' && location.hash.length > 1;
  if (fromAsleep) {
    $('title').textContent = 'DEBASER_OS IS ASLEEP';
    $('cause').textContent = 'THE COMPUTER THE SITE RUNS ON IS SWITCHED OFF FOR NOW.';
    $('plays').textContent = ' WHAT YOU KEPT STILL PLAYS.';
  }
  /** The address to open: this one, or the one asked for before (this site's only, and never a page like this one). */
  function openSite() {
    if (location.pathname !== '/offline') {
      location.reload();
      return;
    }
    let to = '/';
    try {
      const asked = new URL(location.hash.slice(1) || '/', location.origin);
      if (asked.origin === location.origin && !['/offline', '/asleep'].includes(asked.pathname)) to = asked.href;
    } catch {
      // Not an address: the front page.
    }
    location.replace(to);
  }
  async function ask() {
    if (asking || back_) return;
    asking = true;
    again.disabled = true;
    again.textContent = '[ ASKING... ]';
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), ASK_MS);
    try {
      const answer = await fetch('/api/version', { cache: 'no-store', signal: stop.signal });
      if (!answer.ok) throw new Error('no answer');
      // Something played here: the song is never cut off, and the page waits for a press.
      if (!played) {
        openSite();
        return;
      }
      back_ = true;
      $('title').textContent = fromAsleep ? 'DEBASER_OS IS AWAKE' : 'THE CONNECTION IS BACK';
      $('why').textContent = 'WHAT IS PLAYING GOES ON UNTIL YOU OPEN THE SITE.';
      again.classList.add('main');
    } catch {
      // Still out of reach.
    } finally {
      clearTimeout(timer);
      asking = false;
      again.disabled = false;
      again.textContent = back_ ? '[ OPEN THE SITE ]' : '[ TRY AGAIN ]';
    }
  }
  again.addEventListener('click', () => (back_ ? openSite() : void ask()));
  window.addEventListener('online', () => void ask());
  setInterval(() => void ask(), RETRY_MS);

  void start();
})();
