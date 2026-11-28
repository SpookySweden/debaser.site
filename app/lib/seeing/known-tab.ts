import { isBotCheck } from './bot-check';

/**
 * The house's sign-in, bank and payment list, as page code may hold it: a copy of `server/sign-ins.ts` (page code never reaches the server's
 * files, check-web-types), held equal to it by Temp/check-seeing.cjs. Change the two together.
 */
const SIGN_IN_HOSTS = [
  'accounts.google.com', 'accounts.youtube.com', 'myaccount.google.com', 'oauth2.googleapis.com',
  'login.microsoftonline.com', 'login.live.com', 'login.microsoft.com', 'account.microsoft.com', 'account.live.com',
  'appleid.apple.com', 'idmsa.apple.com', 'account.apple.com',
  'login.yahoo.com', 'auth.services.adobe.com', 'login.salesforce.com',
  'id.twitch.tv', 'accounts.spotify.com', 'auth.riotgames.com', 'authenticate.riotgames.com', 'account.riotgames.com', 'login.steampowered.com',
  'signin.aws.amazon.com', 'signin.ebay.com', 'signin.ebay.co.uk', 'www.paypal.com', 'paypal.com', 'checkout.stripe.com', 'dashboard.stripe.com',
  'auth.openai.com', 'login.wikimedia.org', 'auth.wikimedia.org', 'account.proton.me', 'mail.proton.me', 'vault.bitwarden.com', 'my.1password.com',
  'login.tailscale.com', 'dash.cloudflare.com', 'vercel.com/login', 'github.com/login', 'github.com/session', 'gitlab.com/users',
  'www.facebook.com/login', 'm.facebook.com/login', 'www.instagram.com/accounts', 'x.com/i/flow', 'x.com/login', 'twitter.com/login', 'www.linkedin.com/login',
  'www.linkedin.com/checkpoint', 'www.reddit.com/login', 'old.reddit.com/login', 'discord.com/login', 'www.amazon.co.uk/ap', 'www.amazon.com/ap',
] as const;
const SIGN_IN_NAMES = ['okta.com', 'oktapreview.com', 'auth0.com', 'onelogin.com', 'duosecurity.com', 'b2clogin.com', 'ping-eng.com', 'pingidentity.com'] as const;
const BANKS = ['barclays.co.uk', 'hsbc.co.uk', 'lloydsbank.co.uk', 'lloydsbank.com', 'natwest.com', 'nwolb.com', 'rbs.co.uk', 'santander.co.uk', 'halifax.co.uk', 'halifax-online.co.uk', 'nationwide.co.uk', 'monzo.com', 'starlingbank.com', 'revolut.com', 'tsb.co.uk', 'firstdirect.com', 'co-operativebank.co.uk', 'wise.com'] as const;
/** For the check that holds this copy to the server's. */
export const SIGN_IN_LISTS = { SIGN_IN_HOSTS, SIGN_IN_NAMES, BANKS };

/** The same test as the server's `refusesSignIn`: a name and every place inside it, or a host (and a path under it). */
function isSignIn(url: URL): boolean {
  const host = url.hostname.toLowerCase().replace(/\.$/, '');
  if ([...SIGN_IN_NAMES, ...BANKS].some((name) => host === name || host.endsWith(`.${name}`))) return true;
  const path = url.pathname.toLowerCase();
  return SIGN_IN_HOSTS.some((entry) => {
    const slash = entry.indexOf('/');
    return slash === -1 ? host === entry : host === entry.slice(0, slash) && (path === entry.slice(slash) || path.startsWith(`${entry.slice(slash)}/`));
  });
}

/**
 * Pages that belong in a tab of the reader's own browser (Part 3 of the daily plan, "IN A TAB as smooth as it can be"; SPEC-seeing-machine
 * decision 77): OWN EYE shows them as one big OPEN-IN-A-TAB key and a line saying why, instead of a page that comes up broken or stopped.
 * Three kinds, each a fact BROWSER can know: a sign-in, bank or payment page (the house's own list, the same one the server's eye refuses
 * and the extension never frames, copied above); a site round 1 found stops itself inside another site
 * while it works in a tab; and a page whose title says it is a site's are-you-a-person check, which BROWSER never answers (the reader can,
 * in a tab). The ONE place this list lives: a site is added here, with what was seen and when.
 */
export const KNOWN_TAB: readonly { site: string; why: string }[] = [
  // Round 1, 2026-11-28 (browser-round1-table.md): inside BROWSER it goes straight to its sign-in page, which belongs in a tab.
  { site: 'discord.com', why: 'DISCORD SHOWS ONLY ITS SIGN-IN INSIDE ANOTHER SITE, AND A SIGN-IN BELONGS IN A TAB.' },
  // Round 1: its invisible robot check fails inside the frame ("Max challenge attempts exceeded") and passes in a tab.
  { site: 'amazon.com', why: "AMAZON'S OWN ROBOT CHECK STOPS IT INSIDE ANOTHER SITE; IN A TAB IT PASSES AS USUAL." },
  { site: 'amazon.co.uk', why: "AMAZON'S OWN ROBOT CHECK STOPS IT INSIDE ANOTHER SITE; IN A TAB IT PASSES AS USUAL." },
];

export type TabReason = { kind: 'sign-in' | 'known' | 'check'; line: string };

const SIGN_IN_LINE = 'A SIGN-IN, BANK OR PAYMENT PAGE IS NEVER SHOWN INSIDE ANYTHING. IN A TAB OF YOUR BROWSER IT IS EXACTLY AS USUAL.';
const CHECK_LINE = "THIS SITE STOPPED TO ASK WHETHER YOU ARE A PERSON. BROWSER NEVER ANSWERS THOSE; IN A TAB OF YOUR BROWSER YOU CAN, AS USUAL.";

/** Why this address opens as the IN A TAB key, or null when it is shown as usual. Only http(s) pages; a bad address is null. */
export function knownTab(address: string): TabReason | null {
  let url: URL;
  try {
    url = new URL(address);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
  if (isSignIn(url)) return { kind: 'sign-in', line: SIGN_IN_LINE };
  const host = url.hostname.toLowerCase().replace(/\.$/, '');
  const known = KNOWN_TAB.find((each) => host === each.site || host.endsWith(`.${each.site}`));
  return known === undefined ? null : { kind: 'known', line: known.why };
}

/** The same key for a page the frame got to whose title is a site's are-you-a-person check (as the extension read the title). */
export function checkTab(title: string | null | undefined): TabReason | null {
  return typeof title === 'string' && isBotCheck({ title, html: '', status: null }) ? { kind: 'check', line: CHECK_LINE } : null;
}
