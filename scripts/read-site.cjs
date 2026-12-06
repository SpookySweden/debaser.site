/*
 * Reads the site - the deployed one, or a local build - and confirms what is actually in the served
 * HTML. **This is the agent's eyes for the bytes**, and it is not the only instrument: a capture is
 * readable as well (`npm run shot` writes one through the installed Chrome, `npm run panes` counts
 * the colours inside a box of it, `npm run stages` does that per render stage, and the file-reading
 * tool opens the file). What none of them does is judge an aesthetic or watch motion, and a capture is
 * evidence only if it is newer than the code it is claimed to prove. Still tracked in `scripts/` rather
 * than kept in `Temp/` as scratch - a viewer that a fresh clone does not have is not a guarantee.
 *
 *   npm run read                       the deployed site, default expectations
 *   npm run read:local                 a local `next start` on :3210
 *   npm run read -- "+ NEW POST"       expect this text to be present
 *   npm run read -- --absent "[ SHELF (" expect this text to be gone
 *   npm run read -- --ua phone --url https://debaser.site/media "text"   ask as a phone (or `--ua desktop`)
 *
 * `--ua phone|desktop` (R1201-22) sends that kind of browser's User-Agent and `Sec-CH-UA-Mobile` (`?1` phone, `?0`
 * desktop), and says which address it was served. The site's phone rule (`proxy.ts`) reads `Sec-CH-UA-Mobile` first
 * and the User-Agent without it (R1201-18). Only the addresses it forwards differ (`app/lib/phone/forward.ts`); the
 * default `/forum` is not one, so give `--url` and the text you expect. Without the flag nothing is sent or printed that
 * wasn't before.
 *
 * Why a script rather than a grep, and why it is not a matter of taste: **React wraps dynamic text in
 * HTML comments.** The player's music key is served as
 *
 *   [ <!-- -->♪<!-- --> <!-- -->MUSIC<!-- --> ]
 *
 * so grepping the raw HTML for `[ ♪ MUSIC ]` finds nothing and reports a change missing that is
 * perfectly present. That misled twice here - each time it looked like a stale deploy rather than a
 * wrong grep. Stripping `<!-- -->` before matching is the whole fix.
 *
 * The default expectations started as the two controls whose migration produced this tool: the player's
 * music key (present) and the shelf button it replaced (absent). The efficiency pass (SPEC-efficiency.md,
 * 2026-10-23) cut that music key from the docked bar, so since 2026-10-24 the defaults are the player's own
 * name and the board's main key (present), and that shelf button and the newswire's old how-to line
 * (absent). With no arguments it answers "is the site serving what the repository says it should" -
 * which is the question worth asking after every change.
 */
// The live site is debaser.site on Luke's PC since 2026-11-18 (SPEC-self-hosting.md); the Vercel address forwards there.
const DEPLOYED = 'https://debaser.site/forum';
const LOCAL = 'http://127.0.0.1:3210/forum';

/** What `--ua` sends. */
const VISITORS = {
  phone: {
    'user-agent': 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Mobile Safari/537.36',
    'sec-ch-ua-mobile': '?1',
  },
  desktop: {
    'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36',
    'sec-ch-ua-mobile': '?0',
  },
};

/** 'phone', 'desktop', or null without `--ua`. Anything else after it stops the run. */
function visitor() {
  const argv = process.argv.slice(2);
  const at = argv.indexOf('--ua');
  if (at === -1) return null;
  if (argv[at + 1] === 'phone' || argv[at + 1] === 'desktop') return argv[at + 1];
  console.error('--ua wants phone or desktop');
  process.exit(1);
}

/** What must be there, and what must not. */
function expectations() {
  const argv = process.argv.slice(2);
  const absentAt = argv.indexOf('--absent');
  const urlAt = argv.indexOf('--url');

  // Collected by *index*, not by value: `indexOf` would collapse two identical expectations and
  // promote the second one to the wrong list. The value after `--url` is the address rather than an
  // expectation, so it is skipped by position.
  const urlValueAt = urlAt === -1 ? -1 : urlAt + 1;
  const uaValueAt = argv.includes('--ua') ? argv.indexOf('--ua') + 1 : -1;

  const present = [];
  const absent = [];

  argv.forEach((arg, index) => {
    if (arg.startsWith('--') || index === urlValueAt || index === uaValueAt) return;
    if (absentAt !== -1 && index > absentAt) absent.push(arg);
    else present.push(arg);
  });

  // No arguments: the two controls this tool was written for, so the bare command is worth running.
  if (present.length === 0 && absent.length === 0) {
    return { present: ['♪ PLAYER', '+ NEW POST'], absent: ['[ SHELF (60) ]', 'POINT AT IT TO STOP'] };
  }

  return { present, absent };
}

/**
 * The address to read.
 *
 * `--url <address>` reads any route, which is how a page other than the board is checked - the tool is
 * about *this* site, not about one page of it.
 */
function target() {
  const argv = process.argv.slice(2);
  const at = argv.indexOf('--url');
  if (at !== -1 && argv[at + 1] !== undefined) return argv[at + 1];
  return argv.includes('--local') ? LOCAL : DEPLOYED;
}

(async () => {
  const url = target();
  // An /m address read with no --ua is read as a phone: a computer asking for it is sent to the desktop page (R1205-28).
  const askedPath = new URL(url).pathname;
  const kind = visitor() ?? (askedPath === '/m' || askedPath.startsWith('/m/') ? 'phone' : null);
  const { present, absent } = expectations();

  let html;
  let served;
  try {
    const response = await fetch(url, { headers: { 'cache-control': 'no-cache', ...(kind && VISITORS[kind]) } });
    served = response.url;
    if (!response.ok) {
      console.error(`${url} answered ${response.status}`);
      process.exitCode = 1;
      return;
    }
    html = await response.text();
  } catch (caught) {
    console.error(`could not reach ${url}: ${caught instanceof Error ? caught.message : 'unknown'}`);
    if (url.startsWith('http://127.0.0.1')) {
      console.error('');
      console.error('Serve it first:  npm run build && npx next start -p 3210');
    }
    process.exitCode = 1;
    return;
  }

  // The one line that matters: React's text-node comments are not part of what anybody reads.
  const readable = html.replace(/<!--.*?-->/g, '');

  console.log(`${url}  (${html.length} bytes)\n`);
  if (kind) console.log(`  asked as a ${kind}; served ${served}\n`);

  let bad = 0;

  for (const text of present) {
    const found = readable.includes(text);
    if (!found) bad += 1;
    console.log(`  ${found ? 'ok      ' : 'MISSING '} ${text}`);
  }

  for (const text of absent) {
    const found = readable.includes(text);
    if (found) bad += 1;
    console.log(`  ${found ? 'STILL   ' : 'gone    '} ${text}`);
  }

  console.log('');
  if (bad > 0) {
    console.log(`${bad} expectation(s) not met. If this is the deployed site, the change is probably`);
    console.log('uncommitted - Vercel builds from GitHub, so a local edit is invisible until it is pushed.');
    process.exitCode = 1;
    return;
  }

  console.log('the served HTML matches. This is not the same as looking at it: it says the bytes are');
  console.log('right, not that the page reads well. See read-site.cjs in scripts/README.txt.');
})();
