# The DEBASER extension in the Edge Add-ons store (and the Chrome Web Store, kept for later): what to paste and press

Prepared 2026-11-27. Luke: "Yes, prepare it"; "need the extension to be easier to download and update"; to which stores: "Edge Add-ons
store,Firefox, straight from our site,Bookmarks-bar key (no install)" (the Chrome Web Store not chosen); who finds it: "Unlisted / hidden
(Recommended)"; the icon: "generate a text icon for debaser". The developer account and the publishing are Luke's. Everything here is written
from the extension as it is (`extension/`, version in its manifest); change this file when it changes. Store rules checked 2026-11-27 against
Microsoft's and Google's own pages (Sources, below).

Firefox (Luke, 2026-11-29: "On Mozilla's store too"): its own page, `firefox.md` in this folder (Luke's account and key steps, the listing
in `firefox-listing.json`, and what each permission is for there).

## What is ready
- **The zip for the store**: https://debaser.site/api/extension/store-zip (always the version the site runs). The extension as people load it
  by hand, but its manifest has no `key` line (a store gives the extension its own id). No `update_url`; "Chrome" is in neither its name nor
  its description.
- **The logo**: `edge-logo-300.png` in this folder (300 x 300, Edge's size). The extension's own icons are in the zip (16, 32, 48, 128).
  Both are Luke's text icon: the word DEBASER in the site's face and inks, made by `scripts/make-text-icon.cjs` (his exception, art.md).
  Black on a Daffodil square is the icon: Luke's choice (2026-11-27, asked the yellow square or no field behind the word: "Yellow square
  (Recommended)"). `icon-128-transparent.png` beside it is the look he did not choose, kept only to show it; nothing uses it.
- **The tile**: `tile-440x280.png` in this folder (optional in Edge; the same text).
- **The screenshots**: `store-*.png` in this folder, 1280 x 800, pretend sites (Edge takes up to 6, and none are required).
- **The words**: under Store listing and Privacy tab, below.

## Edge Add-ons: Luke's steps (on a phone or a computer; free)
**The quick way on SERVER (2026-12-04, Luke: "do it all with all the methods we have for me")**: double-click
**`C:\DEBASER-SETUP\RUN-ME-edge-upload.cmd`**. It fetches the newest store zip to `C:\DEBASER-SETUP\edge-store\` (with the logo, tile,
screenshots and this page as `WHAT-TO-PASTE.md`), opens Partner Center and that folder, and shows four steps; the steps below are the long form.
1. Open https://partner.microsoft.com/dashboard/microsoftedge and sign in with a Microsoft account. Register as a developer: there is no fee.
2. Press **Create new extension**. Upload the zip: download https://debaser.site/api/extension/store-zip first, then choose that file.
3. **Availability**: choose **Hidden** (only people with the link find it: the EXTENSION window on debaser.site gives the link). Markets: all.
4. **Properties**: category **Productivity**. Privacy policy: **https://debaser.site/privacy** (needed: it sends a page's address to
   debaser.site when the reader presses to send one). Website: **https://debaser.site**. Support contact: an e-mail address of your choosing.
5. **Store listings**, language English: paste the **Description** below (Edge wants 250 to 10,000 characters: it has enough). Logo:
   `edge-logo-300.png`. Small promotional tile: `tile-440x280.png`. Screenshots: the five `store-*.png`. Search terms (optional, up to 7,
   30 characters each): debaser, reader mode, lenses, x-ray, low-fi, comic. The short description comes from the extension itself: nothing to
   paste.
6. **Privacy**: paste the single purpose, each permission's reason, "No" to remote code, and the data answers, all below.
7. **Submit**. In **Notes for certification** paste: "No account is needed. Press the extension's toolbar key on any https page: the side
   panel opens with the lenses (READER, X-RAY, LOW-FI, YOUR THEME). Its own page ([ SITES ]) lists the sites it may act on; it asks for no
   site: it holds every site from install (the companion site, debaser.site, can show any site from the user's own browser, signed in as
   them); a page opened once on install says so and carries the SIGN-IN COPY switch. Sites added by name there have their script-safety
   rules lifted inside BROWSER; [ TAKE IT BACK ] there narrows it to those sites. debaser.site's own requests to a site whose sign-in is copied go with no cookies (a request rule). The cookies permission is for SIGN-IN
   COPY: when debaser.site's BROWSER shows a site the user allowed inside its page, that site's cookies are copied into a partitioned cookie
   kept for debaser.site alone, inside the browser; never sent anywhere; [ STOP COPYING ] on the SITES page removes every copy. The
   tabCapture (optional) and offscreen permissions are for HEAR: on debaser.site, the music bar's [ HEAR ] key asks the user to press the
   extension's toolbar key on that tab; only then does a hidden extension page take that one tab's sound, play it on, and hand that
   debaser.site page 128 loudness numbers for its sound graph; the sound is never sent, recorded or stored. Without a debaser.site tab
   asking, the toolbar key opens the side panel as before." Microsoft says certification takes up to seven business days.
8. When it is published, the **Extension overview** page shows its store address. Its id is the 32 letters at the end of that address: send
   it to the coordinator (or the BROWSER session).

## When the id comes in (the BROWSER session)
Put it in `app/lib/seeing/extension-ids.ts` as `EDGE_STORE_ID`, and push. The site then talks to whichever copy is in (the store's before the
zip's), and in Edge the EXTENSION window offers **[ GET IT FROM THE EDGE ADD-ONS STORE ↗ ]** first, the folder and the zip under OR BY HAND.
Chrome keeps the by-hand route (CHOOSE AN EMPTY FOLDER, or the zip). A store copy updates itself.

## Every new version, after that
Each new version of the extension has to be uploaded to the store as a new package (step 2, on the extension's **Packages** page) and is
reviewed again; then every store copy updates itself. While the store reviews it, a store copy exactly one version behind the site's isn't
told to update (the window says the store is still checking); one two versions behind is told UPDATE IT FIRST again. So each new version
means Luke uploading the store zip once more.

## The Chrome Web Store (not chosen, 2026-11-27: kept as it was for later; not built further)
Asked again the same day ("prepare the Chrome Web Store listing the same way as Edge's?"), Luke: "not now actually because chrome costs
money to have an extension i think" (SPEC-seeing-machine.md, decision 63).
The same zip, words and pictures would do, with Chrome's own rules: the icon 128 x 128 (in the zip already), at least one screenshot, a
one-off registration fee, review from a few days to a few weeks; https://chrome.google.com/webstore/devconsole. Its id would go in
`CHROME_STORE_ID`, and Chrome would then offer that store first in the same way.

## Store listing
**Name**: DEBASER SEEING MACHINE

**Summary** (132 at most): Websites inside debaser.site's BROWSER, signed in as you, through its lenses: reader, x-ray, low-fi, your theme.

**Description**:
The companion to BROWSER on debaser.site, the site of the comic Debaser.

BROWSER shows other websites inside debaser.site. With this extension it shows them as your own browser does, signed in as you, where a
site lets its sign-in work inside another site; and it puts the machine's lenses on any page: READER (the words alone), X-RAY (how a page
is built), LOW-FI (plain, in the site's colours) and YOUR THEME.

- It acts on every site from install, less any you set aside with REMOVE on its own page, and on the tab you press its key on; TAKE IT
  BACK there narrows it to the sites you added by name. YOUR BROWSER'S BOX SAYS "ALL WEBSITES" BECAUSE BROWSER ON DEBASER.SITE CAN SHOW ANY SITE FROM YOUR OWN BROWSER, SIGNED IN AS YOU: IT COPIES THAT SITE'S SIGN-IN INTO A COPY YOUR BROWSER KEEPS APART FOR DEBASER.SITE, SENT ONLY TO THAT SITE, NEVER TO DEBASER.SITE'S SERVER. NEVER ON THE SIGN-IN, BANK AND PAYMENT SITES ON ITS LIST, NEVER YOUR PASSWORD, NEVER WHAT YOU TYPE INTO A PAGE. SWITCH SIGN-IN COPY OFF, OR TAKE EVERY SITE BACK, ON ITS SITES PAGE. Adding a site that shares a sign-in (Google, Microsoft, Apple,
  Meta, Amazon) offers the rest of that company's sites, named first.
- A site added by name is shown even when that means switching off its own script-safety rules (its Content-Security-Policy) while it is
  inside BROWSER; some sites only show that way. Every site alone never does that.
- It never reads your passwords, and sign-in pages are never shown inside anything: you sign in on the site itself. SIGN-IN COPY (on
  until you press STOP COPYING on its own page): as BROWSER shows a site you allowed inside debaser.site, it copies that site's cookies
  into a copy your browser keeps for debaser.site alone, so the page there is signed in as you; never a sign-in, bank or payment page's,
  never sent to any other site or to debaser.site's server, and debaser.site is told only how many. (0.9.5) A site that is already
  signed in inside debaser.site by your browser itself, and refuses to open there with a copy beside it (YouTube, Google), has its copy
  taken away by itself and is shown with your browser's own sign-in.
- It tells debaser.site only its version, its settings, whether the page in front of you may be shown, the address and title of a page
  it is showing inside BROWSER (for the address box and your HISTORY there), and what you press to send (a page to look at through the
  site's own eye, a video to a room).
- Four of BROWSER's tools work on a page it shows there, each when you press its key: MEDIA (the videos and sounds the page names),
  WATCHERS (the outside hosts the page spoke to), SEARCH THIS (the words you selected) and ERASE (hides the part you press). What they
  find is shown to you in BROWSER and stored nowhere.
- KEEP OWN EYE'S PAGES is off until you turn it on in two presses on the extension's own page. While it is on, the words you can see on
  each page shown inside BROWSER are stored on your debaser.site account, private to you, so you can find and read the page again
  (OWN WEB). Never what is typed in a box, never a password, never a page in an ordinary tab. STOP KEEPING turns it off at once.
- IMPORT FROM THIS BROWSER offers the sites your browser has been to in the last 30 days; the browser asks first, and the permission is given
  back at once. Nothing of it leaves your browser.
- REAL PAGE (since 0.9.0): BROWSER can send its own tab to the page itself, with BROWSER's bar along the top; the bar is never put on a
  sign-in, bank or payment page, nor in a tab BROWSER didn't send. Back on BROWSER, the address and title of each page of that trip go into
  your HISTORY there; never a word of the pages.
- HEAR (since 0.9.3): debaser.site's sound graph can move with a debaser.site tab's own sound with no "sharing this tab" strip, after you
  press [ HEAR ] there and then this extension's toolbar key on that tab (the first time your browser asks first). Only how loud each band
  of pitch is reaches that page; the sound is never sent, recorded or kept, and no other tab is ever heard.
- MEDIA IN ORDINARY TABS (since 0.9.5): off until you turn it on in two presses on the extension's own SITES page, after the plain words
  (your browser asks you too, for the media sites alone). While it is on, what you play for 30 seconds or more in an ordinary tab on
  YouTube, the Internet Archive, Vimeo, Bandcamp, Twitch, SoundCloud, video.blender.org, framatube.org or tilvids.com is noted as its
  address, title, seconds played and length, and handed to debaser.site, which keeps it on your account for 90 days, private to you, for
  your own suggestions there. Never a word of the page, never what you type, never cookies, never a private window, never another site.
  Those sites are not added to the list by this, and never shown inside BROWSER by it. STOP NOTING turns it off and forgets what is held.

## Privacy tab
**Single purpose**: the companion to debaser.site: shows websites the user chooses inside debaser.site's BROWSER, signed in as the user,
changes how a page looks (lenses) when the user asks, lets debaser.site's sound graph hear its own tab when the user presses for it, and,
when the user switches it on, notes what they play on a few media sites for their own suggestions on debaser.site.

**Permission reasons**:
- `declarativeNetRequestWithHostAccess`: to lift a site's "don't show me inside another site" rule, only for sites the user added (or every
  site, held from install, while TAKE IT BACK is not pressed), only in frames in the extension's own page or debaser.site's BROWSER tab while it is open,
  and never for a sign-in page. The rule lasts only for the session. (0.9.5) One more rule, kept while sign-ins are copied: debaser.site's
  own requests to a site whose sign-in is copied (a player script, a picture) go with no cookies, so only the framed page gets the copy;
  (0.9.6) the browser applies it only with leave for debaser.site too, so the extension has that one host permission (below). A site's script-safety rules (the rest of its Content-Security-Policy)
  are switched off only for a site the user added by name, and the ADD key says so.
- `scripting`: to put a lens on a page when the user presses one (it changes how the page looks); and, only in the one frame
  debaser.site's BROWSER made for the page, to do the tool the user presses there (list the media the page names, the outside hosts it
  spoke to, the words the user selected, or hide the part the user presses) and, only while the user has switched KEEP OWN EYE'S PAGES
  on, to read the words shown on that page. It never reads the value of an input, a password, a hidden field, cookies or storage.
- `cookies` (0.9.2, SIGN-IN COPY; Luke, 2026-11-29: "the sign in copy but mass automated by default"): as debaser.site's BROWSER is
  about to show a site the user allowed inside its page, to copy that site's cookies into a partitioned cookie kept for debaser.site
  alone (Chrome/Edge 119+), so the framed page is signed in. Never a sign-in, bank or payment page's cookies; never a value to the page,
  to debaser.site's server or to a log; the originals never changed; STOP COPYING on the SITES page takes every copy away. (0.9.5) Each
  copy ends when its original does, never later, and goes when the user signs out of that site (0.9.4 capped it at a day). A site's
  leave taken away in the browser's own settings: the browser then refuses the extension that site's cookies, so its copies stay until
  their originals' own end, or are taken away as soon as the browser allows it again (and at each start). A site's copies are one set,
  and the update took every older copy away once. A copy the site refuses (its framed page never opens) is taken away at once and the tab opened again
  without it; the extension remembers that for the site (its name and the names of its cookies, never a value), with no time limit, until the user
  signs out of it.
- Optional `tabCapture` (0.9.3, HEAR; Luke, 2026-11-30: "Yes, build it now"): asked for, and used, only when the user presses the
  extension's toolbar key on a debaser.site tab whose sound graph asked to hear it ([ HEAR ]); takes that one tab's sound, never another's.
- `offscreen` (0.9.3, HEAR): the hidden extension page that holds that tab's sound, plays it on to the user (capturing mutes a tab), and
  measures how loud each of 128 bands of pitch is for debaser.site's sound graph in that tab. Never recorded, stored or sent anywhere.
- `scripting`, also (0.9.6, + ROOM): only while debaser.site's BROWSER asks for it, in the one frame it made for the page (as its tools
  above), a "+ ROOM" key on the corner of each big video or player. A press the browser itself reports (never one made by the page's
  script) tells that BROWSER page the player's address; BROWSER's short answer is written on the key. It reads nothing of the page but its
  players' addresses and sizes, and keeps nothing but how the keys look in that tab.
- `scripting`, also (0.9.5, MEDIA IN ORDINARY TABS; Luke, 2026-11-30: "Build both (Recommended)"): only while the user has switched it on
  on the extension's own page, a small script (watch.js) in the top frame of ordinary tabs on nine media sites, which counts how many
  seconds a video or sound played there and tells the extension that, with the page's address, title and the thing's length. It reads
  no words of the page, nothing typed, no cookies or storage.
- `sidePanel`: the lenses beside an ordinary tab.
- `storage`: the user's settings (the KEEP OWN EYE'S PAGES switch among them, off by default), the site's colours, and which sites it was
  asked about this hour.
- `activeTab`: the tab the user presses the extension's key on, and only it.
- Host permissions for every https and http site (0.9.7; the store justification): debaser.site's BROWSER shows any site the user opens
  there from the user's own browser, signed in as them, inside its page. That needs leave on whatever site the user opens: to lift that
  page's no-framing line in BROWSER's frame alone, to copy its sign-in into a cookie the browser keeps apart for debaser.site (sent only to
  that site, never to debaser.site's server; never a sign-in, bank or payment site's), to follow BROWSER's own tab through the site and its
  sign-in hop with BROWSER's bar, and to put a lens on the page. A narrower list can't serve it: the user, not the extension, picks the
  sites, and asking per site was the box the user chose to remove (Luke, 2026-12-01: "Every site from the start"). It never reads a
  password or what is typed into a page. The user can narrow it on the extension's own page (TAKE IT BACK: only sites added by name; REMOVE:
  a site set aside) or in the browser's own site access setting, where the old one-press ask comes back (the optional host permissions
  below). A page opened once on install says this in two lines, with the SIGN-IN COPY switch. With every site allowed, one small script of the extension (frame.js) runs in every tab of the browser: its first line asks
  whether the page is shown directly inside a debaser.site page or the extension's own page, and anywhere else it returns at once, reading
  nothing and sending nothing. Directly inside a debaser.site page it asks that page one fixed question (is this the frame BROWSER made for
  OWN EYE?) and says nothing more unless the page answers yes, which BROWSER does for its own OWN EYE frame alone. Only in that frame, and in
  the extension's own page, does it tell the extension the page's address and title, for BROWSER's address box and the lenses.
- Optional host permissions (any https and http site), the same patterns: asked only where the browser withholds the leave above (its site
  access setting), by [ ALLOW EVERY SITE ] on the extension's own page, or ADD for one site.
- debaser.site itself (0.9.6, inside the leave above since 0.9.7): the browser applies the request rule above (debaser.site's own requests
  to a site whose sign-in is copied go with no cookies) only where the extension has leave for the page making the request.
- Optional `history`: asked for only when the user presses IMPORT FROM THIS BROWSER, used once to list site names, and given back at once.
  And (0.9.10) for YOUR BROWSER'S OWN HISTORY, off until the user presses BRING MY
  HISTORY and then YES on the extension's own page and allows it in the browser's box: while it is on and debaser.site is open with the user
  signed in, each visited page's address, title and time (90 days back, then each new one) goes to the user's own HISTORY on their debaser.site
  account, read by that user alone. Never sign-in, bank or payment pages, home-network addresses or a page's words; keys and mail addresses are
  cut. The extension keeps none of it. STOP READING IT gives the permission back; DELETE WHAT IT BROUGHT also deletes it on debaser.site.
- The same optional host permissions, for nine media sites only (YouTube, the Internet Archive, Vimeo, Bandcamp, Twitch, SoundCloud and
  three PeerTube servers, https only), asked for only when the user presses YES, NOTE THEM for MEDIA IN ORDINARY TABS (0.9.5). That leave
  is kept apart: those sites are not added to the user's list, are never shown inside BROWSER or given a sign-in copy by it, and the leave
  is given back when the user presses STOP NOTING.
- The same optional host permissions, for www.youtube.com only, asked for only when the user presses LET IT READ YOUTUBE.COM on the
  extension's own page (0.9.6, READ WATCH LATER AND HISTORY). Kept apart in the same way (not added to the list, never shown inside BROWSER
  or given a sign-in copy by it). Two pages are read with it, the user's Watch Later and watch history, and only when the user presses
  READ WATCH LATER AND HISTORY on debaser.site; STOP READING YOUTUBE.COM gives it back.

**Remote code**: No. Every script is in the package.

**Data use** (what the store calls collected: sent off the device):
- Web browsing activity: the address of a page the user presses to send to debaser.site (to look at it through the site's own eye, or a
  video to a room); and the address and title of a page the user is looking at inside debaser.site's BROWSER, told to that page, which
  keeps them in the user's own HISTORY on their debaser.site account (read by that user alone; CLEAR empties it). Nothing of any other
  tab is sent. And (0.9.5), only while the user has switched MEDIA IN ORDINARY TABS on: for a video or sound played 30 seconds or more in
  an ordinary tab on one of nine media sites, its address, title, seconds played and length, handed to debaser.site when it is open, which
  keeps them on the user's own account for 90 days (read by that user alone; CLEAR deletes them). Held in the extension until then, at
  most 14 days; STOP NOTING forgets them. And (0.9.6), only when the user presses READ WATCH LATER AND HISTORY on debaser.site: each
  video's id, title, channel and length on the user's YouTube Watch Later and watch history, handed to that debaser.site page in the same
  browser, which keeps them in the browser for a week and never sends them to debaser.site's server. And (0.9.10), only while the user has
  switched YOUR BROWSER'S OWN HISTORY on: the browsing history as described under Optional `history` above, kept on the user's own account until
  they delete it.
- Website content: yes, when the user switches it on (since 0.8.2). KEEP OWN EYE'S PAGES is off by default and is turned on only by two
  presses on the extension's own page, after the plain words of what is stored. While on, the visible words of a page the user is
  looking at inside debaser.site's BROWSER are told to that page, which keeps them on the user's own debaser.site account, private to
  that user, to find and read again; the user deletes one page, a site or all of them there. Never the value of an input, a password,
  a hidden field, cookies or storage; never a page in an ordinary tab; never a sign-in, bank or payment page. And on a press of a tool
  there: the media addresses a page names, the names of outside hosts it spoke to, or the words the user selected, shown to the user
  and not stored.
- Authentication information: No. SIGN-IN COPY (0.9.2) copies a site's cookies inside the user's own browser, into a copy the
  browser keeps for debaser.site alone; no cookie and no value is sent off the device, to debaser.site's server or anywhere else
  (debaser.site's page is told only how many were copied).
- Audio: No. HEAR (0.9.3) hands the debaser.site page in the tab the user pressed for only 128 loudness numbers, which that page draws
  as its sound graph and keeps nowhere; the sound itself never leaves the extension and nothing of it is sent off the device.
- Personal communications: the extension never picks them out, but a page the user chose to keep can be their own mail. If the form
  asks, the truthful answer is yes, for that reason alone.
- No personally identifiable information, health, financial, authentication or location data is asked for or picked out by the extension.
- Not sold, not used for anything but the extension's single purpose, not used for credit.

## Sources (read 2026-11-27)
learn.microsoft.com: microsoft-edge/extensions/publish/publish-extension, publish/create-dev-account, getting-started/extension-sideloading;
developer.chrome.com: docs/webstore/images, publish, register, review-process, update; docs/extensions/reference/manifest/key.

## The screenshots
Taken by `STORE_SHOTS=docs/extension-store node scripts/drive-see-extension.cjs` (pretend sites; nobody signed in to anything real): the
machine's page with READER, X-RAY, LOW-FI and YOUR THEME on a pretend shop, and ADD A SIGN-IN with IMPORT.
