SCRIPTS
=======

Tools the agent uses to *see* this site, kept in the repository rather than in `Temp/`.

Three of them are trivial to write and were, for most of this project's life, not written at all -
they were command lines retyped each time, which meant they were retyped wrongly. They live here
rather than in `Temp/` for a reason worth stating once: `Temp/` is gitignored, so a tool kept there
**does not exist on a fresh clone**, and a rule that says "use `Temp/verify-live.cjs`" is not a
guarantee when the file it names may be absent.

The distinction is deliberate:

    Temp/       scratch - check output, captures, one-off probes. Gitignored, and expected to be
                thrown away. The exception is Temp/check-*.cjs: tracked since 2026-11-04, because two
                machines each kept their own set and neither ran the other's. They stayed in Temp/
                because most compile into, and read from, folders beside themselves.
                Temp/check-resend.cjs stays ignored: it holds a mailbox password, and the repo is public.
    scripts/    tools that outlive a session, and that a rule points at by name.

drive-animate.cjs
-----------------
    node scripts/drive-animate.cjs --url <address>/animate [--only phase0,phase1,...] [--out <dir>]

ANIMATE (SPEC-animator.md) in a real browser, with made-up pen events: what `Temp/check-animate-*.cjs` can't reach (canvases,
storage, workers, keys, exports). A live check, run by hand against the mock server or the deployed site. It uses a throwaway browser profile,
and never signs in. It proves the numbers, not the feel: `docs/animate-pen-list.md` is what only a real pen can answer.
`phase6` is the interface's acceptance tests (SPEC-animate-ui.md), 400% zoom included.

measure-animate-ui.cjs
----------------------
    node scripts/measure-animate-ui.cjs --url <address>/animate [--name after] [--out <dir>]

ANIMATE's interface in numbers: how much of the window the sheet gets, how many keys are on screen, and how many presses a 6-frame
bouncing ball takes with the mouse. With screenshots at 1280x900 and 1920x1080.

run-checks.cjs
--------------
    npm run checks                      every check, in both directories
    npm run checks:changed              only the checks this work can affect (checks-changed.cjs)

**Which to run (Luke's rule, 2026-11-04).** Every task runs `checks:changed`. The whole suite runs before a big
feature and when `checks:changed` prints FULL RUN DUE: a week since the last whole run on this machine, or the last
one had a failure that is not on the red-on-purpose list, `scripts/known-red-checks.cjs` (`Temp/.last-full-checks.json`). "Changed" means commits not yet on GitHub, uncommitted edits and new
files, so another session's half-done work in the same folder can pick extra checks, and can fail them.

**How it picks.** No list of areas to keep up to date: a check is picked if it is a changed file, names one, compiles
something that imports one at any depth, or walks `app/` and anything there changed. It errs towards running more: a
moved file counts as both paths, and if git cannot compare with origin/main it runs everything.
`scripts/check-checks-changed.cjs` holds the picking, because a picker that picks too few still says "all passed".

**Compiled with `--strictNullChecks`,** as the site is. Without it a check cannot compile `if (!result.ok)
result.reason`, and six checks tested nothing at all until 2026-11-04 because of it.

Runs every `check-*.cjs` in `Temp/` **and** in `scripts/`, in name order, compiling each one first
from the `npx tsc ...` lines in its own header comment. Those lines run as the same compiler straight
through node (`node node_modules/typescript/bin/tsc ...`): `npx` alone costs about five seconds a call here. The live checks are skipped by name (they need
Supabase credentials and sometimes two accounts).

**Both directories, and that is a fix rather than a convenience.** It globbed only `Temp/` until the
CDP instruments were moved into `scripts/` - and moving `check-deployed.cjs` with them silently
dropped it from the suite, because the file changed address and the loop did not. The run still said
"all passed"; it just said it about 59 checks instead of 60. A check that leaves a suite by being
tidied is the same fault as a check that has never failed, and harder to notice, so a check the
documentation names is now tracked in `scripts/` *and* still run here.

**The checks that run sign in, and sign nobody up.** A policy cannot be asked anything without a session,
so a live check signs in as the kept test accounts TEST ACCOUNT A-D (`testAccountClient` in browser.cjs),
which no list of people on the site shows (`profiles.is_hidden`). They used to sign a new account up per
run, which filled `/users`; `npm run db:sweep` is still there for any old leftovers.

There used to be a second copy of this runner in `Temp/`, and this file used to invite people to run
it. It had drifted a thousand bytes behind the tracked one, which made it a runner that silently
skipped the tracked one's own fixes. It is deleted; there is one.

**The header is read to its closing `*/`, not to line 20.** It used to be `slice(0, 20)`, and that
broke a check whose header grew past twenty lines: its compiles never ran, so it was handed whatever
the *previous* check had left in a scratch output directory. It reported a pass against stale
compiled code, and when it failed it failed for a reason unrelated to the source - which made a
working check look flaky for three separate turns. A header may now be as long as it needs to be.

read-site.cjs
-------------
    npm run deploy-status               wait for Vercel to build the pushed commit; stops loudly if GitHub cannot be asked
    npm run read                        the deployed site, default expectations
    npm run read:local                  a local `next start` on :3210
    npm run read -- "+ NEW POST"        expect this text to be present
    npm run read -- --absent "[ SHELF (" expect this text to be gone
    npm run read -- --url <address>     read any route
    npm run read -- --ua phone --url <address> <text>
                                        ask as a phone (or --ua desktop): that browser's User-Agent and
                                        Sec-CH-UA-Mobile are sent, and the address served is printed. The
                                        phone rule (proxy.ts) reads Sec-CH-UA-Mobile first, else the
                                        User-Agent, and forwards only /, /account and /media. Without
                                        --ua, nothing changes.

**This is the agent's eyes for the *bytes*.** It reads the HTML a visitor's browser gets and reports
whether the text the caller names is present or absent - and it is not the only instrument now: a
capture is readable too (`npm run shot` writes one, `npm run panes` counts the colours inside a box of
it, `npm run stages` does that per render stage, and the file-reading tool opens the file). What no
tool here does is judge an aesthetic or watch motion - one still frame is one state, not a hover, and
a capture is evidence only if it is newer than the code it is said to prove.

It strips React's text-node comments before matching, which is the whole reason it is a script: the
player's music key is served as `[ <!-- -->♪<!-- --> <!-- -->MUSIC<!-- --> ]`, so a plain grep for
`[ ♪ MUSIC ]` finds nothing and reports a change missing that is present. That misled twice here,
each time looking like a stale deploy rather than a wrong pattern.

What it proves: the bytes are right. What it does not prove: that the page reads well. A passing read
is *"the served HTML contains X"*, never *"it looks right"*.

capture-qa.cjs
--------------
    npm run capture                     build first, then this starts a server and captures 12 routes
    npm run audit                       reads what it wrote

Writes `Temp/qa/<route>.html` - the pre-JavaScript HTML of every route, which is also what a screen
reader and a crawler get. `qa-audit.cjs` reads those files and reports unnamed fields, controls
too small for a thumb, text too small to read, and colour pairs below the contrast floor.

It exists because those captures used to be made **by hand** and went two days stale, so the audit
reported on a build nobody was shipping. The route list is read out of `qa-audit.cjs` so the two
cannot disagree about what is being audited.

A capture is a snapshot: `Temp/qa/` must be newer than the components, or the audit's pass means
nothing. Re-capture after any change that alters what a component renders.

Read the output: it ends with the questions no script can answer, which is where a person comes in.

qa-audit.cjs
------------
    npm run audit                       reads Temp/qa/*.html and reports

**Tracked in `scripts/`, not `Temp/`.** `.claude/rules/core.md` names this as step 3 of the ship loop, and
`capture-qa.cjs` reads `ROUTES` out of this file so the two cannot disagree about what is being
audited - so neither works from the gitignored folder. Its *input* is the snapshot in `Temp/qa/`;
what it holds is the route list and the rules.

db-backup.cjs
    npm run db:backup
    A copy of every table, as JSON, to Documents/debaser-backups, the 14 newest kept. Reads only (now the live database on
    Luke's PC, through db.cjs). Since 2026-11-18 the 04:00 task DebaserBackup runs scripts/host/backup.cjs instead (a full
    pg_dump, the files and the server's settings into I:\DEBASER\backups on SERVER, 30 kept; it holds addresses and
    password hashes, so it stays out of the repo); this one is an extra, by hand.

db.cjs
------
    Nothing it prints or throws holds the database's address, a password or the command line, whatever fails
    (scripts/db-quiet.cjs, shared by the other database scripts; proved by Temp/check-db-quiet.cjs).
    npm run db -- "select count(*) from public.profiles;"
    npm run db -- --file supabase/cleanup/verify-live-schema.sql
    npm run db -- --json "select ..."
    npm run db -- --write "..."         changes something - refused without the flag
    npm run db -- --dry-run "..."       print the command, and run nothing

    npm run db -- --cloud ...           the OLD cloud project instead (the way back; write nothing there)

SQL against the LIVE database, which since 2026-11-18 is the self-hosted Supabase on Luke's desktop PC
(SPEC-self-hosting.md): `supabase db query --db-url` to 127.0.0.1:5432, with the password read from
G:\DEBASER-HOST\supabase\.env and never printed. It works on the desktop only. With `--cloud` it asks the old
cloud project through `supabase db query --linked`, with the personal access token from `.env.local`. This is the only tool here that
can ask the *database* a question rather than asking what a visitor would see, and it is what the
database rules in `.claude/rules/core.md` (Safety) run on. The write guard is deliberate: leave it alone.

drive-floating-player.cjs
-------------------------
    node scripts/drive-floating-player.cjs --base http://localhost:3001 --mock      on the dev-mock server
    node scripts/drive-floating-player.cjs --base <site> --env-test <path>          live, as kept test account A

The floating player and the arrows in a real browser (SPEC-floating-player.md): that a playing video stays the same
element with the same address through scrolling, PIP, dragging, other pages and the arrows, which a server render can't
show. Not in `npm run checks`: it needs a running site and a network. It writes screenshots to `Temp/browse/float-*.png`.

drive-contained.cjs
-------------------
    node Temp/run-mock-drive.cjs scripts/drive-contained.cjs [--built] [--only a,b]   one piece of the page made to break: the rest stays up, and it is written down

drive-rounds.cjs
----------------
    node Temp/run-mock-drive.cjs scripts/drive-rounds.cjs     ROUNDS with real keys: it stands, runs, jumps, shoots, blocks (`rounds/README.md`)

drive-watch-in-room.cjs
-----------------------
    node scripts/drive-watch-in-room.cjs --base http://localhost:3001 --mock        on the dev-mock server, one person
    node scripts/drive-watch-in-room.cjs --base <site> --env-test <path>            live, as kept test accounts A and B

`[ WATCH IN ROOM ]` and `[ ADD TO ROOM ]` in a real browser (SPEC-floating-player.md, part 3). Live it starts two rooms as A
and ends them, and prints their ids: each leaves an ended record and a board thread to delete, so ask Luke.

drive-device-wake.cjs
---------------------
    node scripts/dev-mock-live.cjs 3341                                                  first: a local server, every switch on mock
    node scripts/drive-device-wake.cjs --base http://localhost:3341                      an untouched second device (--only file,
                                                                                         server, youtube, bar or allowed)
    --only gap   how far apart the two devices play, over a minute and after a pause and play (fails if nine in ten
                 readings are over 0.15 s)
    --only kept  after one press, the second device keeps its sound through video, song, video
    --only lining  a device that gets its film late says LINING UP, and stops once in step

One account on two devices where the second has never been pressed, in a browser that keeps its real autoplay rule: it must
start muted and in step and say its sound is waiting (the music bar on its own cannot start muted there: it says so and starts
in step at the first press). The first device is never disturbed by it. Test media are made by the drive; YouTube and
LUKE'S SERVER are stand-ins.

drive-same-account.cjs
----------------------
    node scripts/dev-mock-live.cjs 3319                                                  first: a local server, every switch on mock
    node scripts/drive-same-account.cjs --base http://localhost:3319                    your room on two devices (two tabs, one account)
    node scripts/drive-same-account.cjs --base http://localhost:3319 --only-bar         only the music bar part
    node scripts/drive-same-account.cjs --base http://localhost:3319 --jellyfin http://127.0.0.1:8099
                                                                                         LUKE'S SERVER kept in step, against a local copy of
                                                                                         the bridge: PORT=8099 EXTRA_FRAME_ANCESTORS=http://localhost:3319
                                                                                         node G:\MEDIA-HOST\debaser-bridge\bridge.cjs

One account on two devices in one room (Luke, 2026-11-27; `app/lib/watch/device-lead.ts`): the device touched last leads and
the other follows it, in the room window (play, pause, a jump, PLAY in FILES, the back key) and on the music bar with no window
(play, pause, NEXT). Its test sounds are made by the drive itself. The Jellyfin part plays a real film from Luke's Jellyfin
(Big Buck Bunny) as the shared Guest account.

drive-first-visit.cjs and dev-mock-signed-out.cjs
-------------------------------------------------
    node scripts/dev-mock-live.cjs 3351                                                 a local server, every switch on mock
    node scripts/drive-first-visit.cjs --base http://localhost:3351                     the desktop tour (FIRSTVISIT)
    node scripts/dev-mock-signed-out.cjs 3352                                           mock data, real sign-in pointed nowhere
    node scripts/drive-forumfix.cjs --base http://localhost:3352                        the lost-account quiet line and window

The first-visit tour of the board (2026-11-20): seven steps outlined in turn, SKIP / Esc / DONE remembered, the TOUR key in
MODULOS, reduced motion, a new account after PRIVACY. Since Luke's "everyone once more" (same day) the key is
`debaser.tour.v2` and EVERY reader not toured under v2 gets it on /forum, signed in or out, which holds the page: a drive or
check that opens the board seeds `debaser.tour.v2` = 'skipped' (beside `debaser.lost-account.never.v1`). A fresh
`npm run shot` (browser.cjs `open`) seeds it too, signed in or out; add --tour to see the tour.
The lost-account window only shows with real (non-mock) sign-in, hence dev-mock-signed-out.cjs.

drive-live.cjs and dev-mock-live.cjs
------------------------------------
    node scripts/dev-mock-live.cjs 3317                                                 a local server, every switch on mock
    node scripts/drive-live.cjs --base http://localhost:3317                            then the drive, as a visitor

Live streams in MEDIA and rooms (SPEC-live-streams.md): the [ ● LIVE ] key, LIVE ROOMS first (one room seeded in the mock
store), Twitch and YouTube lives through our server (the real platforms), + QUEUE as a visitor, PLAY opening Twitch's own
player in your room and the room saying LIVE once it plays, the feed's LIVE places, no counts, nothing asked of Supabase.
Not in `npm run checks`: it needs a running site and the network. Screenshots go to `Temp/browse/live-*.png`.

probe-twitch-play.cjs
---------------------
    node scripts/probe-twitch-play.cjs --base <site> --browser edge|chrome                 does a Twitch live play in our room?
    node scripts/probe-twitch-play.cjs --base <site> --browser edge --block "usher\.ttvnw\.net" --recover

Read-only, signed out (SPEC-live-streams.md; Twitch's "network error (Error #2000)", 2026-11-17). Plays a Twitch live from MEDIA's LIVE
key and reports from inside Twitch's player: its error text, whether its video advances and decodes frames, failed Twitch requests.
`--block` refuses matching requests as a blocking extension would: refusing Twitch's stream server (usher.ttvnw.net) is what
makes Twitch show #2000. `--recover` then checks the room's note (top, lets presses through, links to Twitch), unblocks, presses
Twitch's own RELOAD and play, and expects the stream to play and the note to go. `--jitless` stands in for Edge's enhanced security.
`--fake-gate` makes our live list say the channel needs a Twitch sign-in while the stream really plays (a viewer signed in to Twitch):
the room's sign-in note must show first and be gone once it plays. `--q <words>` searches Twitch under LIVE for a stream that embeds
(the most-watched list is often 18+ lives that ask for a sign-in, or streams whose owners turned embedding off); `--row N` picks
the Nth row that needs no sign-in.

drive-visualiser.cjs
--------------------
    node scripts/drive-visualiser.cjs --base http://localhost:<port> --privacy open [--reduced]   on a local dev server, as kept test account A

The stream room's music visualiser in a real browser (Luke's list, 2026-11-14): starts a private room, queues a site song, switches
the visualiser on, and reads that it listens through one kept copy of the sound, that the level it shows follows the song (playing,
paused, playing again), that each slider is named and BRIGHTNESS and REACT change the picture, and, with --reduced, that under
"reduce motion" one still picture shows. Run it locally, not on the live site (core.md, "Test locally"): on a dev server the room is a
mock but the board is real, so each run leaves one real board thread by TEST ACCOUNT A: list them for Luke. It records no sound.

drive-screens.cjs
-----------------
    node scripts/drive-screens.cjs [--port 3391] [--engine-port 8491] [--only closed|open|rdp] [--console]

SCREENS in a room (SPEC-screens.md, phase 3): the owner's PC screen on the room's screen, its settings panel and CONTROL, in a
hidden browser. It starts and stops everything itself: the engine (`engine/target/release/debaser-engine.exe`, in its DRY RUN: what
the mouse and keys would do is written down and nothing reaches Windows; 127.0.0.1 only, 120 seconds) and the site's dev server on
mock data with the Supabase address empty, so nothing reaches the live site. Part 1 starts the server without `SCREENS_DEV_OPEN`
and reads that a room has no `[ SCREEN ]` key and the routes give nothing away; part 2 starts it with `SCREENS_DEV_OPEN=1` (the one
local-proof exception in `app/lib/screens/host-server.ts`) and reads frames decoding in the room from the browser's own receiver
statistics, 16:9 and 720 making the picture 1280x720, the pointer and a letter arriving at the engine as the right screen pixel and
scan code (the engine's own `GET /control-log`) however the picture is drawn, Ctrl+Alt+Shift+Q letting go, and the connection
closing when the room's own picture comes back. Since the engine gained them: SOUND (not offered on the PC itself; with the drive's
test-only mark standing in for a device that is not the PC, Opus packets arriving from the engine's test tone and stopping again), a
made-up CONTROLLER reaching the engine's record only while control is held, the picture's pointer taking the PC's pretended shape at
the picture's scale, and Esc typed to the PC closing nothing of the site's. It never uses port 8478 (the engine that is live on this
PC) and refuses to start when its own ports already answer. It refuses to run during a League match (exit 3). Its pictures of the room
(`Temp/browse/screens/`) leave the PC's own screen out. The rules themselves are held by `Temp/check-screens.cjs`.
Part 3 (`--only rdp`, needs no engine) is THE SERVER BY REMOTE DESKTOP: the real gateway (`scripts/host/rdp-gateway.cjs`) on
127.0.0.1:8492 with a pretend guacd on 8493 that draws a red screen and writes down what reaches it: REMOTE goes straight to the
server, control is on from the start, a short Esc is the server's, holding Esc lets go, and the FIT switch sizes the server.

host/server-remote.cjs and host/rdp-gateway.cjs
-----------------------------------------------
    node scripts/host/server-remote.cjs status | on | off   [--host <folder>] [--no-start] [--no-restart]

The server by Windows Remote Desktop (SPEC-screens.md, "The server: Remote Desktop"). ON makes the secret the site and the gateway
share (never printed), makes `G:\DEBASER-HOST\rdp.env` for Luke to fill in (the server's address and a Windows sign-in; never read
back or printed by any tool), copies the gateway into the host folder, lists it in services.json, starts it, adds the one tunnel
route (`debaser.site/api/screens/rdp-socket` -> 127.0.0.1:8479) and restarts the tunnel and the site. guacd runs in Docker as
`debaser-guacd` (127.0.0.1:4822). OFF undoes all but rdp.env and guacd.

drive-queue-filters.cjs
-----------------------
    node scripts/drive-queue-filters.cjs [base]   the stream queue's filters, MEDIA and FILES, in a real browser

Signs in as kept test account A, goes live, presses every filter key and reads what each search asks. On the
deployed site it leaves one ended stream, its board thread and one queue row (`supabase/cleanup/watch-test-streams.sql`
lists them; removing them is a delete, so ask Luke). Kept here, not in `Temp/`, so both machines have it.

leaguebot-advice-batch.mjs (and leaguebot-advice/prompt.mjs)
-----------------------------------------------------------
    node scripts/leaguebot-advice-batch.mjs status
    node scripts/leaguebot-advice-batch.mjs submit --champion Evelynn --deep --model claude-opus-5-5
    node scripts/leaguebot-advice-batch.mjs submit --next 20 --model claude-haiku-5-5     (--dry: plan and estimate only)
    node scripts/leaguebot-advice-batch.mjs collect      then: retry, for anything that failed the checks

LEAGUEBOT LIVE's Claude-written matchup, ally and dodge notes (SPEC-leaguebot-live-champs.md), written ahead of time
through Anthropic's Message Batches API (half price) and never at click time. Run on SERVER: it reads
ANTHROPIC_API_KEY from the site's own env file (G:\DEBASER-HOST\site.env; `--env` for another) and never prints it,
and writes one `<alias>.json` per champion to I:\DEBASER\leaguebot-advice (LEAGUEBOT_ADVICE_DIR or `--out` for
another), which `/api/leaguebot/advice` reads. `collect` also rewrites each finished champion's handoff in
docs/leaguebot/champions/ (hand notes under HAND NOTES are kept). Each run spends money: say so to Luke first.

web-fetch.cjs
-------------
    npm run web:fetch                   run the MEDIA page's hourly fetch now, and print what each source saved

The fetch is pg_cron's job `web-ingest`, at minute 17 of every hour, and a change to what it saves can only be
seen after it has run: one session waited 50 minutes for it. This runs the job's own command (read from
`cron.job`, so it cannot drift from the schedule) through `db.cjs --write`. The command reads the ingest lock out
of Vault inside the database, so the lock never leaves it and nothing here prints it. It waits for the answer to
its own request id, so two runs at once cannot swap answers. It refuses between minutes 15 and 20, when the
hourly run is due anyway. It writes into the live stream like the hourly run: Luke's
standing OK (2026-11-03) covers running it to check work, nothing else.

verify-clean.cjs
----------------
    npm run verify:clean                verify the latest commit in a kept clean copy
    npm run verify:clean -- <sha>       another commit

Several sessions share this checkout, so one session's half-finished files can fail another session's verify.
This runs `npm run verify` on a commit in one kept git worktree outside the repository
(`~\.debaser-clean-verify`; not under AppData, which the Claude app redirects into its own package folder), where
only committed code exists. Packages are installed there once and again only when package-lock.json changes (a
junction to this folder's node_modules breaks Turbopack). A lock file next to the copy lets one session in at a
time, and the next one waits. A run takes about five minutes, so start it in the background. It proves the
committed code passes verify; the scratch checks in `Temp/` (`npm run checks`) still run in this folder.

db-cli.cjs, db-repair.cjs
-------------------------
    npm run db:list                     the migration history, remote against local
    npm run db:push:dry, db:push        `--include-all` is on both, and has to be (section numbers)
    npm run db:pull                     pull remote schema changes back
    npm run db:repair:list, :applied    adopt an existing schema into the migration history

Since 2026-11-18 both act on the LIVE database on Luke's desktop PC (`--db-url`, like db.cjs); add `--cloud` for the
old cloud project. What follows is how the `--cloud` way works. Both supply `--linked --project-ref <ref>` themselves, reading the ref out of
`NEXT_PUBLIC_SUPABASE_URL`, because `supabase link` writes per-machine state that a fresh clone does
not have. Both run the CLI as `node node_modules/supabase/dist/supabase.js` rather than `npx`: Node
24 on Windows refuses to spawn the `.cmd` shim.

sweep-throwaways.cjs
--------------------
    npm run db:sweep:review             the list, and it changes nothing
    npm run db:sweep                    the same list, then the removal

Every check that talks to the project signs accounts up - a policy cannot be asked anything without
a session - and it cannot delete them, because that takes the service role the site never holds. They
end up in the directory on `/users`, which is where visitors meet them: 284 of the 293 accounts there
on 2026-09-29 were the suite's. This runs the reviewed pair in `supabase/cleanup/`, review first, so
the survivors are read rather than assumed. **Run it after the last check run, never before it.**

browser.cjs
-----------
    npm run browser                     what session is up, if any
    npm run browser -- --start          open the reusable browser (detached, profile kept)
    npm run browser -- --start --signin ... and sign the kept TEST ACCOUNT A into it
    npm run browser -- --open <address> attach, arrive, and print what the page says
    npm run browser -- --stop           close it, and remove its profile

**Every browser tool here goes through this one file, and it is `playwright-core`, not a hand-rolled CDP
client.** The hand-rolled one worked, and was replaced on purpose: typing, keys, drags and media emulation are
a lot of protocol to write by hand, and each of them was a question that had to be answered by reading source
instead of by pressing something. `playwright-core` is the *core* package - it has no bundled browser and no
download step, which matters here: a full `playwright` install wants ~130MB of Chromium, and that download is
exactly what had silently failed before. It drives the browser already on the machine (the first of
`CHROME_CANDIDATES` that exists: on this machine that is Edge, since Chrome is not installed), with the same
`--use-angle=swiftshader --enable-unsafe-swiftshader` args, so WebGL still exists in a headless build.

**`--start` is what makes a session cost one sign-in instead of one per capture.** The browser is detached and
its profile is kept, so the signed-in page state, the loaded chunks and the cookies survive between tools;
every tool with `--attach` joins it. An attached browser is *stateful* - a capture from it is not a first visit
- so the tools say when they are attached, and `--fresh` reloads before the steps when it needs to be.

**A page that did not answer is a refusal, not a page.** Chrome's own error page renders, has a body, and
answers `0` canvases, so a capture taken at a dead address reads as "the pane is empty" - which is how
`Temp/browse/account.png` came to be a picture of *"This site can't be reached"* under the name of a page that
worked. The arrival **throws `NoAnswer`** before any file is written, and it does so on two independent
signals: the `net::ERR_*` name Chrome refuses the navigation with, and the arrival probe read out of the page
afterwards. `--allow-error-page` is the deliberate opt-out.

**A control is found by tier, and each tier was earned by a wrong press**: exact text, the first line, a
*prefix* of the whole text, then a substring - where an ambiguous substring is now a *refusal* rather than a
coin toss (`--allow-ambiguous` accepts it on purpose). The prefix tier is what stops `MASS` from finding the
palette's help text instead of the stage button, and the `within` scope is the **innermost** container holding
the phrase, because the first match in document order is the outer `<main>` and scopes to nothing.

screenshot.cjs, look.cjs, measure-panes.cjs, measure-stages.cjs, check-deployed.cjs
------------------------------------------------------------------------------------
    npm run shot -- --url <address>     take a picture after named presses; read it back as colour counts
    npm run look -- --url <address>     read the drawing buffer in-frame, and the DOM
    npm run panes -- --png <file>       read a PNG that is on disk - or capture one - and count colours per pane
    npm run stages -- --signin          the same, per render stage, reached through the workbench's own plates
    npm run deployed                    load the deployed site; read response BODIES, never hashed names
    scripts/png-read.cjs                the PNG decoder

`npm run shot` is the one to reach for when a question is about what the page *is*: it can name a sequence of
controls by their text (or a selector), hover them, focus them, press them, **type into one, press keys, drag
one onto another and scroll**, capture past the first screen or into one element, and it prints what it
pressed - because a sequence that quietly skipped its second press would write a picture nobody asked for and
call it a success. `--attach` reuses the session; `--scale 0.5` is a cheap reading; `--wait-for` waits for a
chunk to appear instead of for a stopwatch.

Edge is installed at `C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe` (Chrome is not, though
it is looked for first); `--use-angle=swiftshader` is load-bearing, since without the software GL a headless build has no WebGL and a blank canvas would say
nothing. **Read pixels inside a `requestAnimationFrame`**: a WebGL buffer is cleared on present, so a zero read
from outside a frame is a statement about the probe, not the renderer. **And count colours, not lit pixels** -
an opaque clear makes every pixel non-zero-alpha, so an alpha count reported the same `21112/21112` for the
wireframe, the flat figure and the lit composer, which is a probe that cannot tell two states apart.

What they prove is narrow and worth saying: pixels on the canvas means the renderer ran - never that
it drew a person, or that the person looks right. A screenshot lands in `Temp/browse/`, which is
where it belongs: the code is tracked, the machine-local output is not. `.claude/rules/core.md` has the two faults
that were hiding behind these (a `frameloop="demand"` nothing invalidated, and an `EffectComposer`
that cleared its own frame), and both were found only because a headless Chrome could be driven.

check-tokens.cjs
----------------
    npm run tokens                      the theming guard (also inside npm run verify)
    npm run tokens -- --write           rewrite the colour block in app/theme/tokens.css from themes.ts

Fails when a raw look value turns up outside the three token files (app/theme/tokens.css,
app/theme/fonts.ts, app/lib/ui/themes.ts): a colour value, Tailwind's own palette, a bracketed size or
spacing on a look utility, a numbered line width, a named face, or a literal size/colour in a style object
or a stylesheet. It reads string literals through the TypeScript parser, so comments may name values
freely. Known exceptions and their reasons are the EXCEPTIONS list at its top. docs/theming.md is the guide.

style-snapshot.cjs
------------------
    npm run styles -- --out Temp/styles/before             15 pages, desktop + phone, both themes
    npm run styles -- --out Temp/styles/before --signin    the same, signed in as kept test account A
    npm run styles -- --compare Temp/styles/before Temp/styles/after

Records what every element (and every drawn ::before/::after) *computes to* - colours, sizes, spacing,
lines, faces, layers - against a local `next start` on :3210 (`--base` for another), with motion frozen.
The proof for a change that is meant to move nothing: a screenshot cannot prove that (clocks tick, a crawl
scrolls), and a source diff cannot either. Widths and positions are counted separately from the look,
because a relative time changing its words moves a box without anything having been restyled.
measure-beatbox-feel.cjs  How quick the beat box feels: press to change on screen, on this machine and four times slower. Run by hand before and after.

drive-see.cjs
-------------
    node scripts/dev-mock-live.cjs 3341
    node scripts/drive-see.cjs --base http://localhost:3341 [--only shell|frame|themes]

BROWSER (SPEC-seeing-machine.md) in a real browser on a local mock dev server: the shell, the sandboxed frame with a page that tries to
get out of it, and READER on every theme. The pure parts are Temp/check-seeing.cjs.

see-table.cjs, see-attack-live.cjs
----------------------------------
BROWSER again. see-table.cjs opens the spec's fixed list of real sites on a local server and says what came of each (docs/seeing-machine.md
holds the table). see-attack-live.cjs is the attack list once for real on SERVER: every service in the house asked for in every way, all
refused, every socket watched. Run it after any change to the guarded fetch.

see-extension-trial.cjs
-----------------------
BROWSER's extension trial (phase 2b): a throwaway extension on pretend sites (which way of showing a site keeps its cookies) and, with
--real, on the spec's list signed out. Signs in to nothing. Its result is the table in docs/seeing-machine.md.

drive-see-extension.cjs
-----------------------
BROWSER's extension (extension/) in a real browser with a throwaway profile, on pretend sites the script serves on port 80. Signs in to nothing.

drive-see-signin.cjs
--------------------
    node scripts/drive-see-signin.cjs [--mutant never|visible|unpartitioned]

BROWSER's SIGN-IN COPY (extension 0.9.2, SPEC decision 84) with real cookies on pretend https sites (port 443, its own certificate):
framed inside a pretend BROWSER page a shop is signed out; asked first, the extension copies its sign-in for that page alone and the frame
is signed in, the page told a count only; the same shop framed inside another site stays signed out and its own tab keeps one set; never a
never-list page's cookies (accounts.google.com) nor a site without leave; the copy follows a fresh sign-in; STOP COPYING takes every copy
away and leaves the originals. S7 records (not asserts) what a site renewing its pass from inside the frame does to its own tab. S8
(0.9.4): the shop's leave taken away on chrome://extensions (site access, as the browser's own setting does); its copies are remembered as
left over and go as soon as the leave is given back. S9 (0.9.4): a restart takes away copies the extension may no longer keep. Each
mutant must fail. S2b (0.9.4): a ten-day sign-in's copy ends a day after it was made, renewed when shown again. SKIP=S2b,S8 leaves
steps out, to watch a later one fail on an older extension.

drive-see-hear.cjs
------------------
    node scripts/drive-see-hear.cjs [--mutant nopress|sound]

HEAR through the extension (0.9.3, SPEC decision 85) in a real Edge with a pretend https debaser page playing a tone (port 443, its own
certificate): asked before any press of the toolbar key the page is told to press and nothing is captured; a press on another tab hears
nothing and opens the side panel; the press on the asking tab hears it, one tab captured; the levels that come are 128 numbers, loud
where the tone is and quiet far above it; after a reload nothing is heard until pressed again; STOP lets go. nopress (no press needed)
and sound (the waveform instead of the levels) must each fail. The browser's first-time permission box and the sound going on to the
speakers are not provable here (headless).

drive-see-real.cjs
------------------
    node scripts/drive-see-real.cjs [--mutant neverbar|anytab|words|lostsight]

BROWSER's REAL PAGE (extension 0.9.0) in a real browser with a throwaway profile: a pretend BROWSER page sends its tab to pretend https
sites (a shop with Strict, Lax and plain cookies, a page with a strict script rule, pages that listen for keys or have their own fixed
header, a pretend sign-in page) and checks the bar is on every page of that tab and on no other tab, never on a sign-in page, that its
keys work, and that the trip handed back holds addresses, titles and times only. Each mutant must fail. Signs in to nothing.

build-firefox-extension.cjs
---------------------------
    node scripts/build-firefox-extension.cjs [--out <folder>]

The Firefox copy of BROWSER's extension (0.9.1, SPEC-seeing-machine decision 82): extension/'s files with a manifest written for Firefox
(the bridge on debaser.site, a sidebar, background scripts, the Firefox id, the data declaration), into a folder OUTSIDE the repository
(default <temp>/debaser-firefox) and zipped there with manifest.json at the top, as addons.mozilla.org takes it.

drive-see-firefox.cjs
---------------------
    node scripts/drive-see-firefox.cjs --exe <firefox.exe> [--mutant bridge|everysite] [--keep]

The Firefox copy in a real Firefox (Marionette, a throwaway profile, the copy put in as a temporary add-on), on pretend https pages the
script serves as debaser.site and www.fixturesite.test (the names pointed at this computer inside that Firefox only): put in with debaser.site
alone, OWN WEB's two presses, the machine's frame, the site finding it over the bridge, has, hold, words without any box, a frame on the page
that can't speak through the bridge, REAL PAGE's bar and trip, no bar in another tab, and with EVERY SITE allowed no frame rule without a site
named. The real own-eye.ts runs on the pretend page. The mutants (bridge: the bridge passing on what any frame posts; everysite: the rule
for every site with no site named, which broke a shown page's embeds) must each fail. Signs in to nothing.

sign-firefox.cjs
----------------
    node scripts/sign-firefox.cjs [--submit]

Sends the Firefox copy to addons.mozilla.org, LISTED. Luke's own key, read from .env.local only (AMO_JWT_ISSUER, AMO_JWT_SECRET; his steps
in docs/extension-store/firefox.md); without it, it refuses before anything is built. Without --submit it builds and checks, and sends
nothing. --submit only when the coordinator has relayed that the key is in place. Never prints the key.

drive-bookmark-key.cjs
----------------------
BROWSER's bookmarks-bar key (the lenses as a bookmark, no install) pressed in a real browser on pretend pages the script serves, each with a
stricter rule about scripts and styles than the last; --real adds a few real kinds of page, read once each, signed in to nothing. It says
what worked where (the line in the EXTENSION window about where the key won't work comes from its table) and fails only where a page with
no rule, or a loose one, didn't work. --browser edge | chrome | firefox, --exe <path> for a browser that isn't the one found.

trial-own-eye-cookies.cjs, marionette.cjs
-----------------------------------------
The Firefox question (2026-11-27): does a site framed in an extension's own page get its cookies (no SameSite, Lax, None, Strict), and is
the no-framing header lifted, the same in Firefox as in Chrome and Edge? A throwaway extension and a pretend https shop that writes down
which cookies each request brought; the table is the answer. --browser edge | chrome | firefox, --exe <path>. marionette.cjs is the small
client that drives a real Firefox over its own remote protocol (playwright-core only drives a Firefox of its own). Neither fetches a
browser, and neither changes a cookie setting: the browser is as it ships.

trial-real-site.cjs
-------------------
How one REAL site fares inside BROWSER's OWN EYE frame (Luke, 2026-11-28: "make sure as many websites as possible are working such as
openfront.io"). The extension as it is, in a test Edge with a throwaway profile, signed in to nothing; the site is opened in an ordinary
tab (the baseline) and then in the frame BROWSER makes (the same sandbox and `allow` line as SeeingOwnFrame.tsx), and it prints what came
back and what the page could do: headers, sockets, canvases, WebGL, sound, fullscreen, the keys drawn, errors. `--press "words"` presses
those words in the frame; `--sandbox "+allow-modals"` and `--allow "fullscreen; autoplay"` try a looser frame; `--shots <folder>` keeps
pictures. It types nothing, downloads nothing and NEVER answers an are-you-a-person check: where a site puts one in front of the test
browser (openfront.io does, in an ordinary tab too), the report says so and stops there, and only a look in a real browser can say more.
A trial, not a check: read the report, not the exit code. Through heavy-step, one site at a time, briefly.

see-own-web-live.cjs
--------------------
OWN WEB keeping a page OWN EYE showed (extension 0.8.2), on the LIVE database with TEST ACCOUNT A and B: A keeps one private page through
the site's own `keepFromOwnEye`; B and a signed-out visitor are refused its card, its words, its file and a search for its words, and B
can't delete it; A removes it. It makes one card and one file and removes them; no SQL. Short, one session at a time, only when the
keeping code or those tables' rules change (run once, 2026-11-28: 11 passed).

life-year.cjs
  One seeded village's year in words, from the minds in app/lib/life (LIFE-LAYER.md card 5): who lived there and why they
  did what they did. `node scripts/life-year.cjs 88` prints village 88's year; `--out file.md` writes it, `--days 30` is
  only its first 30 days. The same number is the same year. Two to four minutes. On no page of the site.
  `scripts/life-checks/` holds nine of the paused game's own checks; Temp/check-life-core.cjs runs them.

cardbot-counts.mjs
------------------
    node --no-warnings scripts/cardbot-counts.mjs            the counted games CARDBOT shows, one file a format, from what was gathered that morning
    node --no-warnings scripts/cardbot-counts.mjs --prove    writes nothing: how often its advice and guesses hold on players left out (about 40 s)
