# The DEBASER extension on Firefox Add-ons (addons.mozilla.org, "AMO"): Luke's steps, the listing, and what each permission is for

Luke, 2026-11-29, to "Firefox only installs extensions Mozilla has signed ... How do you want to do it?": "On Mozilla's store too". So the
Firefox copy is LISTED on Mozilla's store, where anyone can find it, and Firefox puts it in and keeps it up to date from there. Mozilla's
robot checks each version in minutes; Mozilla's people may also review it, which can take days, and every update waits for that.

## Luke's steps (once; free; about 10 minutes)
1. In any browser, go to **https://addons.mozilla.org/developers/** and press **Log in** (top right). Make a Mozilla account with your email
   and a password only you keep (or sign in, if you have one). Mozilla may ask you to confirm your email and to turn on two-step sign-in:
   do both; it is your account.
2. On the Developer Hub, accept the **Firefox Add-on Distribution Agreement** if it asks (it asks once, before your first add-on).
3. Go to **https://addons.mozilla.org/developers/addon/api/key/** ("Manage API Keys" in the Developer Hub's menu) and press
   **Generate new credentials**. It shows two values: a **JWT issuer** (looks like `user:12345:678`) and a **JWT secret** (a long string).
   **The quick way (2026-12-04, Luke: "do it all with all the methods we have for me")**: on SERVER, double-click
   **`C:\DEBASER-SETUP\RUN-ME-mozilla-key.cmd`**. It opens that page, asks for the two values in its own window (nothing shows as you
   paste), writes them into `.env.local` in place of step 4, empties the clipboard, and leaves `C:\DEBASER-SETUP\mozilla-key-done.txt`
   (the time only) so the session knows. Steps 4 and 5 are then done.
4. By hand instead: on SERVER, open the file **`C:\DRIVES\G\debaser.site\.env.local`** in Notepad and add these two lines at the end, each value pasted from
   that page in place of the dots:
   ```
   AMO_JWT_ISSUER=...
   AMO_JWT_SECRET=...
   ```
   Save it. **Never paste either value into a chat**, a message or anywhere else: they let anyone publish as you. If one ever leaks, press
   "Revoke" on that same page and make new ones.
5. Tell the coordinator "the Mozilla key is in .env.local". A session then runs the signing script (below), which makes the listing and
   sends the first version. Nothing is sent before that word.

What Mozilla shows publicly: the listing text below, the licence (all rights reserved, unless you say otherwise), your developer name (the
one on your Mozilla profile; set it there to what you want readers to see), and the privacy policy.

## The script (sessions only, after Luke's word)
- `node scripts/sign-firefox.cjs`: builds the Firefox copy (`scripts/build-firefox-extension.cjs`, outside the repository), checks the
  listing, sends nothing. Without both key lines in `.env.local` it refuses before anything is built.
- `node scripts/sign-firefox.cjs --submit`: uploads it on the LISTED channel, waits for Mozilla's robot, prints its warnings, and stops if
  the robot refuses. The first time it makes the listing from `firefox-listing.json` (this folder) and sets the privacy policy; after that
  each run adds the new version. It prints the Developer Hub page where Luke sees the review's state.
- The key is read from `.env.local` only (this checkout's, then the main checkout's), never the environment or an argument, never printed.
- When the listing is public, its slug (`debaser-seeing-machine`) goes into `FIREFOX_LISTING` in `app/lib/seeing/extension-ids.ts`: the
  EXTENSION window in Firefox then shows the store's page in place of "not yet".

## Every new version, after that
The extension's manifest version goes up as always (`extension-versions.json`); then `node scripts/sign-firefox.cjs --submit`. Firefox readers
get it when Mozilla has checked it (minutes for the robot; days if a person reviews it). The EXTENSION window tells a Firefox reader whose
copy is two or more versions behind to ask Firefox for it (about:addons, the cog, "Check for Updates"); one behind it lets be, as the store
is still checking.

## Store listing (the words are in `firefox-listing.json`, which the script sends; this is what they say)
- **Name**: DEBASER SEEING MACHINE. **Slug**: debaser-seeing-machine. **Category**: Appearance. **Homepage**: https://debaser.site/browser.
- **Summary** (250 at most): the Edge listing's (README.md here).
- **Description**: the Edge listing's, for Firefox: plus that at install it may read debaser.site and only that site (that is how the two
  talk in Firefox), and the REAL PAGE line (the bar, never on a sign-in, bank or payment page; HISTORY gets addresses and titles, never words).
- **Licence**: all rights reserved (`all-rights-reserved`; Mozilla shows it on the listing). Luke may choose an open one instead.
- **Privacy policy**: a short summary and https://debaser.site/privacy.
- **Notes for the reviewers** (not public): what each part does, why the frame rules, the bridge, how to try it with no account.
- No support email is sent (Luke's address stays private); he may add one on the listing's page.

## What Firefox shows at install, and why each is there
Firefox lists what an add-on may do, and (since November 2025, required for new add-ons) what it sends.

**Permissions** (the same as the Edge copy's but the side panel, which Firefox doesn't have; it uses its sidebar, the same page):
- `declarativeNetRequestWithHostAccess`: to lift a site's "don't show me inside another site" rule, only for sites the user added (or every
  site, once the user presses ALLOW EVERY SITE), only in frames in the add-on's own page or debaser.site's BROWSER tab while it is open,
  never for a sign-in page, and only for the session. Firefox can't choose a rule by a page's headers, so in Firefox a site added by name
  has its framing headers replaced (its script-safety rules off with them, as the ADD key says), and under ALLOW EVERY SITE alone
  nothing is lifted: a rule there couldn't tell a page that refuses frames from one that doesn't, and would break the videos and widgets
  inside every shown page. A page that refuses frames says it didn't show and offers ADD, REAL PAGE and a tab.
- `scripting`: to put a lens on a page when the user presses one; in the one frame BROWSER made for a page, to do the tool the user
  presses (MEDIA, WATCHERS, SEARCH THIS, ERASE) and, only while KEEP OWN EYE'S PAGES is on, to read that page's visible words; to put
  BROWSER's bar on a REAL PAGE tab BROWSER sent. Never the value of an input, a password, a hidden field, cookies or storage.
- `cookies` (0.9.2, SIGN-IN COPY; Luke, 2026-11-29: "the sign in copy but mass automated by default"): as debaser.site's BROWSER is
  about to show a site the user allowed inside its page, to copy that site's cookies into a partitioned cookie kept for debaser.site
  alone (Firefox: the same partition key), so the framed page is signed in. Never a sign-in, bank or payment page's cookies; never a value to the page,
  to debaser.site's server or to a log; the originals never changed; STOP COPYING on the SITES page takes every copy away.
- `storage`: the settings (the KEEP OWN EYE'S PAGES switch, off by default), the site's colours, which sites it was asked about this hour.
- `activeTab`: the tab the user presses the add-on's key on, and only it.
- **"Access your data for debaser.site"** (Luke, 2026-11-29: "Allow it (Recommended)"): `bridge.js` on debaser.site's pages, top frame only.
  Firefox has no `externally_connectable`, so without it debaser.site and the add-on can't talk at all. It passes on only what
  debaser.site's page posts to itself, answers only that page, and reads nothing of it.
- Optional, asked later: any https or http site (one site, or one company's sign-in, at a time, when the user presses ADD; or every site,
  only on ALLOW EVERY SITE); `history` (only on IMPORT FROM THIS BROWSER, used once, given back at once; or, 0.9.10, while YOUR BROWSER'S OWN HISTORY is on: see README.md).
- Not in the Firefox copy: HEAR (0.9.3) uses `tabCapture` and `offscreen`, which Firefox doesn't have; `scripts/build-firefox-extension.cjs`
  drops both, and debaser.site's [ HEAR ] uses Firefox's own route there (none: Firefox shares no tab sound, so the key isn't shown).
  `hear.js`, `off.html` and `off.js` ride along unused.

**Data it sends** (`data_collection_permissions`, required; Luke, 2026-11-29: "Both, up front (Recommended)"):
- `browsingActivity`: the address and title of a page shown inside BROWSER, and of each page of a REAL PAGE trip, told to debaser.site's
  page, which keeps them in the user's own HISTORY on their account (only they read it; CLEAR empties it); the address of a page the user
  presses to send (to the site's own eye, a video to a room); and (0.9.10), only while the user has switched YOUR BROWSER'S OWN HISTORY on, each
  visited page's address, title and time, kept in that same HISTORY.
- `websiteContent`: only while the user has switched KEEP OWN EYE'S PAGES on (off by default; two presses on the add-on's own page): the
  visible words of a page shown inside BROWSER, kept on the user's account, private to them, deletable there. And on a press of a tool:
  the media addresses a page names, the outside hosts it spoke to, or the words the user selected, shown to the user and not stored.
- Both are said at install, so Firefox shows them before it goes in. Nothing else (no identity, health, financial, sign-in or location
  data). Not sold; used for nothing but this.

## Sources (read 2026-11-29)
mozilla.github.io/addons-server: topics/api/addons, auth, licenses, categories; extensionworkshop.com: firefox-builtin-data-consent.
