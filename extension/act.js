/* Putting a lens on a frame or a tab, and asking what is there. The page must be one the reader let the machine act on, or the tab in front. */
export const THEME_AT_FIRST = { paper: '#1a1525', ink: '#ffffff', accent: '#fff000', quiet: '#e1ff00', fault: '#e6004c', faultInk: '#ffffff', sun: '#fff000', scheme: 'dark' };

export async function theme() {
  return (await settings()).wear ? ((await chrome.storage.local.get('theme')).theme ?? THEME_AT_FIRST) : THEME_AT_FIRST;
}

/** What the reader set in the site's EXTENSION panel. */
export const SETTINGS_AT_FIRST = { lens: 'standard', wear: true };
export async function settings() {
  return { ...SETTINGS_AT_FIRST, ...(await chrome.storage.local.get('settings')).settings };
}

/** The theme on one of the extension's own pages. */
export async function wear() {
  const now = await theme();
  for (const [name, value] of Object.entries(now)) if (name !== 'scheme') document.documentElement.style.setProperty('--' + name, value);
  document.documentElement.style.colorScheme = now.scheme;
}

async function run(target, func, args = []) {
  await chrome.scripting.executeScript({ target, files: ['lens.js'] });
  const [answer] = await chrome.scripting.executeScript({ target, func, args });
  return answer?.result ?? null;
}

export const putLens = async (target, lens) => run(target, (name, colours) => globalThis.debaserSee.put(name, colours), [lens, await theme()]);
export const findMedia = (target) => run(target, () => globalThis.debaserSee.media());
export const findWatchers = (target) => run(target, () => globalThis.debaserSee.watchers());

const SITE = 'https://debaser.site';
/** To the Room, by way of the site: it opens with the thing in its tray, waiting for a press there. */
export const toRoom = (address, title) => chrome.tabs.create({ url: `${SITE}/browser#media=${encodeURIComponent(address)}&title=${encodeURIComponent(title.slice(0, 160))}` });
/** The same page through the server's eye, signed out. */
export const toServerEye = (address) => chrome.tabs.create({ url: `${SITE}/browser#see=${encodeURIComponent(address)}` });

/**
 * (R1201-39) The machine's own page at `part` (#sites, #youtube, #see=...): a SEEING MACHINE tab already open (the machine or its first-run
 * page) is brought forward and put there, so presses over days never pile up tabs; a new tab only when none is open. The extension's own
 * open pages are found by `runtime.getContexts`, which needs no permission; a browser without it opens a new tab, as before.
 */
export async function showMachine(part = '') {
  const url = chrome.runtime.getURL('machine.html') + part;
  const open = await machineTabs();
  const found = open[0];
  if (found !== undefined) {
    // The machine reads its #part as it loads, so the tab loads afresh (a new ?n; a #part alone would not load it again; measured).
    const put = await chrome.tabs.update(found.tabId, { url: `${chrome.runtime.getURL('machine.html')}?n=${Date.now()}${part}`, active: true }).catch(() => null);
    if (put !== null) {
      await closeOtherMachines(open, found.tabId);
      if (found.windowId >= 0) await chrome.windows.update(found.windowId, { focused: true }).catch(() => undefined);
      return;
    }
  }
  const made = await chrome.tabs.create({ url });
  await closeOtherMachines(open, made.id);
}

/**
 * This extension's own SEEING MACHINE tabs (the machine or its first-run page) as `runtime.getContexts` lists them: live pages of this
 * extension only, each a tab's top page (a page of ours inside a frame is never one), the first being the tab `showMachine` brings forward.
 */
async function machineTabs() {
  const ours = ['machine.html', 'welcome.html'].map((page) => chrome.runtime.getURL(page));
  const open = typeof chrome.runtime.getContexts === 'function' ? await chrome.runtime.getContexts({ contextTypes: ['TAB'] }).catch(() => []) : [];
  return open.filter((each) => each.tabId >= 0 && (each.frameId ?? 0) === 0 && ours.some((page) => (each.documentUrl ?? '').split(/[?#]/)[0] === page));
}

/**
 * (0.9.9, R1202-11; Luke, 2026-12-02, about the machine tabs piled up in his browser: "close them for me i tried and i cant") Every SEEING
 * MACHINE tab in `open` but `keep` closed, one at a time (one already gone stops nothing). Only this extension's own pages are ever in `open`,
 * so no other tab can be closed. A page of an older install under another id, or one whose extension is gone, is not a live page of this one:
 * reaching those would take the `tabs` permission (every tab's address and title), which this extension does not ask for.
 */
async function closeOtherMachines(open, keep) {
  const others = [...new Set(open.map((each) => each.tabId))].filter((tabId) => tabId !== keep);
  await Promise.all(others.map((tabId) => chrome.tabs.remove(tabId).catch(() => undefined)));
}

/** (0.9.9, R1202-11) Once when the extension starts after an update: the one machine tab `showMachine` would bring forward kept, every other closed. */
export async function oneMachine() {
  const open = await machineTabs();
  if (open.length > 1) await closeOtherMachines(open, open[0].tabId);
}

export const LENSES = [
  ['standard', 'STANDARD'],
  ['reader', 'READER'],
  ['xray', 'X-RAY'],
  ['lowfi', 'LOW-FI'],
  ['yours', 'YOUR THEME'],
];

/**
 * What each key does and why, in plain words, shown when the pointer rests on it (Luke, 2026-11-27: "hovering over any buttons gives a detailed
 * explaination of the function and purpose"). The site's [ EXPLAIN ] switch can't reach an extension's page, so here they are always on.
 */
export const LENS_WORDS = {
  standard: 'The page as its site made it. Takes off whichever lens is on.',
  reader: 'Only the main text and its pictures, in one plain column over the page: for reading without the menus, adverts and boxes round it.',
  xray: 'Draws a line round every part of the page: text, links, pictures, frames and forms each in their own line, to show how it is built.',
  lowfi: 'Strips the page to plain text colours and one typeface, with its pictures grey and blocky: quieter, and easier on the eyes.',
  yours: 'Recolours the page in the theme you wear on debaser.site: your paper, your ink, your link colour.',
};
/** What adding a site by name costs, said wherever ADD is offered (decision 67). */
export const NAMED_COST = 'A site added by name is shown even when that means switching off its own script-safety rules (its Content-Security-Policy) while it is inside BROWSER or the machine. Some sites, DuckDuckGo and GitHub among them, only show that way.';
/** What turning OWN WEB on for OWN EYE's pages means, said before the second press (the coordinator, 2026-11-28: "Keep those words as you wrote them"). */
export const KEEP_WORDS = 'THE WORDS OF EVERY PAGE OWN EYE SHOWS HERE, SIGNED IN, YOUR MAIL INCLUDED, ARE STORED ON DEBASER.SITE\'S SERVER, PRIVATE TO YOU. THE SERVER\'S OWNER AND ITS BACKUPS HOLD THEM TOO.';
/** SIGN-IN COPY (0.9.2), as the SITES page says it, on and off. */
export const COPY_WORDS = {
  on: 'SIGN-IN COPY: ON. A SITE SHOWN INSIDE BROWSER ON DEBASER.SITE GETS A COPY OF YOUR SIGN-IN FROM THIS BROWSER, KEPT FOR DEBASER.SITE ALONE. SIGN-INS, BANKS AND PAYMENTS NEVER.',
  off: 'SIGN-IN COPY: OFF. A SITE SHOWN INSIDE BROWSER IS SIGNED IN ONLY WHERE IT LETS ITS OWN SIGN-IN WORK INSIDE ANOTHER SITE.',
};
/**
 * MEDIA IN ORDINARY TABS (0.9.5; SPEC-up-next.md step 8; Luke, 2026-11-30: "Build both (Recommended)"), as the SITES page says it, and
 * the plain words shown between its two presses.
 */
export const TAB_WATCH_WORDS = {
  off: 'MEDIA IN ORDINARY TABS: OFF. NOTHING YOU PLAY IN A TAB IS NOTED.',
  on: 'MEDIA IN ORDINARY TABS: ON. WHAT YOU PLAY FOR 30 SECONDS OR MORE ON YOUTUBE, THE INTERNET ARCHIVE, VIMEO, BANDCAMP, TWITCH, SOUNDCLOUD AND THREE PEERTUBE SITES IS NOTED AND HANDED TO DEBASER.SITE.',
  ask: 'ONLY ON YOUTUBE, THE INTERNET ARCHIVE, VIMEO, BANDCAMP, TWITCH, SOUNDCLOUD, VIDEO.BLENDER.ORG, FRAMATUBE.ORG AND TILVIDS.COM, IN ORDINARY TABS: WHAT YOU PLAY THERE FOR 30 SECONDS OR MORE, AS ITS ADDRESS, ITS TITLE AND HOW MANY SECONDS. NEVER THE WORDS OF A PAGE, NEVER WHAT YOU TYPE, NEVER COOKIES, NEVER A PRIVATE WINDOW, NEVER ANOTHER SITE. DEBASER.SITE KEEPS THE LINES ON YOUR ACCOUNT FOR 90 DAYS, PRIVATE TO YOU, AND LISTS THEM ON ITS PRIVACY TAB WITH CLEAR. TURN IT OFF THERE OR HERE. YOUR BROWSER ASKS YOU TOO, IN ITS OWN BOX, FOR THOSE SITES ONLY: THEY ARE NOT ADDED TO THE LIST AND ARE NEVER SHOWN INSIDE BROWSER BY THIS.',
  gone: 'MEDIA IN ORDINARY TABS: ON, BUT THE EXTENSION NO LONGER HAS YOUR BROWSER\'S LEAVE FOR SOME OF THOSE SITES (TAKEN BACK IN THE BROWSER\'S SETTINGS, OR WITH A SITE REMOVED HERE), SO NOTHING IS NOTED ON THEM. [ ASK AGAIN ] ASKS FOR THEM ONCE MORE.',
};

/** YOUR BROWSER'S OWN HISTORY (0.9.10; SPEC-bring-your-history.md step 3), as the SITES page says it. */
export const OWN_HISTORY_WORDS = {
  off: 'YOUR BROWSER\'S OWN HISTORY: OFF. NOTHING OF IT IS READ.',
  ask: 'WHILE IT IS ON, AND DEBASER.SITE IS OPEN HERE WITH YOU SIGNED IN, EVERY PAGE THIS BROWSER REMEMBERS VISITING (THE LAST 90 DAYS FIRST, THEN EACH NEW ONE) GOES TO YOUR OWN HISTORY ON DEBASER.SITE: ITS ADDRESS, ITS TITLE AND WHEN. IT IS KEPT ON THE SITE\'S SERVER AND IN ITS BACKUPS. ONLY YOUR ACCOUNT CAN READ IT. IT MAY SHAPE WHAT IS SUGGESTED TO YOU. NEVER THE WORDS OF A PAGE, NEVER COOKIES, NEVER A PRIVATE WINDOW, NEVER A SIGN-IN, BANK OR PAYMENT PAGE, NEVER AN ADDRESS ON YOUR OWN NETWORK. KEYS AND CODES ARE CUT OUT OF ADDRESSES; WORDS YOU SEARCHED FOR STAY IN THEM, AND A TITLE IS AS YOUR BROWSER HAS IT, A MAIL\'S SUBJECT TOO. NOTHING LEAVES THIS COMPUTER BEFORE YOU SAY YES.',
  on: (name, last) => 'YOUR BROWSER\'S OWN HISTORY: ON, AS ' + name + '. ' + (last === null ? 'NOTHING READ YET: OPEN DEBASER.SITE, SIGNED IN.' : 'LAST READ ' + new Date(last).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).toUpperCase() + '.'),
  gone: 'YOUR BROWSER\'S OWN HISTORY: STOPPED. YOUR BROWSER NO LONGER LETS THE EXTENSION READ IT.',
  wipe: ' WHAT IT BROUGHT IS STILL TO BE DELETED: OPEN DEBASER.SITE, SIGNED IN AS BEFORE, AND IT IS DONE.',
};

/** READ WATCH LATER AND HISTORY (0.9.6; SPEC-up-next.md step 9), as the SITES page says it. */
export const YOUTUBE_WORDS = {
  off: 'YOUTUBE.COM: NOT READ. YOUR YOUTUBE ON DEBASER.SITE CAN LIST YOUR WATCH LATER AND HISTORY ONCE THE EXTENSION MAY READ YOUTUBE.COM.',
  on: 'YOUTUBE.COM: READ ONLY WHEN YOU PRESS [ READ WATCH LATER AND HISTORY ] ON DEBASER.SITE: THOSE TWO PAGES, AS YOU ARE SIGNED IN THERE, HANDED TO THAT PAGE AND KEPT IN THIS BROWSER FOR A WEEK, NEVER ON DEBASER.SITE\'S SERVER.',
  named: 'YOUTUBE.COM: THE EXTENSION MAY READ IT ALREADY (ADDED BY NAME, OR EVERY SITE IS ON). IT READS WATCH LATER AND HISTORY ONLY WHEN YOU PRESS FOR THEM ON DEBASER.SITE.',
};

export const KEY_WORDS = {
  serverEye: 'Opens this page in BROWSER on debaser.site through the SERVER EYE: fetched by the house, never signed in, rebuilt through the lenses. The site sees the house, not you. The site name and the time are written down there.',
  tab: 'Opens this page in an ordinary tab of your browser, where every site works as usual. The lenses are in the side panel there.',
  toRoom: 'Opens debaser.site with this video or sound waiting in BROWSER\'s tray: one press there plays it in your room or adds it to the queue. Nothing plays until you press.',
  remove: 'Takes this site off the list and sets it aside: the machine and BROWSER on debaser.site no longer show it, copy its sign-in or follow a tab onto it, even with EVERY SITE on, until you ADD it again under SET ASIDE.',
  add: 'Adds this site to the list, so the machine and BROWSER on debaser.site may show it from your own browser, signed in as you, and put a lens on it. Nothing asks unless your browser withholds the extension\'s leave for every site (its site access setting); then it asks in its own box. ' + NAMED_COST,
  every: 'Lets the machine and BROWSER on debaser.site show ANY site from your own browser, signed in as you, with no ADD step for each one, like an ordinary browser. On from install (Luke, 2026-12-01: "Every site from the start"): your browser\'s install box said the extension may read and change your data on all websites, the leave it needs to show a page inside another and to put a lens on it. Nothing asks again unless your browser withholds that leave (its site access setting); then this press asks in its own box. The few lines it then runs on every page stop at their first line, reading and sending nothing, unless the page is shown directly inside a debaser.site page or the machine. Inside a debaser.site page they ask that page one fixed question, whether this is the frame BROWSER made for OWN EYE, and say nothing more unless it answers yes. Only in that one frame, and in the machine, do they tell this extension the address and title of the page, for the address box in BROWSER and the lenses. Sign-in pages, banks and payments are still never shown inside anything. The same key takes it back.',
  everyBack: 'Stops showing sites you never added, at once and with no box: each is back behind ADD, and the sign-in copies made for them go. Sites you added by name stay on the list below. The same key turns it on again, with no box.',
  keep: 'OWN WEB, for the pages OWN EYE shows inside BROWSER on debaser.site: keeps the words of each such page on your debaser.site account, private to you, so you can find and read it again. Off until you turn it on here, in two presses. The next press shows exactly what is stored; nothing is kept until you say yes.',
  keepYes: 'Turns it on, in this browser only. From now on, while BROWSER shows a page through OWN EYE, the words a reader can see on it are stored on debaser.site, private to you. Never what is typed in a box, never a password, never a page opened in an ordinary tab, never a sign-in, bank or payment page.',
  keepNo: 'Leaves it off. No page is read and nothing is kept.',
  keepStop: 'Stops keeping, at once. Pages already kept stay in OWN WEB on debaser.site until you delete them there, one page, one site or all.',
  copy: "Turns SIGN-IN COPY back on: as BROWSER on debaser.site shows a site you allowed, this browser copies that site's sign-in into a copy it keeps for debaser.site alone, so the page there is signed in as you. The copy is never sent to any other site, never to debaser.site's server, and never touches the original. Sign-in, bank and payment pages are never copied.",
  copyStop: 'Stops SIGN-IN COPY and takes every copy away at once: sites shown inside BROWSER are then signed in only where they let their own sign-in work inside another site. Your sign-ins in ordinary tabs are not touched.',
  addGroup: 'Adds every site this company signs you in across, in one press, so its sign-in works here. Nothing asks unless your browser withholds the extension\'s leave for every site (its site access setting); then it asks in its own box.',
  ownHistory: 'Shows exactly what would be read and where it would go. Nothing is read and nothing is asked until you say yes on the next press.',
  ownHistoryYes: 'Turns it on, in this browser only. Your browser then asks, in its own box, whether the extension may read its history. Say no there and it stays off.',
  ownHistoryNo: 'Leaves it off. Nothing is read.',
  ownHistoryStop: 'Stops it at once and gives your browser\'s leave back. What was brought already stays in your HISTORY on debaser.site.',
  ownHistoryDelete: 'Stops it, and deletes from debaser.site everything this browser brought. It is done by debaser.site the next time it is open here with you signed in; this page says so until then. What came any other way stays.',
  ownHistoryDeleteYes: 'Press to do it. It can\'t be undone on debaser.site; your browser\'s own history is not touched.',
  tabWatch: 'MEDIA IN ORDINARY TABS: notes what you play for 30 seconds or more on a few media sites in ordinary tabs (address, title, seconds), for your own suggestions on debaser.site. Off until you turn it on here, in two presses. The next press shows exactly what is noted; nothing happens until you say yes.',
  tabWatchYes: 'Turns it on, in this browser only. Nothing asks unless your browser withholds the extension\'s leave for every site (its site access setting); then it asks in its own box. Never the words of a page, never what you type, never cookies, never a private window.',
  tabWatchNo: 'Leaves it off. Nothing is noted.',
  youtubeRead: "Lets the extension read youtube.com, so that YOUR YOUTUBE on debaser.site can list your Watch Later and watch history. Nothing asks unless your browser withholds the extension's leave for every site (its site access setting); then it asks in its own box. It is not added to the list, never shown inside BROWSER and never given a sign-in copy by this. The two pages are read only when you press for them on debaser.site, as you are signed in on youtube.com, and only each video's name, channel and length go to that page.",
  youtubeStop: 'Stops it: the leave asked for youtube.com alone is given back (unless MEDIA IN ORDINARY TABS still uses it). Lists already kept in this browser stay until their week is up or you press FORGET THEM on debaser.site.',
  tabWatchStop: 'Stops noting, at once, and forgets what was noted here and not yet handed to debaser.site. The leave asked for those sites alone is given back. Lines already on debaser.site stay until you CLEAR them on its PRIVACY tab.',
};

/** A list of things with a key each, in words only. */
export function list(into, rows, empty) {
  into.replaceChildren();
  if (rows.length === 0) {
    const none = document.createElement('p');
    none.textContent = empty;
    into.append(none);
    return;
  }
  for (const { words, small, keys } of rows) {
    const row = document.createElement('div');
    row.className = 'row';
    const name = document.createElement('span');
    name.textContent = words;
    row.append(name);
    if (small) {
      const under = document.createElement('small');
      under.textContent = small;
      row.append(under);
    }
    for (const [label, press, about] of keys ?? []) {
      const key = document.createElement('button');
      key.textContent = '[ ' + label + ' ]';
      if (about) key.title = about;
      key.addEventListener('click', press);
      row.append(key);
    }
    into.append(row);
  }
}
