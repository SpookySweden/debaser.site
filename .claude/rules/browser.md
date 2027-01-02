---
paths:
  - "app/browser/**"
  - "app/api/see/**"
  - "app/api/extension/**"
  - "app/lib/seeing/**"
  - "app/components/seeing/**"
  - "app/components/SeeKey.tsx"
  - "extension/**"
  - "app/lib/web/safe-fetch.ts"
  - "app/lib/web/public-address.ts"
  - "scripts/*see*"
  - "docs/seeing-machine*.md"
  - "SPEC-seeing-machine.md"
---
<!-- Moved word for word from CLAUDE.md on 2026-11-27 (Luke's context system). It loads when a file in this area is opened. -->
## BROWSER, the DEBASER SEEING MACHINE (/browser; SPEC-seeing-machine.md; how it is built: docs/seeing-machine.md)
- A page is fetched because a reader asked to see it, then and there. That isn't scraping for the feed (the MEDIA rule), and it must never
  become it: no page is fetched by a job, no crawler, and none goes into `web_items`.
- What is kept: a capture they press for (KEEP PAGE), and OWN WEB (Luke, 2026-11-27, typed in the BROWSER session: "Yes, change it", to
  keeping every page he opens): pages the owner opens through the server's eye, kept on his account only, private, each as KEEP PAGE keeps a
  copy. Never a sign-in or a page that wasn't the page itself, never a form. Any page, any site, or everything can be deleted.
- OWN WEB also keeps the pages OWN EYE shows inside BROWSER (Luke, 2026-11-27: "Keep every page"; which pages never, 2026-11-28: "none"),
  for any account, behind a switch that is the EXTENSION's (`chrome.storage.local` `keep`): off for everybody, per browser, switched on
  only by two presses on the extension's own SITES page with the plain words, switched off from either side. The site can never switch
  it on, and the extension hands a page's words to nothing while it is off. The house's lines, whatever is kept: the page's visible
  words only (`visibleWords` in extension/worker.js), never the value of any box, a password, a hidden or one-time-code field, anything
  not drawn, cookies, storage or headers; only the one frame directly inside BROWSER's tab, never an ordinary tab, a frame inside a
  frame or a never-list page; private to that account; the page says it is being kept. A change to any of this re-runs
  `scripts/drive-see-own-frame.cjs` and its mutants `keepoff`, `boxes`, `nevertool` (each must fail), and changes /privacy in the same push.
- REAL PAGE (extension 0.9.0, SPEC decision 81): BROWSER's bar goes only on a tab BROWSER itself sent, never on a never-list page (it
  is taken away there), and it never asks for a name or a password. HISTORY gets each page's address, title and time as the browser
  had them, never a word of the page; the extension forgets the trip once handed back. A change to it re-runs
  `scripts/drive-see-real.cjs` and its mutants `neverbar`, `anytab`, `words`, `lostsight` (each must fail). No new extension permission without
  stopping to ask.
- FIREFOX (0.9.1, SPEC decision 82): the Firefox copy is built from the same files (`scripts/build-firefox-extension.cjs`); its one extra is
  `bridge.js` on debaser.site, top frame only, passing on only what the page posts to itself, and the worker hears it only in a copy with
  no `externally_connectable`. A change to the extension's talking, the bridge or the Firefox manifest re-runs
  `scripts/drive-see-firefox.cjs` and its mutants `bridge`, `everysite` (each must fail). Mozilla's key is Luke's, read from `.env.local` by
  `scripts/sign-firefox.cjs` only; no submit without the coordinator relaying his word.
- SIGN-IN COPY (0.9.2, SPEC decision 84; Luke, 2026-11-29: "the sign in copy but mass automated by default"): `extension/signin.js` copies a
  site's cookies, as BROWSER is about to show it inside, into a partitioned cookie keyed to debaser.site, on by default, off with STOP
  COPYING on the SITES page. Never a never-list page's cookies; never a value to the page, the site's server, a log or HISTORY; a copy
  is taken away by setting it expired in the partition, never `chrome.cookies.remove` (it takes the original too). `chrome.cookies` lives
  in signin.js alone. A copy is forgotten only once the browser let it go: after a site's leave is taken away in the browser's own
  settings it refuses the extension that site's cookies (measured, 0.9.4), so those are kept as `left` and swept when it may again. A copy ends with its original, never later, and has no time limit of its own (0.9.5; Luke, 2026-11-30,
  to a day's cap: "No time limit"; 0.9.4's day is gone). No site is left out for being one whose player debaser.site embeds (YouTube, Google, Twitch): a never-copy list for those
  was proposed for the room's THIS LINK WON'T PLAY HERE (R1130-34) and dropped at Luke's word (2026-11-30, to UP NEXT: "forget the no copy
  list and old copies taken away", then "make sure sign ins all work perfectly and by default"). A sign-in that breaks something is mended
  so it works, never fixed by leaving the site signed out. (0.9.5, R1130-34; the room's THIS LINK WON'T PLAY HERE was Google refusing the
  copies, its "cookie mismatch", measured in Luke's Edge) A site's copies are one whole set (made and followed together); the update that
  brought whole sets took every older copy once (`wholeSets`); one dynamic request rule (34001, `guardNow`) strips cookies from
  debaser.site's own requests to a copied site, frames excepted; the browser applies it only where the extension has host leave for
  debaser.site too, measured 2026-12-01, so 0.9.6 has that one host permission (Luke, 2026-12-01: "go ahead"; `OWN_ORIGINS` in sites.js,
  never allowed, named, shown or copied; S11 and its mutant `noleave`). NEVER MAKE IT WORSE (Luke, 2026-11-30: "it was working before so i
  absolutely know it is possible, persist in this"): with no copy, Edge already signs YouTube in inside BROWSER with Google's own
  SameSite=None cookies. So a site with Secure SameSite=None cookies of its own has its copy watched: if the frame never says where it is
  (frame.js, no words read), the copies go, BROWSER's tab is reloaded and the site shown with the browser's own sign-in, remembered per site
  (`signInWays`) with no time limit (Luke, 2026-11-30: "Make it so it doesn't forget after a set timeframe that can be
  annoying"), forgotten only once the lasting pieces it was remembered with are gone (signed out there), kept only if the frame then gets there. No list of names. A change to it re-runs
  `scripts/drive-see-signin.cjs` and its mutants `never`, `visible`, `unpartitioned`, `capped`, `oldsets`, `guard`, `stay`, `forget`, `month`, `leftbehind` (no verdict once BROWSER has left the tab), `noleave` (each
  must fail), and changes /privacy in the same push.
- HEAR (0.9.3, SPEC decision 85; Luke, 2026-11-30: "Yes, build it now"): `extension/hear.js` hears a debaser.site tab only after the
  reader presses the extension's toolbar key on that tab (`tabCapture`, optional, asked at the press; `offscreen` does the listening in
  `extension/off.html`), and sends that tab's page only 128 band levels, never the sound, never stored, nothing to the server. Only
  debaser.site's own top frame may ask, for its own tab. Opening the side panel by the key does not count as the press (measured), so
  the worker opens the panel itself (`action.onClicked`). Firefox drops both permissions. A change to it re-runs
  `scripts/drive-see-hear.cjs` and its mutants `nopress`, `sound` (each must fail), and changes /privacy in the same push.
- MEDIA IN ORDINARY TABS (0.9.5, SPEC-up-next.md step 8; Luke, 2026-11-30: "Build both (Recommended)"): `extension/tabwatch.js` and
  `extension/watch.js` note what plays 30 s or more in an ordinary tab on the media sites in `MEDIA_ORIGINS` (sites.js) only: address,
  title, seconds, length, never a word of the page, anything typed, cookies or a private window. Off for everybody, per browser, on
  only by two presses on the SITES page; the site can switch it off, never on. Its host leave is kept apart (`unnamed`): never in
  `allowedSites`/`isAllowed`, so never shown, framed or sign-in-copied by it; given back on STOP, copies taken first. A change to it
  re-runs `scripts/drive-see-tabwatch.cjs` and its mutants `unnamed`, `typed` (an address keeps no ?part, so nothing typed; each must fail), and changes /privacy in the same push.
- READ WATCH LATER AND HISTORY (0.9.6, SPEC-up-next.md step 9): `extension/youtube.js` reads youtube.com's Watch Later and history pages
  (its one `fetch`, as the reader is signed in) only on YOUR YOUTUBE's press on debaser.site's top frame, and hands that page each video's
  id, title, channel and length; nothing kept by the extension; a page it can't read says so, never an empty list. Its leave (www.youtube.com)
  asked by its own press on the SITES page and kept apart (`unnamed`, as above). A change to it re-runs `scripts/drive-see-youtube.cjs`
  and its mutant `guess` (must fail), and changes /privacy in the same push.
- YOUR BROWSER'S OWN HISTORY (0.9.10, SPEC-bring-your-history.md step 3; asked for 2026-12-17, to read by itself once switched on): `extension/ownhistory.js` hands debaser.site's top frame each visit's
  address, title and time, 90 days back and then each new one. Off for everybody, per browser, on only by two presses on the SITES page and
  the browser's own box (`history`, optional); the site can switch it off, never on. Never a never-list page, a home address or debaser.site;
  keys cut from addresses by the same rule as `visitAddress`, mail addresses cut from titles. To one account alone, the first that kept a hand-over.
  The extension stores how far it read, never an address. While HISTORY is paused nothing is taken, and what is visited meanwhile never comes.
  A change to it re-runs `Temp/check-own-history.cjs` and `scripts/drive-see-ownhistory.cjs` with their mutants (`before`, `never`, `anybody`,
  `frame`; each must fail), and changes /privacy in the same push.
- + ROOM in OWN EYE (0.9.6, BROWSER HOOKED IN stage 3; Luke, 2026-11-30: "the media button is basically hidden and obscured ... easily
  adding to a room or queue"): `extension/roomkey.js` draws a key on each big player only in the one frame BROWSER made in that tab (as
  its tools), never on a never-list page or an ordinary tab, when BROWSER's page asks (`room-keys`); a trusted press only says the player's
  address, to that tab's BROWSER port alone (`room-key`); BROWSER's `room-said` is written on the key (drawn only if the frame is still on the site checked against the never-list; the page can tell a key on it was pressed, never forge one or read its address). No new permission. A change to it
  re-runs `scripts/drive-see-roomkey.cjs` and its mutants `untrusted`, `anyframe`, `anytab` (each must fail).
- The only way to fetch any site is `safeFetchAnySite` (`app/lib/web/safe-fetch.ts`). SERVER sits beside everything in the house: a change to
  it, `public-address.ts`, `app/lib/seeing/server/` or the frame (`frame.ts`, `hook.ts`) runs `npm run checks -- --only check-see`, the drive
  (`scripts/drive-see.cjs`) and `scripts/see-attack-live.cjs`, and adds its guard to the attack list's MUTANTS.
- Never: a proxied sign-in page, a password box that works, anything that shows another site's sign-in as ours (D1); video or sound through
  the server; a page opened by a link alone (it waits for GO).
- The server's eye is the owner's account only until Luke opens it (`SEEING_OPEN`); `SEEING_MACHINE=off` shuts it at once.
