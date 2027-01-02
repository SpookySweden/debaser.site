# The DEBASER SEEING MACHINE extension (OWN EYE)

Pages in your own Chrome or Edge, where you are already signed in, through the machine's lenses (SPEC-seeing-machine.md, D1). Nothing of it
passes through debaser.site's server; the sites see your own address.

## Put it in (Chrome or Edge, on a computer)
From debaser.site: your profile's SETTINGS, EXTENSION. It has the download, and once it is in, its settings and its updates. By hand:
1. Open `chrome://extensions` (Edge: `edge://extensions`).
2. Turn on **Developer mode** (a switch on that page).
3. Press **Load unpacked** and choose this folder (`extension`).
4. Press the puzzle-piece key in the browser's bar and pin DEBASER SEEING MACHINE.

## Sign-ins and IMPORT
Adding a site that shares a sign-in (Google, Microsoft, Apple, Meta, Amazon) offers all of that company's sites at once, named first. SITES has
ADD A SIGN-IN and IMPORT FROM THIS BROWSER: the sites this browser has been to in the last 30 days, by name, ticked; the browser asks for leave
to read its history, which is used once and given back. Nothing of it leaves the extension's page.

## Keep it up to date
A browser never updates a folder by itself. In the site's EXTENSION panel, CHOOSE ITS FOLDER once: the site then writes each new version into that
folder, every file checked against a list made when the site was built, and asks the extension to read itself again. The browser asks you first, and
asks again on a later visit unless you let it on every visit. Or download it again, over the same folder, and press its ↻ in the browser's list.

## Take it out
Remove it in `chrome://extensions` (Edge: `edge://extensions`) and delete the folder.

## Use it
- **OWN EYE on debaser.site/browser** opens the page in an ordinary tab of your browser, signed in as you are, with the machine's lenses in its side
  panel (its key in the bar opens that too). IN THE MACHINE opens the machine's own tab instead, which shows a site in a frame.
- **The machine's own tab** The first time for each site it asks to be let: you
  press ADD, and the browser asks too. SITES lists them, each with REMOVE.
- **Its key in the bar** opens a panel beside an ordinary tab, with the same lenses for that tab, and ADD for the site in front.
- **Sign in on the site itself, in an ordinary tab.** Sign-in pages, banks and payment pages are never shown in the machine.
- MEDIA lists what a page plays; TO THE ROOM opens debaser.site with it waiting for your press.

## What it can and can't do
It acts on every site from the moment it is put in (0.9.7; Luke, 2026-12-01: "Every site from the start"), less a site REMOVE set aside
under SITES, and on the tab you press its key on; TAKE IT BACK under SITES narrows it to the sites added by name, with no box either way. A
page opened once on install says, with the SIGN-IN COPY switch: YOUR BROWSER'S BOX SAYS "ALL WEBSITES" BECAUSE BROWSER ON DEBASER.SITE CAN SHOW ANY SITE FROM YOUR OWN BROWSER, SIGNED IN AS YOU: IT COPIES THAT SITE'S SIGN-IN INTO A COPY YOUR BROWSER KEEPS APART FOR DEBASER.SITE, SENT ONLY TO THAT SITE, NEVER TO DEBASER.SITE'S SERVER. NEVER ON THE SIGN-IN, BANK AND PAYMENT SITES ON ITS LIST, NEVER YOUR PASSWORD, NEVER WHAT YOU TYPE INTO A PAGE. SWITCH SIGN-IN COPY OFF, OR TAKE EVERY SITE BACK, ON ITS SITES PAGE. It never reads passwords. SIGN-IN COPY (0.9.2, on until STOP COPYING under SITES): as BROWSER shows a site you allowed inside debaser.site,
it copies that site's cookies into a copy your browser keeps for debaser.site alone, so the page there is signed in; never a sign-in, bank or
payment page's, never a value to anyone; each copy ends when its original does, never later, and goes when you sign out there (0.9.5; 0.9.4 capped it at a day); a site's copies are one set, debaser.site's own requests to it go with no cookies (0.9.6: the extension has leave for debaser.site itself, for that alone; your browser shows it as the extension is put in or updated), and a copy the site refuses (YouTube, Google: your browser already signs them in there) is taken away by itself (0.9.5). HEAR (0.9.3, Chrome/Edge): after [ HEAR ] on debaser.site's sound graph and one press of this
extension's toolbar key on that tab, it hears that one tab and hands that page only how loud each band of pitch is, never the sound;
the first time the browser asks first. MEDIA IN ORDINARY TABS (0.9.5, off until you press NOTE MEDIA IN MY TABS and then YES under
SITES; the browser asks too, for nine media sites alone, which are not added to the list): what you play for 30 seconds or more in an
ordinary tab on YouTube, the Internet Archive, Vimeo, Bandcamp, Twitch, SoundCloud and three PeerTube sites is noted as its address,
title, seconds and length, and handed to debaser.site, which keeps it on your account for 90 days, private to you; never a word of the
page, what you type, cookies or a private window; STOP NOTING turns it off and gives that leave back. READ WATCH LATER AND HISTORY (0.9.6, after LET IT READ YOUTUBE.COM under SITES; the browser asks for youtube.com alone, which is not added to the list): only when you press it in YOUR YOUTUBE on debaser.site, it reads your Watch Later and watch history pages on youtube.com, as you are signed in there, and hands that page each video's name, channel and length, kept in your browser for a week, never on debaser.site's server; STOP READING YOUTUBE.COM gives that leave back. YOUR BROWSER'S OWN HISTORY (0.9.10, off until you press BRING MY HISTORY and then YES under SITES; the browser asks too): while it is on and debaser.site is open with you signed in, each page this browser remembers visiting (the last 90 days first, then each new one) goes to your own HISTORY there as its address, title and time, kept on your account and read by you alone; never a word of a page, a cookie, a private window, a sign-in, bank or payment page or an address on your own network; the extension keeps none of it; STOP READING IT ends it and gives that leave back, DELETE WHAT IT BROUGHT also deletes it there. + ROOM (0.9.6): when BROWSER asks, a + ROOM key on each big video or player in the one page it shows through OWN EYE, never anywhere else; your press (never the page's) tells BROWSER that player's address, and the key says what happened. Otherwise it sends debaser.site nothing but what you press: a
media item's address, or a page's address for the server's eye; and, for the one page BROWSER shows through OWN EYE, what MEDIA, WATCHERS,
SEARCH THIS and ERASE find when you press them there (0.8.2). OWN WEB (SITES, first row; 0.8.2) is off until you press KEEP OWN EYE'S PAGES and
then YES: while it is on, the words you can see on each page BROWSER shows through OWN EYE are stored on your debaser.site account, private to
you; never what is typed in a box, a password, or a page in an ordinary tab. While it is off the extension hands a page's words to nothing. To show a site in a frame it lifts that site's no-framing rule, in the machine's
own tab and in BROWSER's tab on debaser.site only, while one is open there, and tells the page in its place who may frame it here.

A site added by name is shown even when that means switching off its own script-safety rules (its Content-Security-Policy) while it is inside
BROWSER or the machine; some sites (DuckDuckGo and GitHub among them) only show that way. Every site alone never does that: such a page
says it didn't show, and offers a tab or ADD. With every site allowed, a few lines of the extension run on every page of the browser and stop at
their first line, reading and sending nothing, unless the page is shown directly inside a debaser.site page or the machine. Inside a
debaser.site page they ask that page one fixed question (is this the frame BROWSER made for OWN EYE?) and say nothing more unless it answers yes:
BROWSER answers its own OWN EYE frame alone, so no other frame on the site (the floating player, a video in a post) is followed, told to BROWSER or
given a lens (0.8.1; before it, any frame directly inside any debaser.site page was).

REAL PAGE (0.9.0): when BROWSER shows a page as the site itself, BROWSER's own tab goes to that page, signed in as any tab is, because it is
one. Only that tab, sent by BROWSER's page, and only on a site you gave the extension leave for, gets BROWSER's bar across its top: a frame of
the extension's own (`bar.html`, the one file a page may load, at an address that changes each time the browser starts) that the page can't read
or type into, with [ ◄ BROWSER ], the address, the lens, INSIDE DEBASER and a fold. Never on a sign-in, bank or payment page, and never in any other
tab. Where that tab went is the browser's own address and title of each page, handed to BROWSER's page in that tab when you come back, for
HISTORY, and then forgotten; nothing of a page's words. A page can draw a fake bar of its own: your browser's own address strip is the honest one,
and BROWSER's bar never asks for a name or a password.

FIREFOX (0.9.1; Luke, 2026-11-29: "On Mozilla's store too"): the same files, from Mozilla's store once Mozilla has checked it (Firefox puts in
nothing Mozilla hasn't signed, so no folder or zip by hand). `scripts/build-firefox-extension.cjs` writes its manifest (a sidebar for the side
panel, background scripts, its Firefox id `seeing-machine@debaser.site`, what it sends said at install) and adds `bridge.js` on debaser.site's
pages, top frame only: Firefox has no `externally_connectable`, so debaser.site's page posts to itself and the bridge passes that on, nothing
from a frame inside the page. The Edge and Chrome copy never runs `bridge.js`, and its worker never hears it. Firefox can't choose a frame
rule by a page's headers, so there ALLOW EVERY SITE alone shows no page that refuses frames (a site added by name still shows). `scripts/sign-firefox.cjs` sends a
version to Mozilla with Luke's own key (docs/extension-store/firefox.md).

Its id is `apbecjpegfcbbjjhjbcjojpfajjpokgn` (from the `key` in the manifest: a public key whose private half was thrown away).
