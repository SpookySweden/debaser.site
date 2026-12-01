/*
 * Which sites the machine may act on: the ones the reader has let it, one press each, and never the ones below.
 *
 * NEVER FRAMED (SPEC-seeing-machine.md, D1): sign-ins, banks and payments. Showing a site in a frame means lifting its no-framing header, which
 * takes away its protection against disguised clicks, so these are only ever opened in an ordinary tab. The same list the server's eye refuses
 * (app/lib/seeing/server/sign-ins.ts); Temp/check-see-extension.cjs holds the two together.
 */
export const NEVER_HOSTS = [
  'accounts.google.com',
  'accounts.youtube.com',
  'myaccount.google.com',
  'oauth2.googleapis.com',
  'login.microsoftonline.com',
  'login.live.com',
  'login.microsoft.com',
  'account.microsoft.com',
  'account.live.com',
  'appleid.apple.com',
  'idmsa.apple.com',
  'account.apple.com',
  'login.yahoo.com',
  'auth.services.adobe.com',
  'login.salesforce.com',
  'id.twitch.tv',
  'accounts.spotify.com',
  'auth.riotgames.com',
  'authenticate.riotgames.com',
  'account.riotgames.com',
  'login.steampowered.com',
  'signin.aws.amazon.com',
  'signin.ebay.com',
  'signin.ebay.co.uk',
  'www.paypal.com',
  'paypal.com',
  'checkout.stripe.com',
  'dashboard.stripe.com',
  'auth.openai.com',
  'login.wikimedia.org',
  'auth.wikimedia.org',
  'account.proton.me',
  'mail.proton.me',
  'vault.bitwarden.com',
  'my.1password.com',
  'login.tailscale.com',
  'dash.cloudflare.com',
  'vercel.com/login',
  'github.com/login',
  'github.com/session',
  'gitlab.com/users',
  'www.facebook.com/login',
  'm.facebook.com/login',
  'www.instagram.com/accounts',
  'x.com/i/flow',
  'x.com/login',
  'twitter.com/login',
  'www.linkedin.com/login',
  'www.linkedin.com/checkpoint',
  'www.reddit.com/login',
  'old.reddit.com/login',
  'discord.com/login',
  'www.amazon.co.uk/ap',
  'www.amazon.com/ap',
];
export const NEVER_NAMES = [
  'okta.com',
  'oktapreview.com',
  'auth0.com',
  'onelogin.com',
  'duosecurity.com',
  'b2clogin.com',
  'ping-eng.com',
  'pingidentity.com',
  'barclays.co.uk',
  'hsbc.co.uk',
  'lloydsbank.co.uk',
  'lloydsbank.com',
  'natwest.com',
  'nwolb.com',
  'rbs.co.uk',
  'santander.co.uk',
  'halifax.co.uk',
  'halifax-online.co.uk',
  'nationwide.co.uk',
  'monzo.com',
  'starlingbank.com',
  'revolut.com',
  'tsb.co.uk',
  'firstdirect.com',
  'co-operativebank.co.uk',
  'wise.com',
];

/** Names that are many people's: under one of these, a site is the name one further in. */
const SHARED = ['github.io', 'gitlab.io', 'vercel.app', 'netlify.app', 'pages.dev', 'workers.dev', 'web.app', 'firebaseapp.com', 'herokuapp.com', 'blogspot.com', 'wordpress.com', 'tumblr.com', 'substack.com', 'neocities.org', 'itch.io', 'glitch.me', 'repl.co', 'replit.app', 'onrender.com', 'fly.dev', 'azurewebsites.net', 'cloudfront.net', 'amazonaws.com', 'myshopify.com', 'surge.sh', 'deno.dev', 'ngrok.io', 'ngrok-free.app', 'trycloudflare.com', 'medium.com', 'livejournal.com', 'weebly.com', 'wixsite.com', 'bandcamp.com', 'carrd.co', 'notion.site', 'github.dev', 'githubusercontent.com'];

/** The last two names of a host, or three for the common second-level endings and the shared ones; an address in numbers is itself. */
export function siteOf(hostname) {
  const host = hostname.toLowerCase().replace(/\.$/, '');
  if (/^[\d.]+$/.test(host) || host.includes(':')) return host;
  const parts = host.split('.');
  const shared = SHARED.find((each) => host === each || host.endsWith('.' + each));
  if (shared !== undefined && host !== shared) return parts.slice(-(shared.split('.').length + 1)).join('.');
  const three = parts.length > 2 && /^(?:co|com|org|net|ac|gov|edu|ne|or|go)$/.test(parts[parts.length - 2]) && parts[parts.length - 1].length === 2;
  return parts.slice(three ? -3 : -2).join('.');
}

export function neverFramed(address) {
  let url;
  try {
    url = new URL(address);
  } catch {
    return true;
  }
  const host = url.hostname.toLowerCase().replace(/\.$/, '');
  if (NEVER_NAMES.some((name) => host === name || host.endsWith('.' + name))) return true;
  const path = url.pathname.toLowerCase();
  return NEVER_HOSTS.some((entry) => {
    const slash = entry.indexOf('/');
    return slash === -1 ? host === entry : host === entry.slice(0, slash) && (path === entry.slice(slash) || path.startsWith(entry.slice(slash) + '/'));
  });
}

/** What was typed, as an address: http or https, no name or password in it, never a page of this browser's own. */
export function readAddress(text) {
  const typed = String(text).trim();
  if (typed === '' || typed.length > 4000 || /\s/.test(typed)) return null;
  const scheme = /^([a-z][a-z0-9+.-]*):(?!\d+(?:[/?#]|$))/i.exec(typed)?.[1].toLowerCase();
  if (scheme !== undefined && scheme !== 'http' && scheme !== 'https') return null;
  try {
    const url = new URL(scheme === undefined ? 'https://' + typed : typed);
    if (url.username !== '' || url.password !== '' || !url.hostname.includes('.')) return null;
    return url.href;
  } catch {
    return null;
  }
}

/** The leave asked for one site: its name and everything under it, so a page that moves to www. still opens. */
/** The site whose BROWSER page may show added sites in its own tabs. */
export const SITE = 'https://debaser.site';

/**
 * Sites whose pages stop themselves in a frame, or play nothing there (YouTube's videos: a white page): opened in an ordinary tab, with the lenses in
 * the side panel.
 */
export const TAB_SITES = ['youtube.com', 'youtu.be', 'x.com', 'twitter.com', 'instagram.com', 'facebook.com', 'tiktok.com'];
export function inATab(address) {
  try {
    const host = new URL(address).hostname.toLowerCase();
    return TAB_SITES.some((site) => host === site || host.endsWith('.' + site));
  } catch {
    return false;
  }
}

/**
 * Sites that share one sign-in: adding one offers the rest, in one press and one box of the browser's. From each company's own sites (Google's
 * country domains are left to a press of their own: they are many, and each is asked for by name). Each stays removable on its own.
 */
export const SIGN_IN_GROUPS = [
  { name: 'GOOGLE', sites: ['google.com', 'youtube.com', 'gmail.com', 'youtube-nocookie.com', 'googleusercontent.com', 'ytimg.com', 'ggpht.com', 'blogger.com', 'google.co.uk'] },
  { name: 'MICROSOFT', sites: ['microsoft.com', 'live.com', 'office.com', 'outlook.com', 'bing.com', 'xbox.com', 'microsoftonline.com', 'sharepoint.com', 'onedrive.com'] },
  { name: 'APPLE', sites: ['apple.com', 'icloud.com'] },
  { name: 'META', sites: ['facebook.com', 'instagram.com', 'messenger.com', 'threads.com', 'whatsapp.com'] },
  { name: 'AMAZON', sites: ['amazon.com', 'amazon.co.uk', 'primevideo.com', 'audible.co.uk', 'audible.com'] },
];
export const groupOf = (site) => SIGN_IN_GROUPS.find((group) => group.sites.includes(site)) ?? null;
/** The origins a set of sites is asked for under: one box of the browser's for all of them. */
export const originsOfAll = (sites) => [...new Set(sites.flatMap(originsOf))];

export const originsOf = (site) => (/^[\d.]+$/.test(site) ? ['https://' + site + '/*', 'http://' + site + '/*'] : ['https://' + site + '/*', 'https://*.' + site + '/*', 'http://' + site + '/*', 'http://*.' + site + '/*']);

/**
 * MEDIA IN ORDINARY TABS (0.9.5; SPEC-up-next.md step 8; Luke, 2026-11-30: "Build both (Recommended)"): the media sites whose ordinary
 * tabs may note what plays, while the reader's own switch is on. The same list as debaser.site's (`app/lib/watch/tab-watch-lines.ts`) and
 * its database's (`tab_watch_site`). Https only.
 */
export const MEDIA_NAMES = ['youtube.com', 'youtu.be', 'archive.org', 'vimeo.com', 'bandcamp.com', 'twitch.tv', 'soundcloud.com'];
export const MEDIA_HOSTS = ['video.blender.org', 'framatube.org', 'tilvids.com'];
export const MEDIA_ORIGINS = [...MEDIA_NAMES.flatMap((name) => ['https://' + name + '/*', 'https://*.' + name + '/*']), ...MEDIA_HOSTS.map((host) => 'https://' + host + '/*')];

/** Which media site an address is on, by debaser.site's names for them, or null. */
export function mediaSite(address) {
  let url;
  try {
    url = new URL(address);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' || url.username !== '' || url.password !== '' || (url.port !== '' && url.port !== '443')) return null;
  const host = url.hostname.toLowerCase();
  const on = (name) => host === name || host.endsWith('.' + name);
  if (on('youtube.com') || on('youtu.be')) return 'youtube';
  if (on('archive.org')) return 'archive';
  if (on('vimeo.com')) return 'vimeo';
  if (on('bandcamp.com')) return 'bandcamp';
  if (on('twitch.tv')) return 'twitch';
  if (on('soundcloud.com')) return 'soundcloud';
  return MEDIA_HOSTS.includes(host) ? 'peertube' : null;
}

/**
 * One address per thing (as debaser.site's `tabAddress`): a YouTube video as watch?v=<id>, anything else without its #part or its ?part, so
 * nothing typed (a search) ever rides along; every one of these sites keeps the thing's id in the path. A YouTube page that isn't a video
 * (its search results, a channel, the front page, with a miniplayer playing) gives no address at all.
 */
export function mediaAddress(address) {
  const site = mediaSite(address);
  if (site === null) return null;
  const url = new URL(address);
  url.hash = '';
  if (site !== 'youtube') {
    url.search = '';
    return url.href;
  }
  const host = url.hostname.toLowerCase();
  const path = url.pathname.split('/').filter(Boolean);
  const id = host === 'youtu.be' || host.endsWith('.youtu.be') ? path[0] : path[0] === 'watch' ? url.searchParams.get('v') : ['shorts', 'live', 'embed', 'v'].includes(path[0] ?? '') ? path[1] : null;
  return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? 'https://www.youtube.com/watch?v=' + id : null;
}

/**
 * Leave the extension asked for only for a feature of its own (MEDIA IN ORDINARY TABS, 0.9.5), never a site added by name: kept in
 * `unnamed` as { site: { for: ['watch'], origins } }. Those origins are left out of every "added by name" and "allowed" answer below, so
 * such a site is never framed inside BROWSER or OWN EYE, never given a SIGN-IN COPY, never a REAL PAGE, and never on the SITES list.
 * Adding it by name later (`nameSites`) makes it an ordinary added site.
 */
export async function unnamedSites() {
  const kept = (await chrome.storage.local.get('unnamed')).unnamed;
  return typeof kept === 'object' && kept !== null && !Array.isArray(kept) ? kept : {};
}
const unnamedOrigins = async () => Object.values(await unnamedSites()).flatMap((each) => (Array.isArray(each?.origins) ? each.origins : []));
/** Whether an origin as the browser lists it covers a host (https only). */
const covers = (origin, host) => {
  const found = /^https:\/\/(\*\.)?([^/*]+)\//.exec(origin);
  return found !== null && (host === found[2] || (found[1] !== undefined && host.endsWith('.' + found[2])));
};
/**
 * Sites just added by name, by any key: no longer kept apart as `unnamed`. Only a whole one: adding one artist's page on bandcamp.com by name
 * leaves the rest of bandcamp.com apart.
 */
export async function nameSites(sites) {
  const unnamed = await unnamedSites();
  const left = Object.fromEntries(Object.entries(unnamed).filter(([site]) => !sites.some((named) => named === site || site.endsWith('.' + named))));
  if (Object.keys(left).length !== Object.keys(unnamed).length) await chrome.storage.local.set({ unnamed: left });
}

/**
 * debaser.site's own leave (0.9.6; Luke, 2026-12-01: "go ahead"), given at install: the browser applies SIGN-IN COPY's request rule (34001,
 * signin.js) only where the extension has leave for the page making the request too, so the room is kept from copies from the first second.
 * Never a site added, shown, framed or copied by it: it never counts as allowed or named.
 */
export const OWN_ORIGINS = [SITE + '/*'];

/**
 * (0.9.7) The lists the extension keeps itself, now that every site's leave is held from install and the browser no longer records one site's
 * leave apart: `named`, the sites added by name (their script-safety rules lifted inside BROWSER and OWN EYE, decision 67); `aside`, the sites
 * REMOVE set aside (a leave held from install can't be given back by the extension), never shown, framed, copied or followed until ADD.
 */
const keptList = async (key) => {
  const kept = (await chrome.storage.local.get(key))[key];
  return Array.isArray(kept) ? kept.filter((each) => typeof each === 'string') : [];
};
export const asideSites = () => keptList('aside');

export async function allowedSites() {
  const [all, apart, named, aside] = await Promise.all([chrome.permissions.getAll(), unnamedOrigins(), keptList('named'), keptList('aside')]);
  const sites = new Set(named);
  // Sites added by name before 0.9.7 (or while the browser withholds every site): each its own leave, as the browser lists it.
  for (const origin of all.origins ?? []) {
    if (apart.includes(origin) || OWN_ORIGINS.includes(origin)) continue;
    const host = /^https:\/\/(?:\*\.)?([^/*]+)\//.exec(origin)?.[1];
    if (host !== undefined) sites.add(siteOf(host));
  }
  return [...sites].filter((site) => !aside.includes(site)).sort();
}

/** Allowed, by name or because every site is (below), and not set aside. Leave asked for only to note media (`unnamed`) never counts. */
export const isAllowed = async (address) => {
  const site = siteOf(new URL(address).hostname);
  if ((await keptList('aside')).includes(site)) return false;
  if (!(await chrome.permissions.contains({ origins: ['https://' + site + '/*'] }))) return false;
  const apart = [...(await unnamedOrigins()), ...OWN_ORIGINS];
  if (await everySite()) return true;
  if ((await keptList('named')).includes(site)) return true;
  return ((await chrome.permissions.getAll()).origins ?? []).some((origin) => !apart.includes(origin) && covers(origin, site));
};

/**
 * EVERY SITE (Luke, 2026-12-01: "Every site from the start", superseding 2026-11-27's "One optional key"): the leave for every site is in the
 * manifest, held from install with nothing asking. [ TAKE IT BACK ] is the extension's own switch (`everyOff`), so only the sites added by name are
 * shown again, with no box either way. A browser that withholds the leave (its site access set to "on click" or to some sites) is the one case
 * the old press still asks for: EVERY_SITE stays in optional_host_permissions for it.
 */
export const EVERY_SITE = ['https://*/*', 'http://*/*'];
export const everyHeld = async () => chrome.permissions.contains({ origins: ['https://*/*'] });
export const everySite = async () => (await everyHeld()) && (await chrome.storage.local.get('everyOff')).everyOff !== true;

/**
 * ADD by name: the browser is asked first, in the press itself (a box only where the leave isn't held; under every site it answers yes at once),
 * then the site goes on the extension's own list and off the set-aside one. Says whether it was added.
 */
export async function addByName(sites) {
  if (!(await chrome.permissions.request({ origins: originsOfAll(sites) }))) return false;
  const [named, aside] = await Promise.all([keptList('named'), keptList('aside')]);
  await chrome.storage.local.set({ named: [...new Set([...named, ...sites])].sort(), aside: aside.filter((site) => !sites.includes(site)) });
  // (0.9.5) A site whose leave was asked only to note media is now added by name, as any other.
  await nameSites(sites);
  return true;
}

/** REMOVE: off the list, set aside, and its own leave given back where the browser lets it (one held from install it doesn't). */
export async function removeByName(site) {
  const [named, aside] = await Promise.all([keptList('named'), keptList('aside')]);
  await chrome.storage.local.set({ named: named.filter((each) => each !== site), aside: [...new Set([...aside, site])].sort() });
  await chrome.permissions.remove({ origins: originsOf(site) }).catch(() => false);
}

/** EVERY SITE on or off, the extension's own switch; on asks the browser only where it withholds the leave. */
export async function setEverySite(on) {
  if (on && !(await chrome.permissions.request({ origins: EVERY_SITE }))) return false;
  await chrome.storage.local.set({ everyOff: !on });
  return true;
}
/** Added by name: on the list itself, whatever EVERY SITE says. */
export const isNamed = async (address) => (await allowedSites()).includes(siteOf(new URL(address).hostname));

/**
 * What a page shown here is told in place of its own no-framing line: it may be framed by itself, by BROWSER's page and by the machine's, and by
 * the sites named beside them (the ones added by name, as before), each directly. A page it frames in turn is told the same, so a page shown
 * here can't put a third site inside itself with that site's protection gone. `id` is the extension's id, or (0.9.1, Firefox, where each
 * browser gives it its own address) its whole address.
 */
export const framedBy = (id, sites = []) =>
  ["frame-ancestors 'self'", SITE, id.includes('://') ? id : 'chrome-extension://' + id, ...sites.slice(0, 100).flatMap((site) => (/^[\d.]+$/.test(site) ? ['https://' + site] : ['https://' + site, 'https://*.' + site]))].join(' ');

/**
 * What a page's own Content-Security-Policy says besides who may frame it: its script-safety rules. A page whose one policy holds both can't be
 * framed and keep them (a header is kept or replaced whole), so it is shown here only when its site was added by name (decision 67).
 */
export const PROTECTS = ['*-src*', '*base-uri*', '*form-action*', '*sandbox*', '*upgrade-insecure-requests*', '*trusted-types*', '*block-all-mixed-content*'];
