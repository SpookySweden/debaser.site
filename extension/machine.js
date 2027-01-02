/*
 * OWN EYE: the machine's own page. A site is shown in a frame here, fetched by this browser, where the reader is signed in: its cookies come
 * because this page is the extension's and has leave for that site. The frame can't move this page (no allow-top-navigation). Signing in is
 * always done in an ordinary tab: a sign-in page is never framed.
 */
import { COPY_WORDS, findMedia, findWatchers, KEEP_WORDS, KEY_WORDS, LENS_WORDS, LENSES, list, NAMED_COST, OWN_HISTORY_WORDS, putLens, settings, TAB_WATCH_WORDS, toRoom, toServerEye, wear, YOUTUBE_WORDS } from './act.js';
import { addByName, allowedSites, asideSites, everyHeld, everySite, groupOf, inATab, isAllowed, isNamed, MEDIA_HOSTS, MEDIA_NAMES, MEDIA_ORIGINS, neverFramed, readAddress, removeByName, setEverySite, SIGN_IN_GROUPS, siteOf, unnamedSites } from './sites.js';
import { grantedMedia, tabWatchState } from './tabwatch.js';
import { READ, YOUTUBE_ORIGINS, markYouTube, mayReadYouTube } from './youtube.js';
import { ownHistoryState } from './ownhistory.js';

const at = (id) => document.getElementById(id);
const frame = at('page');
let address = null;
let lens = (await settings()).lens;
let beside = null;
// (0.9.8) Which opening of the part beside is the latest: an earlier one still under way draws nothing more.
let opening = 0;

const say = (words, fault = false) => {
  at('status').textContent = words;
  at('status').classList.toggle('fault', fault);
};

/** Which frame the page is in, as it said itself (frame.js); none until it has. */
let frameId = null;
async function target() {
  if (frame.hidden || frameId === null) return null;
  return { tabId: (await chrome.tabs.getCurrent()).id, frameIds: [frameId] };
}
chrome.runtime.onMessage.addListener((message, sender) => {
  if (sender.id !== chrome.runtime.id || message?.see !== 'frame' || typeof message.href !== 'string') return;
  void chrome.tabs.getCurrent().then(async (tab) => {
    // This page's own frame: another machine in another tab is not this one.
    if (sender.tab?.id !== tab.id || frame.hidden || !/^https?:/.test(message.href)) return;
    frameId = sender.frameId;
    address = message.href;
    at('address').value = address;
    history.replaceState(null, '', '#see=' + encodeURIComponent(address));
    document.title = typeof message.title === 'string' && message.title !== '' ? message.title + ' : OWN EYE' : 'DEBASER SEEING MACHINE';
    await wearLens();
    if (beside !== null) await open(beside);
  });
});

// Firefox (0.9.1): a page there can't see who its parent is, so frame.js asks; the yes goes to this page's own frame and to nothing else.
addEventListener('message', (event) => {
  if (event.source === null || event.source !== frame.contentWindow || frame.hidden || event.data?.see !== 'own-eye?' || !/^https?:\/\//.test(event.origin)) return;
  event.source.postMessage({ see: 'own-eye' }, event.origin);
});

/** A press that adds sites by name (and everything under their names, in one box of the browser's), then shows the page again. */
const adding = (read, sites) => async () => {
  if (await addByName(sites)) {
    await chrome.runtime.sendMessage({ see: 'rules' });
    await show(read);
  }
};

async function show(text) {
  const read = readAddress(text);
  if (read === null) return say("THAT ISN'T AN ADDRESS", true);
  address = read;
  at('address').value = read;
  history.replaceState(null, '', '#see=' + encodeURIComponent(read));
  const site = siteOf(new URL(read).hostname);
  frame.hidden = true;
  at('door').hidden = false;
  const group = groupOf(site);
  const add = (sites) => adding(read, sites);
  if (inATab(read)) {
    frame.removeAttribute('src');
    door("THIS SITE STOPS ITSELF IN A FRAME. IN AN ORDINARY TAB IT IS AS IN YOUR BROWSER, AND THE MACHINE'S LENSES ARE IN ITS SIDE PANEL.", 'OPEN IT IN A TAB', () => chrome.runtime.sendMessage({ see: 'tab', address: read }), KEY_WORDS.tab);
    // The key that brought the reader here from BROWSER says ADD (Luke's morning, 2026-11-27: no key that leads nowhere): adding is done here
    // all the same. An added site's player in BROWSER on debaser.site takes a lens, and a video clicked inside it is followed.
    if (await isAllowed(read)) {
      door2(`✓ ${(await isNamed(read)) ? site + ' IS ON THE LIST' : 'EVERY SITE IS ALLOWED'}. BROWSER ON DEBASER.SITE SHOWS ITS VIDEOS IN ITS OWN TAB, PUTS A LENS ON THEM, AND FOLLOWS A VIDEO YOU CLICK THERE. GO BACK TO THAT TAB: NOTHING ELSE TO PRESS HERE.`);
      return say(`ALLOWED: ${site} · IT OPENS IN AN ORDINARY TAB`);
    }
    door2(`ADD IT AND BROWSER ON DEBASER.SITE MAY PUT A LENS ON ITS VIDEOS AND FOLLOW A VIDEO YOU CLICK THERE.`, `ADD ${site}`, add([site]), KEY_WORDS.add);
    if (group !== null) door2(`${group.name} SIGNS YOU IN TO ${group.sites.join(', ')}.`, `ADD ALL OF ${group.name}`, add(group.sites), KEY_WORDS.addGroup);
    return say(`NOT ADDED: ${site} · IT OPENS IN AN ORDINARY TAB`, true);
  }
  if (neverFramed(read)) {
    frame.removeAttribute('src');
    door('SIGN-IN PAGES ARE NEVER SHOWN IN A FRAME.', 'OPEN IT IN A TAB', () => chrome.tabs.create({ url: read }), 'Opens this sign-in page in an ordinary tab of your browser. A sign-in is never shown inside another page, so nobody can dress one up as something else.');
    return say('SIGN-INS HAPPEN IN AN ORDINARY TAB', true);
  }
  if (!(await isAllowed(read))) {
    frame.removeAttribute('src');
    door(`THE MACHINE MAY ACT ON A SITE ONLY WHEN YOU ADD IT.`, `ADD ${site}`, add([site]), KEY_WORDS.add);
    // A site that shares its sign-in: the rest of them, named before the press.
    if (group !== null) door2(`${group.name} SIGNS YOU IN TO ${group.sites.join(', ')}.`, `ADD ALL OF ${group.name}`, add(group.sites), KEY_WORDS.addGroup);
    return say(`NOT ADDED: ${site}`);
  }
  at('door').hidden = true;
  frame.hidden = false;
  frameId = null;
  frame.src = read;
  say('ACQUIRING SOURCE');
}

/** A line and its key; `about` is what the key does and why, shown when the pointer rests on it. A line with no key is words only. */
function offer(words, label, press, about) {
  const line = document.createElement('p');
  line.textContent = words;
  if (label === undefined) return [line];
  const key = document.createElement('button');
  key.textContent = '[ ' + label + ' ]';
  if (about) key.title = about;
  key.addEventListener('click', press);
  return [line, key];
}

/** A second offer under the first. */
function door2(words, label, press, about) {
  at('door').append(...offer(words, label, press, about));
}

function door(words, label, press, about) {
  at('door').replaceChildren(...offer(words, label, press, about));
}

frame.addEventListener('load', () => {
  const was = frameId;
  setTimeout(async () => {
    // Loaded, and nothing in it has said where it is: it would not be shown, or it went to a site that was not added.
    if (frame.hidden || frameId !== was || was !== null) return;
    say("THE SITE CAN'T BE SHOWN HERE: OPEN IT IN A TAB", true);
    // Under EVERY SITE a page that only shows with its script-safety rules off is left whole, so it stays out until its site is added by name.
    const read = address;
    if (read === null || !(await everySite()) || (await isNamed(read)) || read !== address || frameId !== null) return;
    const site = siteOf(new URL(read).hostname);
    frame.hidden = true;
    at('door').hidden = false;
    door("IT DIDN'T SHOW HERE. EITHER THIS SITE ONLY SHOWS INSIDE ANOTHER WITH ITS OWN SCRIPT-SAFETY RULES SWITCHED OFF, WHICH [ ALLOW EVERY SITE ] NEVER DOES, OR IT IS A SIGN-IN PAGE. A TAB SHOWS IT AS USUAL.", 'OPEN IT IN A TAB', () => chrome.runtime.sendMessage({ see: 'tab', address: read }), KEY_WORDS.tab);
    door2(`ADD ${site} BY NAME AND IT IS SHOWN HERE WITH THOSE RULES OFF WHILE IT IS INSIDE BROWSER OR THE MACHINE.`, `ADD ${site}`, adding(read, [site]), KEY_WORDS.add);
  }, 2500);
});

async function wearLens() {
  const where = await target();
  if (where === null) return;
  const said = await putLens(where, lens).catch(() => null);
  say(said ?? `DOCUMENT SHOWN · OWN EYE · LENS: ${LENSES.find(([id]) => id === lens)[1]}`, said !== null);
}

async function open(which) {
  const turn = ++opening;
  const stale = () => turn !== opening;
  beside = which;
  for (const id of ['media', 'watchers', 'sites']) at(id).setAttribute('aria-expanded', String(which === id));
  at('beside').hidden = which === null;
  if (which === null) return;
  const into = at('beside');
  if (which === 'sites') {
    const sites = await allowedSites();
    if (stale()) return;
    list(into, sites.map((site) => ({ words: site, keys: [['REMOVE', async () => {
      // Its sign-in copies go first, while the browser still lets the extension reach that site's cookies.
      await chrome.runtime.sendMessage({ see: 'uncopy', site });
      await removeByName(site);
      await chrome.runtime.sendMessage({ see: 'rules' });
      await open('sites');
    }, KEY_WORDS.remove]] })), 'NO SITE ADDED BY NAME.');
    // EVERY SITE (Luke, 2026-12-01: "Every site from the start"): held from install, so nothing asks; one line above the list, on or off in
    // words, and its one key, the extension's own switch with no box either way. Only a browser that withholds the leave (its site access
    // setting) is asked, by the same key: the old ALLOW EVERY SITE press, kept for that case alone.
    const [held, every] = await Promise.all([everyHeld(), everySite()]);
    const all = document.createElement('div');
    all.className = 'row';
    all.id = 'every';
    const said = document.createElement('span');
    said.textContent = every
      ? 'EVERY SITE: ON FROM INSTALL. ANY PAGE IS SHOWN FROM YOUR OWN BROWSER, SIGNED IN AS YOU. SIGN-INS, BANKS AND PAYMENTS NEVER.'
      : held
        ? 'EVERY SITE: OFF. ONLY THE SITES ADDED BY NAME, BELOW, ARE SHOWN.'
        : 'EVERY SITE: NOT ALLOWED IN THIS BROWSER (ITS SITE ACCESS SETTING). ONLY THE SITES ADDED BY NAME, BELOW, ARE SHOWN.';
    const everyKey = document.createElement('button');
    everyKey.textContent = every ? '[ TAKE IT BACK ]' : '[ ALLOW EVERY SITE ]';
    everyKey.title = every ? KEY_WORDS.everyBack : KEY_WORDS.every;
    everyKey.addEventListener('click', async () => {
      // Neither way asks while the leave is held; where the browser withholds it, this press is the one its own box needs.
      if (every) {
        await chrome.runtime.sendMessage({ see: 'uncopy', site: null });
        await setEverySite(false);
      }
      else if (!(await setEverySite(true))) return;
      await chrome.runtime.sendMessage({ see: 'rules' });
      await open('sites');
    });
    all.append(said, everyKey);
    const cost = document.createElement('p');
    cost.id = 'named-cost';
    cost.textContent = 'ADDED BY NAME: ' + NAMED_COST.toUpperCase() + ' EVERY SITE ALONE NEVER SWITCHES THEM OFF: SUCH A PAGE SAYS IT DIDN\'T SHOW, AND OFFERS A TAB OR ADD.';
    // OWN WEB for OWN EYE's pages (Luke, 2026-11-27: "Keep every page"): the switch is this extension's, off for everybody, on in two presses
    // with the plain words between them. debaser.site can only read it and switch it off.
    const keeps = (await chrome.storage.local.get('keep')).keep === true;
    const kept = document.createElement('div');
    kept.className = 'row';
    kept.id = 'keep';
    const keptSaid = document.createElement('span');
    const keyFor = (words, title, press) => {
      const key = document.createElement('button');
      key.textContent = words;
      key.title = title;
      key.addEventListener('click', () => void press());
      return key;
    };
    const setKeep = async (next) => {
      await chrome.storage.local.set({ keep: next });
      await open('sites');
    };
    if (keeps) {
      keptSaid.textContent = 'OWN WEB: ON. THE WORDS OF EVERY PAGE OWN EYE SHOWS INSIDE BROWSER ARE KEPT ON DEBASER.SITE, PRIVATE TO YOU. NEVER WHAT YOU TYPE, NEVER A PAGE IN A TAB.';
      kept.append(keptSaid, keyFor('[ STOP KEEPING ]', KEY_WORDS.keepStop, () => setKeep(false)));
    } else {
      keptSaid.textContent = 'OWN WEB: OFF. NO PAGE OWN EYE SHOWS IS READ OR KEPT.';
      kept.append(
        keptSaid,
        keyFor('[ KEEP OWN EYE\'S PAGES ]', KEY_WORDS.keep, () => {
          // The first press: the plain words, and the two keys. Nothing is stored yet.
          keptSaid.textContent = KEEP_WORDS;
          kept.replaceChildren(keptSaid, keyFor('[ YES, KEEP THEM ]', KEY_WORDS.keepYes, () => setKeep(true)), keyFor('[ NO ]', KEY_WORDS.keepNo, () => open('sites')));
        }),
      );
    }
    // SIGN-IN COPY (Luke, 2026-11-29: "the sign in copy but mass automated by default"): on until switched off here, one key either way.
    const copies = (await chrome.storage.local.get('copy')).copy !== false;
    const copy = document.createElement('div');
    copy.className = 'row';
    copy.id = 'copy';
    const copySaid = document.createElement('span');
    copySaid.textContent = copies ? COPY_WORDS.on : COPY_WORDS.off;
    copy.append(copySaid, keyFor(copies ? '[ STOP COPYING ]' : '[ COPY SIGN-INS ]', copies ? KEY_WORDS.copyStop : KEY_WORDS.copy, async () => {
      if (copies) await chrome.runtime.sendMessage({ see: 'uncopy', site: null });
      await chrome.storage.local.set({ copy: !copies });
      await open('sites');
    }));
    // MEDIA IN ORDINARY TABS (0.9.5; SPEC-up-next.md step 8; Luke, 2026-11-30: "Build both (Recommended)"): off for everybody, on in two
    // presses with the plain words between them. The browser's own box asks for the media sites alone, and that leave is kept apart from the
    // list (`unnamed`, sites.js): never shown inside BROWSER, never copied, never on the list. debaser.site can only read it and switch it off.
    const watching = (await tabWatchState()) === true;
    const granted = await grantedMedia();
    const missing = MEDIA_ORIGINS.filter((origin) => !granted.includes(origin));
    const unnamed = await unnamedSites();
    const watch = document.createElement('div');
    watch.className = 'row';
    watch.id = 'tabwatch';
    const watchSaid = document.createElement('span');
    const setWatch = async (set) => {
      await chrome.runtime.sendMessage({ see: 'tab-watch-set', set });
      await open('sites');
    };
    // The YES itself asks the browser (its box needs this press, so nothing is awaited first): the sites not yet given, marked apart as it asks.
    const ask = () => {
      if (missing.length === 0) return void setWatch('on');
      const marked = { ...unnamed };
      for (const name of [...MEDIA_NAMES, ...MEDIA_HOSTS]) {
        const origins = missing.filter((origin) => origin === 'https://' + name + '/*' || origin === 'https://*.' + name + '/*');
        if (origins.length === 0) continue;
        marked[name] = { for: [...new Set([...(marked[name]?.for ?? []), 'watch'])], origins: [...new Set([...(marked[name]?.origins ?? []), ...origins])] };
      }
      void chrome.storage.local.set({ unnamed: marked, tabWatch: 'asking' });
      void chrome.permissions.request({ origins: missing }).then(
        (yes) => setWatch(yes ? 'on' : 'refused'),
        () => setWatch('refused'),
      );
    };
    if (watching) {
      watchSaid.textContent = missing.length === 0 ? TAB_WATCH_WORDS.on : TAB_WATCH_WORDS.gone;
      watch.append(watchSaid, ...(missing.length === 0 ? [] : [keyFor('[ ASK AGAIN ]', KEY_WORDS.tabWatchYes, ask)]), keyFor('[ STOP NOTING ]', KEY_WORDS.tabWatchStop, () => setWatch('off')));
    } else {
      watchSaid.textContent = TAB_WATCH_WORDS.off;
      watch.append(
        watchSaid,
        keyFor('[ NOTE MEDIA IN MY TABS ]', KEY_WORDS.tabWatch, () => {
          // The first press: the plain words, and the two keys. Nothing is asked or noted yet.
          watchSaid.textContent = TAB_WATCH_WORDS.ask;
          watch.replaceChildren(watchSaid, keyFor('[ YES, NOTE THEM ]', KEY_WORDS.tabWatchYes, ask), keyFor('[ NO ]', KEY_WORDS.tabWatchNo, () => open('sites')));
        }),
      );
    }
    // READ WATCH LATER AND HISTORY (0.9.6; SPEC-up-next.md step 9): the leave to read youtube.com, asked for by its own press and kept apart
    // like the row above. The reading itself happens only on a press on debaser.site.
    const reading = document.createElement('div');
    reading.className = 'row';
    reading.id = 'youtube';
    const readingSaid = document.createElement('span');
    const mayRead = await mayReadYouTube();
    const youtubeApart = unnamed['youtube.com'];
    const forReading = (youtubeApart?.for ?? []).includes(READ);
    const youtubeMarked = await markYouTube();
    const setReading = async (set) => {
      await chrome.runtime.sendMessage({ see: 'youtube-read-set', set });
      await open('sites');
    };
    if (mayRead && forReading) {
      readingSaid.textContent = YOUTUBE_WORDS.on;
      reading.append(readingSaid, keyFor('[ STOP READING YOUTUBE.COM ]', KEY_WORDS.youtubeStop, () => setReading('off')));
    } else if (mayRead && youtubeApart === undefined) {
      readingSaid.textContent = YOUTUBE_WORDS.named;
      reading.append(readingSaid);
    } else {
      readingSaid.textContent = YOUTUBE_WORDS.off;
      reading.append(
        readingSaid,
        keyFor('[ LET IT READ YOUTUBE.COM ]', KEY_WORDS.youtubeRead, () => {
          // The browser's box needs this press, so nothing is awaited first: youtube.com marked apart as it asks.
          void chrome.storage.local.set({ unnamed: youtubeMarked });
          void chrome.permissions.request({ origins: YOUTUBE_ORIGINS }).then(
            (yes) => (yes ? open('sites') : setReading('refused')),
            () => setReading('refused'),
          );
        }),
      );
    }
    // YOUR BROWSER'S OWN HISTORY (0.9.10; SPEC-bring-your-history.md step 3): off for everybody, on in two presses with the plain words between
    // them and the browser's own box after; one key to stop, one (two presses) to delete what it brought. debaser.site can only switch it off.
    const own = await ownHistoryState();
    const past = document.createElement('div');
    past.className = 'row';
    past.id = 'ownhistory';
    const pastSaid = document.createElement('span');
    const setPast = async (set) => {
      await chrome.runtime.sendMessage({ see: 'own-history-set', set });
      await open('sites');
    };
    const pastDelete = keyFor('[ DELETE WHAT IT BROUGHT ]', KEY_WORDS.ownHistoryDelete, () => {
      pastDelete.replaceWith(keyFor('[ YES, STOP AND DELETE ]', KEY_WORDS.ownHistoryDeleteYes, () => setPast('delete')), keyFor('[ NO ]', KEY_WORDS.ownHistoryNo, () => open('sites')));
    });
    if (own.on) {
      pastSaid.textContent = own.leave ? OWN_HISTORY_WORDS.on(own.name, own.last) : OWN_HISTORY_WORDS.gone;
      past.append(pastSaid, keyFor('[ STOP READING IT ]', KEY_WORDS.ownHistoryStop, () => setPast('off')), pastDelete);
    } else {
      pastSaid.textContent = OWN_HISTORY_WORDS.off + (own.wipe ? OWN_HISTORY_WORDS.wipe : '');
      past.append(
        pastSaid,
        keyFor('[ BRING MY HISTORY ]', KEY_WORDS.ownHistory, () => {
          // The first press: the plain words, and the two keys. Nothing is asked or read yet.
          pastSaid.textContent = OWN_HISTORY_WORDS.ask;
          past.replaceChildren(
            pastSaid,
            keyFor('[ YES, BRING IT ]', KEY_WORDS.ownHistoryYes, () => {
              // The browser's box needs this press, so nothing is awaited first.
              void chrome.permissions.request({ permissions: ['history'] }).then(
                (yes) => (yes ? setPast('on') : open('sites')),
                () => open('sites'),
              );
            }),
            keyFor('[ NO ]', KEY_WORDS.ownHistoryNo, () => open('sites')),
          );
        }),
      );
    }
    if (stale()) return;
    into.prepend(all, cost, kept, copy, watch, reading, past);
    // SET ASIDE (0.9.7): a site REMOVE took off is never shown, framed, copied or followed, even with EVERY SITE on, until ADD here.
    const aside = await asideSites();
    if (aside.length > 0) {
      const asideList = document.createElement('div');
      asideList.id = 'aside';
      const asideHeading = document.createElement('h2');
      asideHeading.textContent = 'SET ASIDE';
      list(asideList, aside.map((site) => ({ words: site, keys: [['ADD', async () => {
        if (await addByName([site])) await chrome.runtime.sendMessage({ see: 'rules' });
        await open('sites');
      }, KEY_WORDS.add]] })), '');
      if (stale()) return;
      into.append(asideHeading, asideList);
    }
    // Sign-ins, each a whole company's sites in one press; and IMPORT, the sites this browser has been to.
    const offers = document.createElement('div');
    const heading = document.createElement('h2');
    heading.textContent = 'ADD A SIGN-IN';
    offers.append(heading);
    for (const group of SIGN_IN_GROUPS) {
      const missing = group.sites.filter((each) => !sites.includes(each));
      if (missing.length === 0) continue;
      const key = document.createElement('button');
      key.textContent = '[ ' + group.name + ' ]';
      key.title = KEY_WORDS.addGroup + ' These: ' + group.sites.join(', ') + '.';
      key.addEventListener('click', async () => {
        if (await addByName(missing)) await chrome.runtime.sendMessage({ see: 'rules' });
        await open('sites');
      });
      offers.append(key);
    }
    const importing = document.createElement('button');
    importing.textContent = '[ IMPORT FROM THIS BROWSER ]';
    importing.title = 'Lists the sites this browser has been to in the last 30 days, by name only, each ticked, so you can add them all in one press instead of one at a time. Your browser asks leave to read its history; it is read once, here, given back at once, and nothing of it leaves this page.';
    importing.addEventListener('click', () => void importSites(offers));
    offers.append(document.createElement('br'), importing);
    if (stale()) return;
    into.append(offers);
    return;
  }
  const where = await target();
  if (stale()) return;
  if (where === null) return list(into, [], 'NOTHING SHOWN.');
  if (which === 'media') {
    const found = (await findMedia(where).catch(() => null)) ?? [];
    if (stale()) return;
    list(into, found.map(({ address: media, title }) => ({ words: title, small: media, keys: [['TO THE ROOM ↗', () => toRoom(media, title), KEY_WORDS.toRoom]] })), 'NOTHING FOUND.');
    return;
  }
  const watching = (await findWatchers(where).catch(() => null)) ?? [];
  if (stale()) return;
  list(into, watching.map(({ host, count }) => ({ words: host, small: String(count) })), 'NOBODY.');
}

/**
 * IMPORT FROM THIS BROWSER: the sites this browser has been to in the last 30 days, by name only, offered ticked (a company's sign-in first). The
 * leave to read the browser's history is asked for on the press, used once and given back; nothing of it leaves this page.
 */
async function importSites(into) {
  if (!(await chrome.permissions.request({ permissions: ['history'] }))) return;
  let visits = [];
  try {
    visits = await chrome.history.search({ text: '', startTime: Date.now() - 30 * 86_400_000, maxResults: 5000 });
  } finally {
    // Given back at once, unless YOUR BROWSER'S OWN HISTORY is on: then the leave is that switch's to give back.
    if (!(await ownHistoryState()).on) await chrome.permissions.remove({ permissions: ['history'] }).catch(() => undefined);
  }
  const counts = new Map();
  for (const visit of visits) {
    const read = readAddress(visit.url ?? '');
    if (read === null || neverFramed(read)) continue;
    const site = siteOf(new URL(read).hostname);
    counts.set(site, (counts.get(site) ?? 0) + (visit.visitCount ?? 1));
  }
  const already = await allowedSites();
  const offered = [...counts].filter(([site]) => !already.includes(site)).sort((a, b) => Number(groupOf(b[0]) !== null) - Number(groupOf(a[0]) !== null) || b[1] - a[1]).slice(0, 40);
  const box = document.createElement('div');
  box.id = 'import';
  if (offered.length === 0) box.textContent = 'NOTHING NEW TO ADD.';
  for (const [site] of offered) {
    const line = document.createElement('label');
    line.className = 'row';
    const tick = document.createElement('input');
    tick.type = 'checkbox';
    tick.checked = true;
    tick.value = site;
    line.append(tick, ' ' + site + (groupOf(site) ? ' (' + groupOf(site).name + ')' : ''));
    box.append(line);
  }
  const add = document.createElement('button');
  add.textContent = '[ ADD THE TICKED ]';
  add.title = 'Adds every site still ticked above to the list in one press, so the machine may show them signed in. Untick any you do not want first. Nothing asks unless your browser withholds the extension\'s leave for every site (its site access setting); then it asks in its own box.';
  add.disabled = offered.length === 0;
  add.addEventListener('click', async () => {
    const ticked = [...box.querySelectorAll('input:checked')].map((each) => each.value);
    if (ticked.length > 0 && (await addByName(ticked))) await chrome.runtime.sendMessage({ see: 'rules' });
    await open('sites');
  });
  box.append(add);
  into.querySelector('#import')?.remove();
  into.append(box);
}

for (const [id, label] of LENSES) {
  const key = document.createElement('button');
  key.textContent = '[ ' + label + ' ]';
  key.title = LENS_WORDS[id] + ' The page stays the site\'s own, from your browser: you stay signed in.';
  key.setAttribute('aria-pressed', String(id === lens));
  key.addEventListener('click', async () => {
    lens = id;
    for (const each of at('lenses').children) each.setAttribute('aria-pressed', String(each === key));
    await wearLens();
  });
  at('lenses').append(key);
}
for (const id of ['media', 'watchers', 'sites']) at(id).addEventListener('click', () => open(beside === id ? null : id));
at('go').addEventListener('submit', (event) => {
  event.preventDefault();
  void show(at('address').value);
});
at('back').addEventListener('click', () => history.back());
at('forward').addEventListener('click', () => history.forward());
at('reload').addEventListener('click', () => address !== null && show(address));
at('tab').addEventListener('click', () => address !== null && chrome.tabs.create({ url: address }));
at('server').addEventListener('click', () => address !== null && toServerEye(address));
chrome.storage.onChanged.addListener(() => void wear().then(wearLens));

// The line the worker holds this tab by. Kept open for as long as this page is; made again if the worker was put to sleep.
const ready = () => new Promise((done) => {
  const port = chrome.runtime.connect({ name: 'machine' });
  port.onMessage.addListener(() => done());
  port.onDisconnect.addListener(() => setTimeout(() => void ready(), 200));
});
await ready();
await wear();
if (location.hash === '#sites') await open('sites');
// From YOUR YOUTUBE on debaser.site, when the extension may not read youtube.com yet: the SITES page, at that row.
if (location.hash === '#youtube') {
  await open('sites');
  document.getElementById('youtube')?.scrollIntoView({ block: 'center' });
}
const brought = /^#see=(.+)$/.exec(location.hash)?.[1];
if (brought !== undefined) {
  // An address brought by a link opens by itself only for a site already added; show() asks first for any other.
  try {
    await show(decodeURIComponent(brought));
  } catch {
    say("THAT ISN'T AN ADDRESS", true);
  }
}
