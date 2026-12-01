# SPEC: BROWSER, the DEBASER SEEING MACHINE

Luke, 2026-11-23, from his master text ("THE DEBASER SEEING MACHINE") and the interview the same day ("interview me regarding
this prompt and all your ideas an creative context on implementing the idea to the site, account for themes, browser to be a
new module").

Status: **building (2026-11-23). Phases 1 to 4 are built; the server's eye is for Luke's account only.** What was built and what works: `docs/seeing-machine.md`. The audit behind this
is `seeing-machine-audit.md` in the sessions' notes folder; the parts that matter are repeated here.

Words used here: an **eye** is a way of getting a page (the site's server fetches it, or the reader's own browser does). A
**lens** is a way of showing it. The **frame** is the box the page is drawn in. A **watcher** is a company whose code or
picture on a page reports who is reading it. A **capture** is a page kept on the site.

## Luke's answers (2026-11-23)
| # | Question | Answer |
| --- | --- | --- |
| – | Cloudflare's no-proxy rule and the route | **"use cloudflare for now, will use my server once moving house"** |
| 1 | Who can use it | **Everyone** |
| 2 | Which address sites see | **Always home** |
| 3 | Name | **BROWSER** on the bar, THE SEEING MACHINE in the title |
| 4 | Where it opens | **A page, like LEAGUEBOT, with tabs** |
| 5 | Themes | **The window wears your theme; each lens uses it in its own way; STANDARD is left alone** |
| 6 | First lenses | **STANDARD, READER and WATCHERS; then X-RAY; LOW-FI and THEME DYE; CUSTOM** |
| 7 | A page's scripts | **On from the start** |
| 8 | Ideas | **"all of them including the non stars make sure"**: i to xvi, every one is in a phase below |
| 9 | Media the Room can't play | **Plays in the page only, "but ideally find a way"**: the ladder below |
| 10 | Where ads were | **STREAM ART, always** |
| 11 | What a capture keeps | **A full copy of the page** |
| 12 | Who sees a capture | **Everyone straight away** |
| 13 | Where captures go | **Ctrl+K, letters, forum, recommendations first; MEDIA's feed and DISCOVER after** |
| 14 | Logins | **"i need it to have real browser functionality so any user can sign in with their google"** |
| 15 | History | **On the account, private** |
| 16 | Bad sites | **Known malware and phishing blocked** |

## The four last answers (Luke, 2026-11-23: "d1,a d2,a, d3,a, kept forever, d4,a")
**D1. Google sign-in (answer 14): A, a DEBASER browser extension** (the OWN EYE, below). It can't go through the site's server:
- Google blocks it on purpose. Its published rule refuses sign-in inside embedded or automated browsers and where the
  network path is altered, naming "man-in-the-middle" as the reason
  ([2020 rule](https://developers.googleblog.com/2020/08/guidance-for-our-effort-to-block-less-secure-browser-and-apps.html),
  [supported browsers](https://support.google.com/accounts/answer/7675428)).
- A page at debaser.site showing Google's sign-in form and passing the password on is technically the same thing as a
  phishing site, and everyone's passwords and live sessions would sit on SERVER. Never built, whatever else changes.

With the extension, pages load in the reader's own Chrome or Edge, where they're already signed in; no password or private
page passes through SERVER, and those sites see the reader's own address, not the home's. One install, computers only, and a
Chrome Web Store listing in Luke's name (a one-off fee, about $5; he makes it himself) or a folder loaded by hand.

**D2. Everyone = everyone with an account** (A). Signed out, BROWSER shows the sign-in call and the public cards.

**D3. A record of who went where (A), "kept forever"**: account, site name and time, never the page or its address. Readable by
Luke only. Kept with no end date, so it's in every backup too. Said once: a permanent record of which sites people visited is
the most private thing the site would hold, and a leak of SERVER or a backup leaks it. UK data law expects a reason to keep
such a record, for people to be told, and their own rows to be given or removed when they ask; the reason is showing who did
something from the house's connection. So: people are told plainly, "kept forever" included, the first time they open BROWSER
and on /privacy; a request to see or remove somebody's rows is done by hand, by Luke's OK each time. It covers the server's eye
only: what the extension loads never passes through SERVER, so it isn't recorded.

**D4. Public full copies (A)**: everyone sees the card and quotes at once; the full copy opens for people with an account.

## Decisions taken for Luke (2026-11-23; his words, relayed by the coordinator session: "answers its own questions until it's finished every single idea")
Each can be changed later by saying so.
1. **No parse5.** The rewriter reads tags as a browser's tokenizer does and passes the page through, so no new dependency was needed.
2. **The eye says what it is** (`SeeingMachine/1.0`), and does not pretend to be Chrome. Some sites turn it away; getting past that is out of scope.
3. **IPv4 only**, because the house's own machines have IPv6 addresses that look public.
4. **Pages are asked of 1.1.1.2** (Cloudflare's resolver that knows malware and phishing), answer 16.
5. **Words that are not an address are searched for** (Luke, 2026-11-23: "allow the ability to search using a list of multiple search engines such as
   Google, bing and your best ideas, don't ask me just do it"; it replaces an earlier no). Engines that turn servers away open in OWN EYE or a new tab.
6. **A link from outside waits for GO**; a page may send itself on three times in twenty seconds, then no more.
7. **A frame inside a page is a link to it**, `[ FRAME: … ]`, rather than a page in a page.
8. **A BILLBOARD press opens the STREAM ART shelf in a tab**, because a piece has no address of its own.
9. **READER keeps the theme's paper first**, with the book reader's three, and six text sizes; kept in the browser.
10. **Files come from debaser.site until `see.debaser.site` exists**, each with a policy that takes every right away.
11. **OWN EYE opens in the extension's own page**, with the side panel on an ordinary tab beside it: the trial (2b) showed a frame in
    debaser.site is always signed out, and the extension's own page is not. Table: `docs/seeing-machine.md`.
12. **SCAN uses wiby.me's random page**, a public list of the small, old web; GOOD keeps a page on the list in a new tab.
13. **LOUPE starts at 2×**, and SEAM with READER on the right; both are a second drawing of the page, so its scripts run twice.
14. **LOW-FI's and DYE's pictures are dithered in the browser**, from the files already fetched. Faces go the colours of your theme.
15. **The extension lifts a whole site's policy in its frame**, because a browser can't lift the no-framing line alone; only there, only for sites
    you add, and never for sign-ins. Its READER is its own, over the live page.
16. **Rung 3 of the ladder waits**: it needs a new kind of queue row, which is a database change. Rung 4 waits for SCREENS' relay key.
17. **`[ SEE ]` shows only for people with BROWSER on their bar**, so nobody else sees a key that would refuse them.
18. **Phase 5 is on the site** (Luke, 2026-11-23: "you have the database okays make sure nothing is waiting on me"), in four migrations that only add.
19. **A kept copy is refused for a page that is nothing but a sign-in**, not for one that has a password box somewhere on it.
20. **A card's picture is carried in it**, shrunk by the server, so a list of cards asks nothing of anybody's site.
21. **Notes are everybody's, drawings yours alone**: a note is a line on a page; a drawing over a page is kept in this browser.
22. **The extension updates in its own folder**, written by the site with your leave, every file checked; a browser updates such a folder no other
    way short of its own store, which is yours alone to list it in.
23. **Nineteen themes**, not the eighteen written below: MARMALADE has six.
24. **SEEN TOGETHER never opens a page on its own**: whoever shows a page leads, the others see `[ SEE TOGETHER ]` and choose; following
    moves a page already in front. Anybody in the room can say anything, so nothing said there opens anything.
25. **A new tab says what the machine is in one line**, lists its keys, then SEEN LAST (eight pages), GOOD, and the engines under them.
26. **Keys: / the box, Alt+N, Alt+W, Alt+1 to 8**; never Ctrl+T, Ctrl+W, Ctrl+L or Alt+D, which the browser keeps.
27. **A refusal fills the page**: its reason as a title, what it means in a line, and only the keys that may help (TRY AGAIN, OLD COPY, OWN EYE, ITS OWN SITE). A guard's refusal offers nothing.
28. **The tool row is three groups split by a hairline**: yours (HISTORY, KEPT), this page (KEEP to SCRIPTS OFF), out of the machine (SHOW MY ROOM, OPEN SOURCE, OWN EYE).
29. **An address typed in the site search (Ctrl+K) gets [ SEE IT IN BROWSER ]**, for whoever has BROWSER on the bar; the press opens it at once, as [ SEE ] does.
30. **A new tab shows only the keys that work without a page**: SCAN, HISTORY and KEPT; SEAM, LOUPE, ERASE, GOOD, MEDIA and SONIFY come with the first page (MEDIA stays while it holds something sent). Undo: show them again, greyed.
31. **A refused page ends with its trace**: EYE (which eye was asked), ASKED (the address), ANSWER (the reason and how long until it came). Nothing it cannot see from this side, so no per-step trace. Undo: drop the three lines.
32. **At phone width the page keeps a usable height** (22rem) and the machine scrolls to it, rather than squeezing it under the keys. Undo: the two max-sm classes in SeeingMachine.tsx.
33. **While a page is asked for, the view is drawn**: a 2px dither field with a panel saying the step, the address and the eye, and a paper band stepping down it in twelve jumps (still under reduced motion and after STOP, which says STOPPED). Undo: SeeingAcquiring.tsx and .seeing-acquiring in globals.css.
34. **HISTORY and KEPT sit at the far end of the tab line**, being yours whatever the page; the tool row under the lenses holds only what works on the page in front. Undo: the end prop of SeeingTabs back into the tool row.
35. **Alt+L turns to the next lens** (STANDARD, READER, WATCHERS ... round again), remembered for the site as a press is; listed with the other keys. Undo: the KeyL line in keys.ts.
36. **The status line ends with how long the page took** ("· IN 412 MS"), timed on this side from the press to the drawing, as a refusal's trace is. Undo: the ms in the shown state.
37. **The TIME DIAL is a key, [ TIME ], until pressed**; on an old copy it is open at its year. Undo: dialShown in SeeingTools.tsx back to dial !== null.
38. **The lenses and the tools share their lines**, a hairline between them (desktop only), wrapping where they must: a built-in page has one row of keys under the address, an outside page two (it was three). Undo: the data-seeing-keyrow wrapper in SeeingMachine.tsx out, and the two `contents` roots in SeeingLenses.tsx and SeeingTools.tsx back to their own flex rows.
39. **A book seen in BROWSER has [ READ IT ]**, into the site's own reader: an Open Library work's page, an Internet Archive book reader (/stream/) or a PDF or EPUB in an item (/download/); on the OUT group and first on a refusal. An Archive item's page alone gets none (it may be a film). Undo: drop readerRef (read-ref.ts) from SeeingMachine.tsx and SeeingRefused.tsx.
40. **A page tunes in when it arrives**: the busy view's dither lies over it and is cut away from the top in six jumps, a third of a second (also on a tab switch); never under reduced motion, never takes the pointer. Undo: the seeing-arrive div in SeeingStage.tsx.
41. **Alt+H opens HISTORY and Alt+K KEPT**, each a toggle, one in the other's place; Escape puts them away (and is left alone when neither is open); listed with the other keys. Undo: the KeyH, KeyK and Escape lines in keys.ts.
42. **A news feed (RSS, Atom) is drawn as its list**: its title, a count, then each item as a link with its date and up to 300 plain characters of what it says; nothing of the feed's own markup, only http(s) links. OPEN SOURCE still opens the feed itself on its own site. Undo: the feed line in server/open.ts (feed.ts then unused).
43. **A page that builds itself and comes out empty is said to**: the hook counts what came out 4 and 10 seconds after it is drawn (counts only, as X-RAY's), and when a page with scripts of its own (and its scripts on) has not a word, picture, link or frame, a line over the page says so and that OWN EYE or OPEN SOURCE shows it. Undo: the two census timers in hook.ts and the data-seeing-empty line in SeeingStage.tsx.
44. **[ FEED ] for a page that says it has a news feed** (its <link rel=alternate> of RSS or Atom; the first of three noted): it opens the feed as its list (42). Beside MEDIA in the page keys, only when there is one. Undo: the data-seeing-feed button in SeeingMachine.tsx.
45. **X-RAY's MADE OF rows point into the page**: a row pointed at or reached by the keyboard outlines its part of the page in the theme's bubble colour, and lets go when the pointer leaves the list or the focus moves on. The row carries a selector of the one shape ERASE uses, checked again when it arrives. Undo: the lit prop (SeeingStage, SeeingViewport) and the row buttons in SeeingXray.tsx.
46. **A refused page keeps only the keys that may help**: the lenses, SCAN, GOOD, TIME, READ IT, OPEN SOURCE and OWN EYE stay; KEEP PAGE, NOTES, GRAFFITI, MEDIA (unless something waits in the tray), SEARCH THIS, SONIFY, SCRIPTS OFF, SHOW MY ROOM, SEAM, LOUPE and ERASE are put away rather than greyed, as a new tab puts them away (decision 30). The bar is one row shorter there. An X-RAY row pressed, or reached by the keyboard, also brings its part into sight (hovering alone leaves the page still). Undo: `working` in SeeingMachine.tsx and `refused` in SeeingTools.tsx; the hook's reach tool.
47. **A refused page is a dead channel under its words**: the reason, its keys and the trace sit on paper at the top; the rest of the view is faint raster lines with no picture (the theme's quiet ink at 30%, one line in five), still, never moving. Undo: `.seeing-dead` in globals.css and its div in SeeingRefused.tsx.
48. **A site's check that a person is asking is said to be one**: a page whose title is Cloudflare's "Just a moment...", "Attention Required", "Verify you are human" and the like, or that carries a challenge service's mark (Cloudflare, hCaptcha, reCAPTCHA, DataDome, PerimeterX, Imperva, DDoS-Guard) with a 403, 429 or 503, gets a line over it: the machine never answers those; OWN EYE or OPEN SOURCE can. Nothing is worked round. Undo: bot-check.ts and its line in SeeingStage.tsx.
49. **A new tab lists the engines to read, not to arrange**: each engine that is on, its name (pressed, it is the one asked) and its letters, three groups across; ALL, the arrows, ON/OFF and adding your own are behind [ ARRANGE ] beside the heading. The list from the box (▾ and `!`) is always whole. Undo: `whole` in SeeingEngines.tsx.
50. **The status line weighs the page**: "· PAGE 48 KB" after REFUSED, the page's own markup counted in bytes (an old encoding is counted once read; its files are not in it), measured once a page. A readout of what really came, as an instrument would. Undo: the PAGE part in status-line.ts.
51. **An unusual port is said before GO**: "THE SERVER'S EYE ASKS ONLY PORTS 80 AND 443 · GO TO ..." under the box for an address on another port. It is still taken as an address (GO shows the refusal, with OWN EYE to try). Undo: oddPort in search.ts.
52. **The house's own addresses are said at the box**: [::1], 127.0.0.1, 10.x, 192.168.x, 172.16-31.x, 169.254.x and 100.64-127.x, and names ending .local, .lan, .home, .internal, .intranet, .corp, .private, .arpa, .onion or .ts.net, read NOT A PUBLIC ADDRESS before GO, as localhost:3000 already did; the server's own list still decides. Undo: INSIDE_IPV4, INSIDE_NAME and the [ test in address.ts.
53. **OWN EYE first** (Luke, 2026-11-23: "make own eye option default in the browser"): with the extension, a page pressed for opens in your own
    browser, signed in; the server's eye is one press away and remembered as the choice when switched. YouTube offers LOG IN on entering until it is
    on the list, with NOT NOW and DON'T ASK AGAIN; ADD THIS SITE says in words whether the site in front is on the list. Adding a site is one press
    here, one in the extension's page, and the browser's own box: only the extension may ask the browser, and only on a press of its own.
54. **OWN EYE is an ordinary tab** (Luke, 2026-11-27: "by default people are using this browser signed in and can use it like they would chrome or
    edge"): the page in the browser's own tab with the machine in its side panel, because that is the way that behaves exactly like the browser, and
    YouTube's videos play there (in the machine's frame they played white). The machine's own page is one press away for the lenses that need it.
    Every account is asked for the extension first; YouTube's sign-in line is for the server's eye now, since OWN EYE opens signed in already.
55. **OWN EYE is inside BROWSER's own tab** (Luke, 2026-11-27: "i also need own eye to not open in a new tab but inside a 'new tab' inside of
    debasers browser module"; it replaces 54's default): the page in a frame on BROWSER's page, signed in where the site lets its sign-in work inside
    another site, a real tab and the machine's page one press away. YouTube's videos are its own player. Nothing loosens a site's cookies.
    **Every key named OWN EYE does that, whichever eye is the choice** (Luke, 2026-11-27: "it seems own eye still opens a new tab in edge when
    i click it, i did ask before for this to open inside of my site as a new tab in the browser module"): the eye switch's OWN EYE key on the tool row (one control
    with both eyes since the same day, the eye showing the page drawn pressed, a press remembered: "these need to really state their purpose
    better"), a refused page's, the "needs your own browser" page's, and words to an engine that turns the house away. A tab of the browser is opened only by a
    key whose name says tab (`[ IN A TAB ↗ ]`; `LOG IN TO … IN A TAB ↗`, since a sign-in page is never framed, D1).
56. **A sign-in brings its company** (Luke, 2026-11-27: "link your sign ins to add all related pages ... and have an import button"): adding a
    Google, Microsoft, Apple, Meta or Amazon site offers all of that company's sites, named first, in one box of the browser's. IMPORT reads the
    browser's history (site names, 30 days), not its cookies, asked for on the press and given back at once.
57. **The first visit says what each eye is for**, and that the server's eye writes down sites opened, kept with no end date (Luke's "Keep
    forever", 2026-11-27), as D3 always asked; /privacy says it too.
58. **OWN WEB keeps what the owner opens from the house** (Luke, 2026-11-27, typed here: "Yes, change it"): each page a copy, private, once a
    day per address, on the phase 5 tables; his alone for now. Never what his own browser shows, a sign-in, or a form. Deleted by page, site or all.
    He also told the coordinator (2026-11-27): "drop own web but also change the rule, incorporate the things so that the lesnes work while people
    are still able to be signed in on the sites etc". Asked which stood, he chose (2026-11-27, to the coordinator): "Keep OWN WEB live
    (Recommended)". So OWN WEB stays as built; the other half of that message became decision 59.
59. **Lenses on a signed-in page** (Luke, 2026-11-27: "incorporate the things so that the lenses work while people are still able to be signed in
    on the sites"): a lens on the page OWN EYE shows inside BROWSER is worn by the extension on the site's own page, in the reader's own browser, so
    they stay signed in; nothing of the page is fetched by the house or kept. The house-only lenses say so.
60. **The extension may be allowed on every site in one press, for whoever wants that** (Luke, 2026-11-27, to "BROWSER extension: may it be
    allowed on every site in one press, instead of adding each site one at a time (today even the default search, DuckDuckGo, must be added
    before OWN EYE shows it inside BROWSER)?": "One optional key (Recommended)"): a key ALLOW EVERY SITE beside the site list, the browser's
    own box, and a way to take it back. Site by site, sign-in groups and IMPORT stay. Sign-in pages are still never framed. Not built yet.
    SUPERSEDED 2026-12-01 by "Every site from the start" (extension 0.9.7, docs/decisions.md): every site is held from install, nothing asks;
    the key stays only for a browser that withholds the leave, and [ TAKE IT BACK ] is the extension's own switch.
61. **OWN WEB keeps the pages OWN EYE shows too, by itself** (Luke, 2026-11-27, to "OWN WEB: should pages you open through OWN EYE (your own
    signed-in browser) be kept in your web too? Today only pages fetched by the server's eye are kept, so with OWN EYE as the default your
    web barely fills.": "Keep every page"; chosen over a KEEP press with the risk stated: the text of signed-in pages, mail and bank
    included, is stored on SERVER). It changed decision 58's "never what his own browser shows". Built in extension 0.8.2 (2026-11-28),
    after a plan read by the coordinator: the words go from the person's browser to their own account, private, once a day per address;
    no database change was needed (the rules already let a person keep their own private page, proved once with TEST ACCOUNT A and B);
    /privacy was rewritten in the same push. How it is built: docs/seeing-machine.md, "OWN WEB keeps the pages OWN EYE shows".
62. **The server's eye stays Luke's alone** (Luke, 2026-11-27, to "BROWSER's server's eye (pages fetched by SERVER itself, for someone
    without the extension): who may use it? Today only you; any other account without the extension sees THE MACHINE HAS NO EYE YET.":
    "Only me (Recommended)"). `SEEING_OPEN` stays unset; nothing to build.
63. **No Chrome Web Store listing for now** (Luke, 2026-11-27, to "BROWSER extension: prepare the Chrome Web Store listing the same way as
    Edge's (your morning answer was "Yes, prepare it", your later routes answer left Chrome out)?": "not now actually because chrome costs
    money to have an extension i think"). Chrome keeps the by-hand route.
64. **OWN EYE's pages go into HISTORY on the account too** (Luke, 2026-11-28, to "BROWSER's HISTORY: should pages OWN EYE shows (your own
    browser, signed in) also be kept on your account like other history, so they follow you to another device?": "On the account too";
    as he read it: "The address and title of signed-in pages are stored on SERVER, read by you alone, cleared by the same CLEAR key.").
    Address and title only, through `browse_history` and its "own history" rule as they are; no schema change. It replaces the
    this-browser-only half built first (84517f1).
65. **Four tools also work on a page OWN EYE shows, done by the extension** (Luke, 2026-11-28, to "BROWSER: which tools should also work
    on a page OWN EYE shows (your signed-in browser), done by the extension instead of by the house's copy? Each needs an extension
    update.": "MEDIA,SEARCH THIS,WATCHERS,ERASE"). SEAM, LOUPE, SCRIPTS OFF, SONIFY, SHOW MY ROOM stay the house's. Built in extension 0.8.2
    (2026-11-28): each is done by the extension on the one frame BROWSER made, on a press, and what it finds is handed to BROWSER's page
    in the reader's browser and stored nowhere on the site; never on a never-list page.
66. **OWN WEB keeps every page OWN EYE shows, with no never-keep rule** (Luke, 2026-11-28, to "OWN WEB, now that it will keep every page
    OWN EYE shows automatically (your choice): which pages should it never keep?", offered pages with a password box, sites he marks
    NEVER KEEP, a starting list of mail and banks: "none"). The house's lines stand whatever is kept (the coordinator's, not his taste):
    the page's visible words only, never what is typed in any box, a password, a hidden or one-time-code field, cookies, storage or
    headers; read by that account alone; the page says it is being kept. The switch for it is its own, lives in the extension (so
    the extension refuses to hand a page's words to anything while it is off), is per browser, starts OFF for everybody and is turned
    on by a press on the extension's own page with the plain words; only pages shown inside BROWSER, never an ordinary tab. The last
    three are the builder's safe defaults, named to Luke by the coordinator. Built in extension 0.8.2 (2026-11-28) as written here; the
    extension's own never-list (sign-ins, the listed banks, payments) is still never framed, so never read. One limit told to him: a
    page that prints what is typed somewhere else on itself can't be told from ordinary words.
67. **A page keeps its own script-safety rules inside BROWSER, unless its site was added by name** (Luke, 2026-11-28, told that a site
    he ADDED has always run without its Content-Security-Policy while shown inside BROWSER, and asked "Do you want to choose between A,
    B and C for sites that only show with their script-safety rules off: "Ask me now" or "Keep your default"?": "Keep your default").
    The default he had read: "C. Only for sites you added by name: EVERY SITE shows the unaffected sites with nothing lost; an affected
    site shows only if you also ADD it by name, and the ADD key says what that costs. Same as today for sites you add; nothing wider."
    The three kinds of page and the reading of 20 sites: docs/seeing-machine.md, "What the frame rule does to a page's headers".
68. **New pages open in your theme** (Luke, 2026-11-28, typed to the coordinator: "make it so that the sites theme is default dye when
    searching the web in the browser"; then in the box, to "BROWSER: when should pages open dyed in your theme's colours?": "Every new
    page (Recommended)", the option saying "Every page you open in BROWSER, through either eye, wears your theme unless you chose another
    lens for that site before. STANDARD is one press away and is remembered for that site."). A page from the web opens in DYE (OWN EYE:
    the extension's YOUR THEME) unless a lens was pressed for its site before; BROWSER's own pages and games stay STANDARD
    (`app/lib/seeing/new-pages.ts`, `PLAYS_HERE`: openfront.io first). Built 2026-11-28.
69. **For everybody, with a switch** (Luke, 2026-11-28, to "BROWSER: should the theme dye be the default for everybody who uses BROWSER,
    or only where someone switches it on?": "Everybody, with a switch (Recommended)", the option saying "New visitors get dyed pages
    too; a setting in BROWSER (NEW PAGES OPEN IN: YOUR THEME / STANDARD) turns it off. Kept in each person's browser, so no database
    change."). The key `[ NEW PAGES: YOUR THEME / STANDARD ]` beside the lens keys; kept in this browser only
    (`debaser-seeing-new-pages-v1`).
70. **Round 1 of "as many websites as possible"** (Luke, 2026-11-28, to which kinds of site the first trial run should cover: "YouTube,
    Reddit, Wikipedia, GitHub (Recommended),Twitch, Discord, X,BBC, The Guardian, Hacker News,Amazon, eBay"). Run once each, signed in to
    nothing, by `scripts/trial-real-site.cjs` (2026-11-28): six work inside BROWSER as in a tab, Discord and Amazon belong in a tab, BBC
    waits on a naming gap, Reddit, X and eBay refused the test browser everywhere (the table went to the coordinator).
71. **BROWSER is for what needs no account** (Luke, 2026-11-28, told that many sites show signed out inside BROWSER because their sign-in
    works only in a tab of their own: "Reading, search, video, games (Recommended)", the option saying "BROWSER for everything that
    doesn't need your account; the IN A TAB key for what does, with that hand-over made as smooth as it can be. Opened as the installed
    app it is a window of its own with none of Edge's bars."). The smoother IN A TAB hand-over is proposed after the round 1 table.
72. **The ways of seeing as one** (Luke, 2026-11-28, typed: "hook all three states into one as the main lense"; then to "Which three do
    you mean?": "The three ways of seeing (Recommended)": SERVER'S EYE, OWN EYE and IN A TAB as one main view, "always automatically using
    the best option with it still being selectable in every case"). Planned (Part 4b), not built.
73. **Signed in = the real page with BROWSER's bar** (Luke, 2026-11-28, to "BROWSER sign-in: a site shown inside debaser.site only gets
    the sign-ins it marked for that, so many sites show you signed out. Where should a page open when you want to be signed in? (Changes
    SPEC-seeing-machine decision 55, your 'inside debasers browser module'.)": "Real page, BROWSER bar (Recommended)", the option saying the
    same window shows the real site with BROWSER's bar drawn across the top by the extension: every sign-in including Google, Edge's saved
    passwords fill, the biggest page, nothing loosened; debaser's player, room and presence stop until he goes back). This changes
    decision 55 for signed-in pages. The order BROWSER picks in, always selectable by hand: 1 REAL PAGE with BROWSER's bar (the
    extension), 2 INSIDE DEBASER (today's frame), 3 A PLAIN TAB, 4 FROM THE HOUSE (Luke only, decision 62). A new extension version.
    Planned, not built.
74. **Real signed-in pages: history yes, words no** (Luke, 2026-11-28, to "BROWSER on real signed-in pages (only if you chose a real
    page above): should it keep them in HISTORY and keep their words in OWN WEB ...?": "History yes, words no (Recommended)"): a real
    page's address goes into HISTORY; nothing of its words goes into OWN WEB.
75. **The installed app, untried** (Luke, 2026-11-28, to "BROWSER in your installed debaser.site app: what of the DEBASER extension is
    missing there for you today?": "I haven't tried"): what the extension can do in the installed app's window is tested on SERVER's
    test Edge (browser-replace-research.md, tests T1-T5) before anything is built on it.
76. **What the Firefox trial found** (2026-11-28; Luke's go for the trial: "Yes, run it (Recommended)"; tables in
    `browser-trial-handover.md`, the coordinator's notes folder; scripts `trial-own-eye-cookies.cjs`, `drive-bookmark-key.cjs`).
    Firefox 161, Chrome 158 and Edge 158, pretend shop. In the extension's own page, Firefox sends a framed site every cookie (Lax too),
    as Edge does, but only when the rule that lifts the no-framing header names the page's host (rule B) or nobody (rule C): Firefox
    refuses the extension's own id (rule A, what `extension/worker.js` has today). Inside an ordinary https page Firefox sends NO
    cookies at all (Chrome and Edge: SameSite=None only), so in Firefox INSIDE DEBASER is always signed out. The bookmarks-bar key
    works in all three on pages with strict rules and Trusted Types (and on BBC, Wikipedia, GitHub, MDN in Firefox); only a page that
    allows no scripts stops it. Not cleared: that the key asks the network for nothing in Firefox (one short run of the request order
    settles it first). Agreed with the coordinator: rule B goes into extension 0.9.0 (works in all three), and the final 0.9.x is
    ported to Firefox once, after it (a signed install from debaser.site needs Luke's own Mozilla account; asked when the port is next).
77. **IN A TAB as smooth as it can be** (2026-11-28, the coordinator's GO for part 3 of the daily plan, on round 1's table, decision 70):
    OWN EYE shows a page that belongs in a tab as one big `OPEN <site> IN A TAB ↗` key and a line saying why, instead of a broken or
    stopped page. Three kinds, in ONE list, `app/lib/seeing/known-tab.ts`: a sign-in, bank or payment page (the house's own list, the one
    the server's eye refuses; the key alone, never the house), a site round 1 found stops itself inside another site (Discord: only its
    sign-in; Amazon: its own robot check fails inside), and a page whose title, as the extension reads it, is a site's are-you-a-person
    check (Reddit's and Amazon's wordings added to `bot-check.ts`). BROWSER never presses the key for him and never answers such a check;
    a check is held for the page it stopped, so the next address in that tab is shown again. A site joins the list there, with what was
    seen and when. With extension 0.9.0's REAL PAGE (decision 73) most of these open as real pages instead; the list then means "never
    INSIDE DEBASER".
78. **The lenses as one key, the page bigger** (Luke, 2026-11-28 ~19:00Z, to the coordinator: "collapse lenses into an expandable pop
    up menu with a magnifying glass icon" and "increase the area of the screen the browser viewport itself consists of"; part 4a of the
    plan, the coordinator's GO): the row of lens keys is gone. One key, `[ LENS: <name> ▾ ]`, sits at the end of the address row; pressed,
    its list opens over the page (it moves nothing): the eight lenses, the NEW PAGES switch and the open lens's settings. A lens picked,
    Escape, a press outside it or the window losing focus shuts it; Alt+L still turns the lens with it shut. The magnifying glass is
    Luke's drawing: the slot `mark-lens` (`assets/icons/lens.png`, drawn 32x32, shown at 16); until the file exists the key is words
    only, and code draws no glass. The plan's `[ MORE ▾ ]` for the tools was not built: with the lenses gone the tools fit their one line,
    and the status line already sat under the page. Folding the three ways of seeing into this key as the main lens is 4b (decisions
    72-75).
79. **The ways of seeing are one choice, in the lens key** (Luke, 2026-11-28 ~19:00Z: "hook all three states into one as the main
    lense", and to "Which three do you mean?": "The three ways of seeing (Recommended)", "always automatically using the best option with
    it still being selectable in every case"; part 4b-i, the coordinator's GO). The eye switch (`THIS PAGE THROUGH:`) is gone. LENS ▾
    opens with a WAY part: `AUTOMATIC` (the first time, always) and four ways, best first: `REAL PAGE` (the site itself in this tab,
    signed in, with BROWSER's bar: extension 0.9.0, part 4b-ii), `INSIDE DEBASER` (OWN EYE), `PLAIN TAB` (one big key to an ordinary
    tab, and why) and `FROM THE HOUSE` (the server's eye). Under them, `NOW: <the way showing the page> (<why>)`. AUTOMATIC takes REAL
    PAGE where it can, else INSIDE DEBASER (a site not added keeps its ADD panel; a sign-in, bank or payment page and a site that stops
    itself inside another keep OWN EYE's tab key), and with no working extension FROM THE HOUSE, else PLAIN TAB. A pick is the site's, kept
    in this browser (`debaser-seeing-way-v1`), and AUTOMATIC forgets it; where the picked way can't show the page, AUTOMATIC's answer
    shows it and the list says why (REAL PAGE picked today says it needs 0.9.0). A sign-in page is only ever REAL PAGE or PLAIN TAB.
    Who may use the house is known only to the server (decision 62), so AUTOMATIC asks it when there is no extension; the house's
    `THE MACHINE HAS NO EYE YET` (or `IS OFF`) turns that page into the PLAIN TAB key, FROM THE HOUSE leaves the list and the house is
    asked nothing more until BROWSER is opened again. SERVER EYE chosen on the old switch reads once as FROM THE HOUSE for every site.
    `app/lib/seeing/way.ts` holds the rules (`wayFor`, checked in `Temp/check-seeing.cjs`).
80. **The page gets the room** (Luke, 2026-11-28 ~19:00Z: "increase the area of the screen the browser viewport itself consists of";
    the coordinator, after 4a's 32 px: "too little", and its pick of the four cuts measured at 1440x900, part 4b-i-2). The title
    `THE SEEING MACHINE` is at the start of the tabs row. The tools are on the address row, after the engine key: the form takes two
    shares of the room left, the tools one; the ones that don't fit run on along the row out of sight (a press or Tab still reaches
    each), and `[ MORE ▾ ]`, there while some don't fit, lays every tool out over the top of the page (shut by a tool pressed, Escape, a
    press outside or the key). The line saying what GO will do is laid over the page's top edge, only while it says something.
    `[ FULL PAGE ]` (words, no glyph), on the address row while a page is open, puts away everything but that row: the site's top bar,
    the title and tabs, the tools, the notice and the status line, kept as they are (a mark on `<html>`, `data-seeing-full`, and the
    stylesheet). Escape (after the lens list or MORE, if open, has shut), the dotted strip along the top or `[ LEAVE FULL PAGE ]` brings them back. Never
    remembered: BROWSER opens with everything shown.
81. **REAL PAGE, built** (decisions 73-74; part 4b-ii, the coordinator's GO and conditions: never on a sign-in, bank or payment page,
    never in a tab BROWSER didn't send, no new extension permission, HISTORY gets addresses and titles only). Extension 0.9.0. GO on a
    page whose way is REAL PAGE (AUTOMATIC's first choice once the extension is 0.9.0; since decision 83, only where INSIDE DEBASER can't) sends that one tab to the page itself: the site
    as in Edge, signed in, every sign-in and saved password as usual. The extension marks the tab (in the browser's session store, gone
    when the browser closes) and, on every page that tab loads, puts BROWSER's bar along the top: 34 px, folds to an 8 px strip;
    `[ ◄ BROWSER ]`, the address box and GO, the lens list, `[ INSIDE DEBASER ]`, `[ FROM THE HOUSE ]` (only where the house may show
    it). The bar is the extension's own page in a closed box on the page, so the page can't read or press it; it never asks for a name
    or a password. On a never-list page (sign-in, bank, payment) the bar is taken away and the page is the site alone; a tab BROWSER
    didn't send never gets one. The trip ends when the tab reaches debaser.site, or a page of a site the extension has no leave for
    (the browser doesn't say where such a tab is, so it might be debaser.site): no bar after that, and its pages so far are still
    handed back (the code-reviewer's finding before the push). Back on debaser.site (the bar's keys, or the browser's own back) BROWSER asks the extension once for the
    trip: each page's address and title and when, as the browser itself had them, never a word of the page; they go into HISTORY as
    OWN EYE's and the tab is at the last page, shown the way the bar asked for. The extension forgets the trip as it hands it over. A
    page that was only open when BROWSER loaded waits with `[ OPEN THE REAL PAGE ]`: nothing leaves by itself. Debaser's player, room
    and presence stop while the tab is away (the tab IS away). A page can draw a fake bar of its own: the browser's own address strip is
    the honest address. Found while building: a site's SameSite=Strict cookies come too (the tab was sent by the extension, not by a
    link from debaser.site); worker.js's frame rule already names nobody (the trial's rule C, which Firefox accepted), so rule B was
    not needed; the two 0.8.3 items wait (the hand-on can't name where a page is sent; reading the robot-check title would read a page
    while OWN WEB is off). Proved by `scripts/drive-see-real.cjs` (the extension, in a real Edge-class browser) and the drive's `real`
    section (the site).
82. **Firefox, on Mozilla's store** (extension 0.9.1). LUKE, 2026-11-29, to "BROWSER in Firefox: Firefox only installs extensions
    Mozilla has signed, and signing needs a free Mozilla developer account that is yours. How do you want to do it?": "On Mozilla's
    store too". To "so the debaser.site page and the extension can talk at all in Firefox, the Firefox copy needs one extra
    permission. At install Firefox shows it as "Access your data for debaser.site". The Edge copy is unchanged. Allow it?": "Allow it
    (Recommended)". To "Firefox asks every add-on to declare, at install, what it sends ... How should it be declared?": "Both, up front
    (Recommended)" (browsingActivity and websiteContent, required). To "may the builder download Mozilla's own checking tool
    (addons-linter, a free package from npm) and run it once on SERVER against the Firefox copy ...?": "Yes, download and run it
    (Recommended)" (one download into a throwaway folder outside the repo, one run, nothing added to package.json).
    Built: the same files as the Edge copy; `scripts/build-firefox-extension.cjs` writes the Firefox manifest (no key, sidebar for the
    side panel, background scripts, gecko id `seeing-machine@debaser.site`, Firefox 140 or newer, the data declaration) and adds
    `extension/bridge.js` on debaser.site's pages, top frame only: Firefox has no `externally_connectable`, so debaser.site's page posts
    to itself and the bridge passes that on, nothing from a frame inside the page, answering the page alone and reading nothing of it.
    The worker hears the bridge only in a copy with no direct line, from its own script on a debaser.site page in a tab's top frame,
    through the same door as the direct line. Found while building: Firefox 161 refuses a frame rule chosen by a page's headers
    ("Unexpected property responseHeaders"), so in Firefox a site added by name has its framing headers replaced (script-safety rules off
    with them, as adding by name says, decision 67), and under EVERY SITE alone nothing is lifted: a rule with no header condition
    would also tell every video or widget inside a shown page that only debaser.site may hold it (the code-reviewer's finding before
    the push), so a page that refuses frames says it didn't show and offers ADD, REAL PAGE and a tab (Edge and Chrome keep the four
    rules by header). Firefox 161 has
    `location.ancestorOrigins`; for a browser without it, frame.js asks each parent it may be, aimed at that one address. The site talks
    over the bridge in Firefox only (`isFirefox`), and never tells the Firefox copy "an update is ready on debaser.site" (Mozilla's
    store brings it). The EXTENSION window in Firefox: Mozilla's store page once listed (`FIREFOX_LISTING`), words and the bookmarks-bar
    key until then. Signing: `scripts/sign-firefox.cjs`, the LISTED channel, Luke's own key read from `.env.local` only, refused without
    it; nothing is sent until the coordinator relays that the key is in place. Mozilla's robot checks each version in minutes; its
    people may review it, which can take days, and every update waits. Until it is listed, Firefox readers have the bookmarks-bar key,
    INSIDE DEBASER signed out (decision 76), FROM THE HOUSE where it is open to them, and PLAIN TAB. addons-linter 10.16.0: no errors.
    Proved by `scripts/drive-see-firefox.cjs` (the real Firefox copy in Firefox 161, 12 steps; mutants `bridge` and `everysite` each fail).
83. **INSIDE DEBASER first.** LUKE, 2026-11-29 ~18:10Z, typed to the coordinator: "the browser needs more work,  by defauly it needs to
    open "inside debaser" however see what can be done regarding allowing log ins on sites like openfront and accessing the browser as a
    real browser within our own site. i know its possible so persist in fixing the implementation to be more like what im asking for by
    default". AUTOMATIC's first choice is INSIDE DEBASER (the page in BROWSER's own frame, from the reader's own browser through the
    extension), with any extension version; REAL PAGE is taken by itself only where INSIDE DEBASER can't show the page (a sign-in, bank
    or payment page, where the bar is never put; a site that stops itself inside another) and the extension is 0.9.0 or newer with leave
    for the site. This replaces decision 79's order and decision 81's "AUTOMATIC's first choice once the extension is 0.9.0". REAL PAGE,
    PLAIN TAB and FROM THE HOUSE stay as picks under LENS ▾, remembered per site. Signed in INSIDE DEBASER (openfront.io first): being
    researched, a plan to Luke through the coordinator before anything is built. Proved by Temp/check-seeing.cjs (seen failing on the old
    order) and drive-see section `real`.
84. **SIGN-IN COPY (extension 0.9.2).** LUKE, 2026-11-29, to "BROWSER signed in: ... Which way should it sign you in?" (Sign-in copy
    (Recommended) / House browser, me only / Both / Keep REAL PAGE): "the sign in copy but mass automated by default". The coordinator's
    relay: on by default for every site shown INSIDE DEBASER, no per-site ADD or press; his yes to the `cookies` permission in 0.9.2;
    "copy on show", not everything up front. A site framed inside debaser.site is signed out because a browser sends a framed site only
    its SameSite=None cookies. So, as BROWSER is about to show a page inside (`SeeingOwnFrame` waits for the answer, up to 2.5 s), the
    extension copies that site's cookies, as this browser holds them, into a partitioned cookie keyed to https://debaser.site
    (`extension/signin.js`; Chrome/Edge 119+): sent to that site only while debaser.site is the page on top, never anywhere else; the
    original never changed. Lines: only a site the extension may already show; never a never-list page's cookies (sign-ins, banks,
    payments); no cookie value ever leaves the worker (the page is told a count, the switch and why none); what is remembered to take the
    copies away is each one's address, name and reach, never its value; each copy follows its original (signed in again in a tab) and
    goes when it goes; off with [ STOP COPYING ] on the extension's SITES page, which takes every copy away (also before a site's leave or
    EVERY SITE is taken back). The first time, the frame says it once in plain words with a key to the SITES page. A copy is taken away
    by writing it again already expired in the partition, never by `chrome.cookies.remove`, which given a partition took the original
    too (the drive caught it signing the reader out of the site's own tab). Measured (drive-see-signin S7): a site that renews a
    rotating pass from inside the frame with a default (Lax) cookie signs the reader out inside AND in its own tab (the renewed cookie is
    refused in a frame, the old one is dead); a site renewing with SameSite=None stays signed in in both. Signing in again in a tab
    mends it, and the copy follows. The copy also signs that site in wherever debaser.site frames it (an embed on another debaser.site
    page), as it is keyed to debaser.site, not to BROWSER alone. Firefox: the same files; unproved there with real cookies (the drive is
    Chromium's). Proved by `scripts/drive-see-signin.cjs` (16 steps; mutants `never`, `visible`, `unpartitioned` each fail) and
    Temp/check-see-extension.cjs. Store submit for Edge and Firefox waits for Luke's word through the coordinator.
    0.9.4 (R1130-17, the coordinator's card from Luke's "tie up all the current loose ends", 2026-11-30): measured, once a site's leave
    is taken away in the browser's own settings (site access), the browser refuses the extension that site's cookies ("No host
    permissions for cookies at url"), so its copies can't be taken away then. Now: a copy is forgotten only once the browser let it go;
    the rest are kept as left over and taken away as soon as the browser allows (`sweepCopies`: the leave given back, any change of
    leave, each start; also every copy while copying is off, and one whose original went). And every copy lasted a day at most
    (0.9.4's `COPY_LIFE_SECONDS`), renewed each time BROWSER showed the site, a default the coordinator took. LUKE, 2026-11-30 (box,
    relayed by the coordinator), to "each copied sign-in lasts a day at most ... Should that stay?" (Keep the day / No time limit): "No
    time limit". So from 0.9.5 a copy ends exactly when its original does, never later, and goes on sign-out there, STOP COPYING, the
    site's leave taken back, or NEVER MAKE IT WORSE; a site's leave taken away in the browser's own settings leaves its copies until
    their originals' own end or until the extension may act there again. Proved by drive-see-signin S2b (a ten-day sign-in's copy stands
    ten days, and goes on sign-out), S8, S9, and the mutant `capped`.
    No player site left out (R1130-34, 2026-11-30): for the room's THIS LINK WON'T PLAY HERE on SERVER's Edge, a never-copy list (youtube.com,
    youtube-nocookie.com, google.com, twitch.tv; old copies swept with no press; a SITES page line saying they show signed out) was
    prepared for 0.9.5 and dropped before it shipped. LUKE, 2026-11-30, typed to UP NEXT: "okay forget the no copy list and old copies
    taken away, and the sites page line about YOUTUBE, GOOGLE AND TWITCH NEVER EITHER ... we had a working way around this, go back to it
    immediaitely and change all rules relating to it"; then, in the box, to which way around: "make sure sign ins all work perfectly and
    by default". So sign-in copy stays on by default for every site the extension may show, YouTube, Google and Twitch included, and a
    sign-in that breaks something is mended so it works, never fixed by leaving the site signed out (browser.md says so). The room error's
    cause was not proved when this was written (BROWSER's card).
    The cause, and the mend (0.9.5, R1130-34): the coordinator measured in Luke's Edge (his leave, 2026-11-30) that Google answers
    www.youtube.com/iframe_api, and a YouTube page framed in BROWSER, with a 302 to its "CookieMismatch" page while the copies ride along,
    even a fresh whole set; with copying off, 200, and YouTube inside BROWSER signed in by the browser's own SameSite=None cookies. So:
    whole sets and a once-only clean-up of every older copy at the update; debaser.site's own requests to a copied site go with
    no cookies (one dynamic request rule, frames excepted; the browser applies it only where the extension has leave for debaser.site too,
    measured 2026-12-01; 0.9.6 has that one host permission, LUKE, 2026-12-01, relayed by the coordinator, to "should the extension also ask
    for leave on debaser.site itself, so the room is protected from the first second?": "go ahead"); and NEVER MAKE IT WORSE. LUKE, 2026-11-30, to "BROWSER: YouTube and Google
    refuse a copied sign-in inside debaser.site ... When a site refuses its copied sign-in, what should BROWSER do?" (heal itself and offer
    a tab / always its own tab / one more try first): "it was working before so i absolutely know it is possible, persist in this". So no
    end state where YouTube inside BROWSER is signed out in Edge, and no "open it in a tab instead". Built: a site with Secure
    SameSite=None cookies of its own has its copy watched; if the frame never says where it is within 12 s, its copies go, BROWSER's tab is
    reloaded, and the site is shown with the browser's own sign-in, remembered with no time limit (LUKE, 2026-11-30, typed to the coordinator: "Make it so it doesn't forget
    after a set timeframe that can be annoying") until the pieces it was remembered with are gone (signed out there; pieces that end
    with the browser are not counted, so a restart never re-tests), and kept only if the frame then gets there. Copy first, not "no copy first" (the coordinator's order): a signed-out page with no redirect can't
    be told from a signed-in one without reading it, and a refusal can. Copies that keep their original SameSite (BROWSER's idea) were
    weighed and not built: a Lax copy never reaches a frame, so it is no copy at all for the sites the copy is for. Where a browser blocks
    third-party cookies (Firefox by default, some Chrome set-ups) a site so treated shows signed out inside BROWSER but opens; REAL PAGE in
    a tab is the way to it signed in there. Proved by drive-see-signin S10-S12 and the mutants capped, oldsets, guard, stay, forget, month; the
    real YouTube case is the coordinator's to look at in Luke's Edge once 0.9.5 is in his folder.
85. **HEAR through the extension (0.9.3).** LUKE, 2026-11-29, to building HEAR's no-strip way with the extension: "Build it with
    BROWSER's next version (Recommended)"; 2026-11-30, to "the extension needs one more permission than you OK'd ("offscreen": a hidden
    page inside the extension that does the listening, no warning shown to you) on top of tab capture. Build it, and when?": "Yes, build
    it now". The sound graph's `[ HEAR ]` asks the extension first (0.9.3 or newer, Chrome/Edge; Firefox has no tab capture). The key
    then says `[ NOW PRESS THE D ICON ]`: one press of the extension's own toolbar key on that tab (the first time the browser asks for
    `tabCapture`, an optional permission) lets it hear the tab, with no "sharing this tab" strip, until the page is left or reloaded.
    A hidden page inside the extension (`extension/off.html`, the `offscreen` permission) takes the tab's sound, plays it on (capturing
    mutes a tab), measures how loud each of 128 bands of pitch is, and sends the page only those 128 numbers, 30 times a second: never
    the sound, never recorded, nothing to the server. Only debaser.site's own top frame may ask, and only for its own tab. Measured
    (Edge 158): opening the side panel by the toolbar key does NOT count as the press `tabCapture` needs, so the key opens the side panel
    itself unless that tab is waiting to be heard (`openPanelOnActionClick` off, `action.onClicked`). The browser's own share stays the
    way without the extension, with an older one, or when the key is pressed again while it waits. Proved by
    `scripts/drive-see-hear.cjs` (16 steps, a real Edge with the extension; mutants `nopress` and `sound` each fail),
    Temp/check-see-extension.cjs and Temp/check-sound-graph.cjs (both seen failing first) and drive-sound-graph section `extension`.
    Unproved by script: the browser's permission box the first time, and hearing the sound go on (headless has no speakers).

## Risks, said once
1. **SERVER is beside everything.** The torrent page (no password at home), Jellyfin, the database and its dashboard, the
   screens engine, the remote-desktop gateway, the router and Tailscale are all reachable from the machine doing the
   fetching. This is proved shut first (Proof, "the attack list"), before anybody but Luke can use it.
2. **Your home address** is what sites see for everything fetched by the server's eye, whoever asked. A stranger's browsing
   looks like yours, to sites and to your internet provider. D2, D3, the limits and the malware block reduce this. They
   don't remove it.
3. **Pictures of anything can pass through SERVER.** Only malware and phishing are blocked (answer 16). Illegal pictures
   would pass through and look like yours. Nothing fetched is written to disk except a capture.
4. **Cloudflare's terms** (2.2.1(j), read 2026-11-23): not to be used "to provide a virtual private network or other similar
   proxy services", no personal exception. Luke: Cloudflare for now. `SEEING_MACHINE=off` in the site's settings turns the
   server's eye off at once. Everyone (answer 1) makes a complaint likelier than a few people would.
5. **Scripts from the start** (answer 7) make the server's eye a much bigger thing to lock down, and more of each site's own
   requests go out from your house.
6. **Phishing flags.** Pages only ever exist inside a signed-in person's frame. No address shows somebody else's page by
   itself, nothing is indexed, and sign-in pages are never shown.
7. **Ads and trackers are refused** in every lens: some sites' terms object, and some will ask for it to be switched off.
8. **It will not work everywhere.** The two eyes have a published table of what works (Phase 2), and a refusal says why.
9. **Upload.** Pictures pass through the tunnel (about 54 Mbit/s up, shared with everything). Video and sound never do.

## What exists, and what it is called here
- **Page and module:** `app/lib/ui/modules.ts` (a new `browser` key), `SiteWindow` with `fill`, as READ and BEATBOX use.
- **No taskbar, Start menu or desktop icon exists** (removed 2026-11-14), so none are made; the module key is the launcher.
- **Room:** `playInMainRoom`, `addToMyQueue`, `useRoomKey`, `SplitKey`, `recognizeLink`, `queueRefusal`, `probeVideoLink`.
- **Guarded fetch:** `app/lib/web/safe-fetch.ts`. It has no any-site mode and no check of what a name resolves to, because
  every caller has a list of hosts. Both are added there, beside the existing functions, whose behaviour doesn't change.
- **Tags:** "Tag Station" is DISCOVER now, a read-only map. Captures use the forum's tag words (`tag-vocabulary.ts`).
- **Search:** `SearchWindow` gets a PAGES group. **Forum:** a new anchor kind `page`. **Letters and recommendations:** a new
  kind `page` beside `link`.
- **Don't exist:** friends lists, third-party modules, a plug-in system, notes on web pages. The module's own boundaries are
  kept clean so they can come later; none are invented here.
- **History:** `user_plays` is for things played. Pages get a table of their own.

## The look: the site's, not Windows 95's
Luke's text describes teal, navy, grey and bevels. The site dropped those (docs/design.md, "Gnorp windows"), so BROWSER uses
the real look: tokens only, bracket keys, flat sections, 13px and up, instant feedback, no easing. The diagnostic feel comes
from the status line, the lenses and density, not bevels. Code draws no icons; the keys are words and text glyphs.

```
——— THE SEEING MACHINE ————————————————————————————————————————————————
[ WIKIPEDIA × ] [ BBC NEWS × ] [ + ]                                     tabs
◄ ► ↻ ■  [ https://en.wikipedia.org/wiki/Steve_Mann            ] [ GO ]
LENS: [ STANDARD ][ READER ][ WATCHERS ][ X-RAY ][ LOW-FI ][ DYE ] [ SEAM ][ LOUPE ]
MEDIA 2   [ KEEP PAGE ]   [ PAGE ]   [ SCAN ]   1998 ◄━━●━━► NOW   [ OPEN SOURCE ]
┌────────────────────────────────────────────────────────────────────────┐
│ the page                                                               │
└────────────────────────────────────────────────────────────────────────┘
DOCUMENT RECONSTRUCTED · SERVER EYE · 31 FILES · 14 REFUSED · LENS: READER
```
- **Tabs** (answer 4): up to 8, kept on the account with history; only the one in front keeps its page running, and coming
  back to BROWSER opens them again where they were. A page walked away from is reloaded, not kept alive.
- **The address is never sent to our server in a URL.** `/browser#see=<address>` (the part after # stays in the browser), and
  the page is asked for in a request's body. Nobody's reading lands in Cloudflare's or the site's logs that way.
- **Back and forward** here are the tab's own. The site's `◄ ►` (the undo trail) do not record pages read.
- **The status line** shows real steps only: `ACQUIRING SOURCE`, `PARSING DOCUMENT STRUCTURE`, `EXTRACTING MEDIA REFERENCES`,
  `APPLYING LENS: READER`, `DOCUMENT RECONSTRUCTED`, `SOURCE REFUSED: <why>`, `MEDIA SOURCE DETECTED`. No invented telemetry.
- **An empty tab** shows the address box, your recent captures and `[ SCAN ]`.
- Desktop first; no sideways scroll at 390.

## Themes (answer 5), all 18
| Part | What it wears |
| --- | --- |
| Window, keys, tabs, status line | tokens, like every window |
| STANDARD | nothing: the page as its makers sent it |
| READER | your theme's paper, ink, accent and links, or the book reader's `reader-light`, `-dark`, `-sepia` papers; site font or the page's; the reader's text-size keys |
| WATCHERS | names in the ink, refused ones on Rose chips, as faults are |
| X-RAY | outlines in the accent inks by kind (words, pictures, frames, scripts, links), labels in `text-label` |
| LOW-FI | palettes from existing dyes only: the theme's own, MONO (ink and paper), TERMINAL (Emerald on Black), AMBER, 1-BIT |
| THEME DYE (xiv) | every colour on the page moved to the nearest of your theme's dyes, keeping light and dark apart; pictures dithered to them |
| GLASS (xv) | the page's background clear so FLUID, SAND or the sea shows behind; each line of words keeps a solid strip of the window colour |
- The frame is told the theme as values read from `themes.ts` (`postMessage`); changing theme re-dresses an open page without
  reloading it. A new theme needs no work here.
- Words the lens colours must read 4.5:1 on every theme: a check walks all 18, as `check-themes` does. STANDARD is exempt.
- LOW-FI's scanlines and flicker are steps, never easing, and stop under `prefers-reduced-motion`.

## The two eyes
One interface (`SeeingEngine`: open, stop, a document or a refusal, the media it found, the watchers it refused). A lens never
knows which eye is in use.

### SERVER EYE: nothing to install, no sign-ins
1. The page asks `/api/see/open` with the reader's sign-in token and the address in the body. Token checked first
   (backend.md), then their limits.
2. **The guarded fetch**, a new any-site mode in `safe-fetch.ts`: http or https, ports 80 and 443, no user names in the
   address; the name looked up by a resolver that refuses known malware and phishing (answer 16; 1.1.1.2, its choice checked
   at build); **every** address it resolves to must be public; the connection goes to that same checked address (undici
   `Agent` with its own `lookup`, so a name can't change its mind between check and use); the same on every redirect; the
   site's own hosts refused. Refused ranges include loopback, 10/8, 172.16/12, 192.168/16, 169.254/16, 100.64/10
   (Tailscale), 0/8, multicast, IPv6 loopback, ULA, link-local, mapped and NAT64 forms, and the house's own public address.
   No cookies, no Authorization, no Referer, no header of ours but a plain user agent. 15 s, 8 MB a page, 5 redirects.
3. **The rewriter**: a real HTML parser (`parse5`, a new small dependency) and postcss for styles. Links become hook clicks;
   pictures, styles, fonts and scripts become signed asset addresses; `base`, `meta refresh`, the page's own CSP and
   service-worker registration go; known ad servers and trackers are refused, noted for WATCHERS, and their boxes marked for
   BILLBOARD. Text encodings other than UTF-8 are converted. A PDF or EPUB is offered to READ instead.
4. **Signed assets**: the frame can't send a sign-in token, so every asset address carries a signature over the address, the
   person and an expiry (one hour). No signature, no fetch: it is never an open proxy. Types allowed: pictures, CSS, fonts,
   scripts, JSON and text for a script's own requests. Never HTML as a document, never video or sound. `nosniff`, and SVG
   with a sandbox policy. Served from **`see.debaser.site`**, its own hostname (one tunnel rule and one DNS record: Luke's OK
   when it's built).
5. **The frame**: `sandbox="allow-scripts"`, never `allow-same-origin`, never top-navigation, popups or downloads. The
   document is handed over as `srcdoc`, so the page has no origin: no cookies, no storage, no way to our session. Its CSP
   allows our asset host only. Our small hook (a nonce) speaks by `postMessage`, which the page accepts from that frame's
   window only and treats as hostile.
6. **Scripts on** (answer 7): the hook gives the page in-memory storage and passes its `fetch`/XHR to the parent, which asks
   for them under the same checks. Workers, service workers, WebSockets and WebRTC are refused, and counted on the status
   line as `REMOTE SCRIPT RESTRICTED`. `[ SCRIPTS OFF ]` on the PAGE panel switches a site's scripts off.
7. **Forms**: GET searches work. Password boxes are dead and say so; other forms open the source instead.
8. **Limits, to start**: 400 pages a day and 60 a minute per person, 200 files a page, 6 fetches at once per person and 40 for
   the whole site, 256 MB of short-lived memory cache, nothing on disk. They sit in one file.
9. **Off switch**: `SEEING_MACHINE=off`. The outgoing route is one setting too (`SEEING_EXIT`, `direct` today: home), so the
   move to his own server changes a line.

### OWN EYE: the extension (D1)
- A Manifest V3 extension for Chrome and Edge, its own folder `extension/`. It acts only on sites the reader adds with a press
  (optional permissions asked one site at a time), and talks only to `https://debaser.site`.
- **A day's trial first**, before anything else is built, on the test list, signed in: which sites show and stay signed in
  - (a) inside BROWSER's tab (the extension lifts the site's no-framing header, for frames made by debaser.site only);
  - (b) in a normal tab beside it, with the lenses drawn on that tab and the machine in Chrome's side panel.
  Not known yet: cross-site cookie rules often sign a framed page out, so (a) may fail on many sites. (b) works wherever the
  site works. The result is a table Luke reads before choosing how OWN EYE opens.
- **Sign-in always happens on the real site in a real browser window**, never in a frame and never through SERVER. Google's,
  banks', payment and other sign-in hosts are on a never-framed list, because lifting a no-framing header removes that
  site's protection against disguised clicks.
- The extension never reads passwords or cookies, and sends the site only what the reader presses: a media item, a capture.
- Pages here are fetched by the reader's own browser, so sites see the reader's address (answer 2 was about the server's eye).

## Lenses
`app/lib/seeing/lenses/`: one file each, a registry, and nothing about one lens in another. A lens is any of: a change to the
document, a stylesheet, an overlay, its settings and its theme part. Switching is instant and needs no refetch. Per-site memory
(xvi) is a registry setting.
- **01 STANDARD**, **02 READER** (main text, pictures, reading order; our own extraction over the parsed document),
  **03 LOW-FI**, **04 X-RAY** (outlines, a tree, and a panel for the element you point at), **05 CUSTOM** (your own recipe from
  building blocks: text only, pictures only, links only, invert, mono, high contrast, hide, recolour; saved, shared as a
  recipe, never as code).
- **WATCHERS** (i): who was on the page, by company where known, and what was refused. Facts about the page, never about people.

## Every idea, and where it lands (answer 8)
| # | Idea | What you do | Phase |
| --- | --- | --- | --- |
| i | WATCHERS | the lens above | 2 |
| ii | SEAM | drag a line; a lens each side | 3 |
| iii | LOUPE | a box under the pointer in another lens, or the same words at 2x, 3x, 4x | 3 |
| iv | ERASE | point, press, gone; remembered for that site; one key brings everything back | 3 |
| v | BILLBOARD | STREAM ART where ads were (saved, not hidden pieces; a press opens the piece) | 2 |
| vi | TIME DIAL | a year; the Internet Archive's copy nearest it, through the same eye. Also offered when a site refuses | 3 |
| vii | SCAN | a random page of the small, old web, from public lists; a press marks it good or tunes on | 3 |
| viii | SEE key | `[ SEE ]` beside outside links in posts, comms, letters and MEDIA's reading rows | 4 |
| ix | TRAIL | your own walk as a map in DISCOVER's style, from your private history | 5 |
| x | SEEN TOGETHER | a page on your Room's screen, each person in their own lens; the host's scrolling leads | 6 |
| xi | MARGINALIA | a note on a passage (300 characters), shown to people who open that page here | 6 |
| xii | GRAFFITI | the Room's CANVAS over a page; a saved drawing keeps the page's address | 6 |
| xiii | SONIFY | a page's structure as a BEATBOX loop: headings the beat, links the notes | 6 |
| xiv | THEME DYE | the lens above | 3 |
| xv | GLASS | the lens above | 3 |
| xvi | SITE MEMORY | each site remembers its lens | 3 |

## Media to the Room
- **Found** in the document (video, audio, sources, `og:video`, oEmbed, JSON-LD, known embeds, links to media files) and, while
  scripts run, by watching the page change. The tray (`MEDIA 2`) lists title, site, kind, length when the page says it, and
  what can be done. Never counts, ratings or views.
- Each one is `[ ▶ PLAY IN ROOM │ + QUEUE ]`, the existing halves: your room, or the room you're in by its own rules.
- **The ladder** ("ideally find a way"), the first rung that works:
  1. a platform the Room knows (YouTube, Vimeo, Twitch, a media server): its own player;
  2. a direct https video, sound or stream file (`recognizeLink`), proved by `probeVideoLink` in this browser;
  3. the page's own declared player (oEmbed, `og:video`): framed in the Room in a sandbox, not in step with others, and marked
     `NOT IN STEP`. Today `queueRefusal` frames nothing unlisted; this is a new, separately marked kind, and the first player
     from a new host asks the host of the room to allow it;
  4. cast the tab: the browser's own "share this tab" into the Room, through SCREENS' room sharing (its relay key is still
     waiting on Luke). Protected video comes out black: the browser's rule, and nothing here gets round it;
  5. plays in the page only, saying why.
- Never shown as captured when it isn't. Blob addresses, encrypted streams and signed-in streams are not extracted.
- **Where it came from** is kept: the page's address and title, the media's, and when.

## Captures (Phase 5)
- `[ KEEP PAGE ]`: address, title, description, site, picture, language, date, your tags and note, up to 20 quotes (300
  characters), and **a full copy** (answer 11): the READER form plus the cleaned page, no scripts, no forms, no frames,
  pictures shrunk, 10 MB at most. Shown only in the sandboxed frame, with the source's link on top; `noindex`. `[ KEEP A COPY
  AT ARCHIVE.ORG ]` is offered too, and only on that press.
- **Everyone sees it straight away** (answer 12), as D4 says. The key says `EVERYONE WILL SEE THIS` beside it.
- **A private page can't leak**: the copy is always made by the server's own signed-out fetch, never from what your signed-in
  browser sees. If the signed-out page differs, you get a card only, private to you. This is fixed.
- A capture's owner deletes it; anybody can REPORT it (the moderation that exists); a moderator hides it. A takedown address is
  written on the copy.
- **Goes to** (answer 13) Ctrl+K, letters, forum (`page` anchor, TALKED ABOUT IN works at once), recommendations; then MEDIA's
  feed as a PAGES lane and DISCOVER by its tags (never Claude's words without a separate OK).
- History (answer 15): private to the account, one key to clear it, 90 days.

### Database changes (none now; each needs Luke's typed OK when built)
In plain English: **one small migration at Phase 2 and one at Phase 5**, adding tables and widening two lists. Nothing is changed or deleted.
- `seen_pages` (the card; everyone reads, its owner adds and deletes, moderators hide), `seen_page_copies` (the copy's words for
  search and where its file sits), `seen_notes` (quotes and MARGINALIA), `seen_media` (media found on it), `browse_tabs` and
  `browse_history` (owner only). A private storage bucket `seen` on `I:\DEBASER\files`.
- `page` added to the forum's anchor kinds and to letters' and recommendations' kinds.
- A small one at Phase 2: `browse_log` (account, site name, time; written by the server only, read by Luke only, kept forever, D3).
Row Level Security on all; stream guests make and read nothing. Mock and Supabase repositories both.
Until Phase 5, tabs and history live in the browser only.

## Phases
Each is its own build session, ends live and proved, and stops for Luke to look.
1. **The shell.** Module, page, tabs, address bar, ◄ ► ↻ ■, lens keys, status line, a built-in test page. Off the bar until
   ticked, WIP tag. No fetching. Themes proved on all 18.
2. **The server's eye**, seen by Luke only at first: guarded fetch, rewriter, frame, signed assets, scripts on, READER,
   WATCHERS, BILLBOARD, limits, off switch, the table of what works. Opens to everyone (D2) only after the attack list passes
   and Luke has looked. **1 and 2 are the smallest first build.**
   - 2b, beside it: the extension's trial day (D1). Its result is a table, not a product.
3. **Lenses**: X-RAY, LOW-FI, THEME DYE, GLASS, CUSTOM, SEAM, LOUPE, ERASE, SITE MEMORY, TIME DIAL, SCAN.
4. **OWN EYE and the Room**: the extension for real, the media tray, rungs 1 to 3, the SEE key. (Rung 4 waits for SCREENS.)
5. **Captures** and their places, history and tabs on the account, TRAIL. The migration.
6. **Together**: SEEN TOGETHER, MARGINALIA, GRAFFITI, SONIFY, rung 4, MEDIA's PAGES lane, DISCOVER. Polish throughout.

## Out of scope
Logins through the server; a Chromium on SERVER; passing video or sound through the server; saving video;
getting round DRM, paywalls, CAPTCHAs or bot checks; scraping pages for the feed (a page is read because a person asked for
it); phone design; a plug-in system; friends lists; anybody's own lens code running.

## How each phase is proved
Local dev server and mock data first; the live site only to confirm it is there.
- **The attack list** (`Temp/check-see-attack.cjs`, offline with a fake resolver and fetch, each case watched failing with its
  guard removed): every refused range in every spelling (decimal, octal, hex, mapped IPv6); a name that resolves public then
  private; a redirect to loopback, the LAN, Tailscale and the site's own hosts; ports; user names in an address; oversize,
  slow and endless bodies; compression bombs; wrong types; HTML served as a picture; an SVG with a script; an altered, expired
  or another person's signature; no token; the off switch. Then once for real, on SERVER, with a test page that points at each
  service listed under Risk 1: every one refused, and the log of each shows no visit.
- **The frame** (`scripts/drive-see.cjs`, a local hostile page): can't read cookies, storage or the parent; can't navigate the
  top, open windows, download, or reach any host but ours; forged messages ignored.
- **The rewriter and lenses**: checks on saved pages (a news page, a Shift_JIS page, broken HTML, a 5 MB page), and a contrast
  walk of READER, WATCHERS, X-RAY and GLASS over all 18 themes.
- **The table of what works**: a fixed list (Wikipedia, BBC News, the Guardian, Hacker News, GitHub, archive.org, old Reddit, a
  one-page app, a paywalled paper, YouTube, X, Instagram, a 404, a redirect, a PDF), both eyes, recorded in
  `docs/seeing-machine.md`.
- **Room**: each rung with a local page, through the existing queue checks, `drive-room`-style.
- **Captures**: two test accounts; the private-page rule proved with a page that differs when signed in; visitors and stream
  guests refused what they should be; a hide and a delete.
- **The house loop** each time: verify, `checks:changed`, capture and audit (visual), `code-reviewer` on the diff, and
  `/security-review` before Phase 2 opens to anybody but Luke.
- **Can't be proved here**: how Cloudflare or a site will react over time; Google's behaviour with people's own accounts (no
  one signs in for them).

## Files (proposed)
`app/browser/page.tsx`, `app/components/seeing/*` (page, toolbar, tabs, viewport, status, tray), `app/lib/seeing/*` (engine,
history, lens registry, media finder, Room hand-over, capture, mock and Supabase repositories), `app/lib/seeing/server/*`
(rewriter, signing, blocklists; never imported by the browser, held by a check as `check-web-types` does), `app/api/see/*`,
`extension/` (Phase 4), and a small addition to `safe-fetch.ts` and `modules.ts`. CLAUDE.md gets a short BROWSER section with
Phase 2, saying that a page is fetched because a reader asked, and that this isn't scraping for the feed.
