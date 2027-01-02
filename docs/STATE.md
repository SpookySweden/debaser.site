# State of the site (the one current picture)

Always true, under a page. Whoever changes a line of it changes it in the same commit (core.md, the house loop). History
goes to `docs/handoff-archive.md`, decisions to `docs/decisions.md`, a session's own progress to its hand-over note
(`docs/sessions.md`). Last full rewrite: 2026-11-27, from HANDOFF.md (2026-11-22), the coordinator's notes and the
working sessions' status notes.

## Where things run
- **Room on C:** (2026-12-25): the finished films of lanes left `main` (71; they are in the archive on `I:` and in git's history), old conversations are moved to `I:` by the disk keeper with a link left in their place, and git's two indexes are made anew on each of its rounds.
- **An update** takes 6 to 30 minutes by how busy SERVER is, and the site is away for under a minute at the switch (2026-12-25). A plan against that is with the second account.
- **SERVER** (HP ProDesk 600 G4, Win 11 Pro, i5-8500 with 6 threads, 32 GB since 2026-12-04 (16 GB before), 192.168.0.154) hosts debaser.site since 2026-11-22 and runs every
  Claude session: repo `G:\debaser.site` (G: = `C:\DRIVES\G`), host `G:\DEBASER-HOST`, external drive `I:` (backups
  `I:\DEBASER\backups`, 04:00, 30 kept). Rebuilds from `main` every 5 hours and at once after `npm run deploy-status`
  (2026-11-27), but switches at most every 30 minutes (updates in bundles, 2027-01-02). Whole setup and its traps: `SPEC-self-hosting.md`. Rebuilds run at above normal priority (Luke,
  2026-12-06, in the box: site rebuild priority "Above normal"): the updater raises itself to above normal (su1,
  self-update 0362343d, 19:28:18Z), and a site build's tree goes above normal through heavy-step hs20 (55b7c7be,
  19:26:42Z; `site-build-priority.off` beside heavy-step turns that off), which also holds new lane steps off while it
  runs. The update.lock is stale only when its run has ended. About 2 min a build since (it was 11+ min starved at below
  normal, and once a second run reset a live build's folder). **Since 2027-01-01 the site is built on the gaming PC**
  (`pc-build.cjs` beside `self-update.cjs`; SERVER builds when the PC is off, busy, gaming or anything is not whole; way
  back `build-on-server.on`; `docs/sessions.md`).
- Since 2026-12-06 20:41Z the task `DebaserAnimateDisk` (Luke, 2026-12-06: "A: OK all of it", PIXEL push 5) writes I:'s
  free space into `public.animate_disk` every 5 minutes (`G:\DEBASER-HOST\animate-disk.cjs`, no window, priority 7, log
  `G:\DEBASER-HOST\logs\animate-disk.log`); ANIMATE's uploads need 50 GB free by a reading under 30 minutes old. I:
  missing means nothing is written. Gap, failing safe: the task runs only while Luke is signed in to SERVER, so signed
  out the reading goes stale and ANIMATE uploads turn off after 30 minutes.
- Since 2026-12-04 the CPU, not the memory, is SERVER's limit (Luke: "the server now has doubled ram, use most cpu heavy
  tasks on the home pc as the servers cpu is lackluster. also use the pcs ram and gpu"): CPU-heavy steps go to the gaming
  PC first (`docs/sessions.md`). Still as on 16 GB: WSL capped at 6 GB, Supabase Studio off
  (`C:\DEBASER-SETUP\dashboard-on.cmd` / `-off.cmd`), heavy steps two at a time on SERVER while 6 GB is free, else one (2026-12-04, Luke: "we can significantly ramp up usage now on the pc and server"). Gotcha: force-closing
  Docker Desktop leaves `%LOCALAPPDATA%\docker-secrets-engine\engine.sock` stale; delete it and start Docker again.
  2026-11-29 09:18-09:31Z the database was down: Docker Desktop "unable to start" after the watch's own restart, and the
  watch took that error for a working engine. Fixed (05abacc5, installed, keep-running restarted 09:38Z): only a version
  number counts as "up"; the restart waits 40 s after `wsl --shutdown`. A game on SERVER (Hearthstone, 2026-11-29) pins
  all 6 cores: REMOTE's engines then missed the 2 s availability ask and vanished from the list. Fixed (59dadbbe, live
  2026-11-29): the ask waits 5 s, opening REMOTE's list asks again, and the owner sees THE PC's NOT ANSWERING line.
  2026-12-05 ~20:09Z to 2026-12-06 ~13:15Z the file store (avatars, uploads, the pool) answered every read and write
  with 500 EINVAL while Docker called it healthy: Docker Desktop's link to `I:` (the 9p mount of `/mnt/host/i` inside
  docker-desktop) had gone stale. `docker restart supabase-storage` FAILS in that state ("mkdir
  /run/desktop/mnt/host/i: file exists"). Fix: `I:\DEBASER\sessions\tools\remount-i.sh`, run with
  `wsl -d docker-desktop -u root --exec sh /mnt/host/c/...` (re-attaches `I:`), list the buckets through it, then
  `docker start supabase-storage`. A storage probe in keep-running's watch is being built (TOOLING).
- **Minecraft server on SERVER (Bedrock Horizons, testing; since 2026-12-05; `SPEC-bedrock-horizons.md`, step B as
  built):**
  - What runs: Paper 26.3, Geyser + Floodgate (Bedrock joins too), GriefPrevention, and CoreProtect built from source.
  - Where: `I:\DEBASER\minecraft`, on a portable Java 25 runtime.
  - Limits: memory capped at 6 GB, below-normal processor priority, pauses 60 s after the last player leaves. The
    task runs at priority 5 (memory priority 4, the site's is 5): at 7 Windows paged the world out and the server froze
    during a far-terrain rebuild (2026-12-06).
  - Tasks: `DebaserMinecraft` starts it at sign-in; `DebaserMinecraftBackup` runs at 04:30 into
    `I:\DEBASER\backups\minecraft`, 30 kept. Sessions start it only with `Start-ScheduledTask DebaserMinecraft`, never
    `start-hidden.vbs` directly: started from a session, the server and playit died with the Claude app (2026-12-06).
  - Access: open to everyone, no whitelist (Luke, 2026-12-05). Public addresses through playit.gg (no install; its
    runner starts with the server): Java `dismissed-bam.tun.ply.gg`, Bedrock `dismissed-reimburse.tun.ply.gg` port
    19132. Bedrock works once Luke's token step is done (Waiting on Luke).
  - On the site: PROJECTS, BEDROCK HORIZONS (`/projects/bedrock-horizons`, 2 January 2027): both addresses, how to join, whether it answers now.
  - Luke's double-clicks: `C:\DEBASER-SETUP\MC-*.cmd`, explained in `MC-README.txt`.
  - The mod (steps C and D, 2026-12-05; mod repo `master` at `0b0b0d1`): the BedrockHorizons plugin and its Geyser
    extension are installed. The four regions around spawn (8 by 8 km in all) are baked into far-terrain packs. Bedrock players get their own far view
    past render distance, and block changes show in it a minute after they stop (raised land only; lowered land at the
    next login). Changed regions are baked again while nobody is on. Admin commands: `/bh status | bake | changed |
    view | rebake`. Proven with scripted Bedrock clients on a private test copy.
  - First real Bedrock join (Luke, 2026-12-06) showed a black surface over the near ground. Fixed in mod `master`
    `6d88276`: the far land is lit, nothing covers the near ground, and packs carry no normal maps (Luke: "Drop it").
    Installed live and re-baked at 14:01. A Bedrock player downloads the four packs again once, 70 MB in all (was
    about 135). Not yet seen in game after the fix (Waiting on Luke).
  - Known issue: re-bakes on an empty server have twice frozen the Java process for a few seconds, and CoreProtect
    then stopped logging until a restart (2026-12-05 and 2026-12-06; restarted both times). Likely cause: the
    scheduled task's low memory priority pages the server out. The fix is in the runner, not the mod; it waits on the
    coordinator.
- Also on SERVER: SSH (key only), Tailscale (`debaser-server`, nothing public), LibGen through a Proton WireGuard split
  tunnel plus the shadow proxy behind `/shadow`, SUNSHINE's screen engine (`G:\DEBASER-HOST\engine`).
- The gaming PC (192.168.0.30, SSH alias `gaming-pc` from SERVER) is a SCREENS device and, since 2026-11-27, the heavy
  lane: `verify:clean` (about 70 s there) and the full checks (about 18 min; the same results as on SERVER, proved
  2026-11-27) run there through heavy-step first, since 2026-11-28 (Luke: "PC first (Recommended)"; until then they took
  turns with SERVER); off, asleep, busy or in a League match, they stay on SERVER. Off switch
  `remote-lane.off` beside heavy-step.cjs (`docs/sessions.md`). No sessions run there. Old session notes from it:
  `I:\work-data\claude-notes\` (history only).
- Lane files live today (2026-12-19; sums so you can tell a changed file; each has a .before-tooling1218[-n] copy beside it): SERVER's heavy-step.cjs sha1 d78de71b (a League match and Crimson Desert are the only games that hold SERVER; --force-server ignored while the PC is on, except for verify:clean and a speed step; a waiting speed step holds the second lane at most 10 min; a PC run counts as measured), remote-lane.cjs sha1 e1423832 (node scripts/run-checks.cjs --only/--names is judged as npm run checks), the PC's G:\debaser-worker\worker-slots.cjs md5 60e98560 (the same two games only; the alone-mark holds the PC at most 10 min, one mark at a time) and free-models\guard-service.cjs md5 3cc70a51 (the same two games only). The rule is Luke's (12-18, D20 12-19): only a League match, not the client, and Crimson Desert, whatever launcher; any other Steam game does not pause anything. Checks that time themselves run alone at the end of a run (scripts/run-checks.cjs TIMING).
- HOW FAST OMEGA MUST BE (the coordinator, 2026-12-23): Luke's laptop decides, at 384x216 (DOT 5), and the middle picture and the slowest one in twenty both count: where `main` is over 16.7 ms already, at most 5% slower; where it is under, under 14 in the middle and about 18 for one in twenty (the coordinator, 2026-12-24; "at most 2 ms over `main`" is dropped); 480x270 (DOT 4) is reported beside it; 600x323 is his desktop's picture, written down, nothing judged by it alone. Never timed on SERVER. THE LAPTOP IS OUT OF USE since 2026-12-24, 06:27Z (Luke: "the laptop is out of use for now, league is off on both machines so"): till it is back the gaming PC times old against new, scaled by what the laptop measured on the same views, with room to spare.
- `better-sqlite3` IS OPTIONAL (2026-12-23, 2db15d6b): SERVER can't build it, and as a must it stopped every site update at `npm ci`. Where it is missing the site installs and runs without it.
- A PIECE THAT LANDS SWITCHED OFF is built and started once with its switch ON before anyone calls it ready (the packer throws switched-off code away, so a green build says nothing
  of it): on GitHub, `node Temp/switch-on.cjs <SWITCH> <file under app/lib/backdrops> [share of a cycle] [pictures]`, and look at its picture; the built picture beside the dev
  server's, dot by dot: `node Temp/built-beside-dev.cjs <SWITCH> <file> <share>,<share>`. What is new under Temp/ needs `git add -f`.
- LEAGUE HOLD (2026-12-23; NOT ON: lifted 2026-12-24 on his word): a file `server-game-hold.on` beside heavy-step.cjs keeps every heavy step off SERVER between matches too, `gaming-pc.off` the
  same for the PC: only on Luke's word, lifted on his word (the site's own build is not held, but never starts in a match). A watchman raises `MATCH-ON`
  in the sessions folder while a match runs on SERVER: every session ends its turn then. heavy-step.cjs changed for it that day (copy:
  heavy-step.before-hold.cjs), so the sum above is the older one.
- **No speed test runs on SERVER (2026-12-22, Luke: "we should keep them off the server entirely").** Old against new goes
  to the rented Google computer first (`heavy-step <GROUP> --old-new`), then the PC, then the laptop; "is it fast enough"
  goes to the laptop, then the PC. The Google computer is paid by his free trial (£229, ends 2027-03-23), wakes when
  wanted and switches itself off; off switch `google.off` beside heavy-step.cjs (`docs/sessions.md`, "Speed tests").
- Idle processors (2026-11-30, R1130-36; Luke: "cpu utilization is low, look into a way to fix this and implement it on
  every device"): the PC takes up to 3 jobs at once (memory permitting, never in a League match), every movable step
  asks again until a worker can take it, speed-measuring steps get it alone, and when only memory stops a waiting job the
  local model unloads to make room (off switch `model-gives-way.off`). SERVER runs light steps beside its one heavy turn.
  `npm run checks -- --jobs N` runs checks side by side. Workers in order: the gaming PC, the phone (Termux, R1130-70:
  verify's parts only, up to 3 at once, 15% battery, refuses at 48 °C, stops at 50 °C), the laptop (since 21:00Z, plugged
  in only). Since 2026-12-01 00:33Z a plain `checks:changed` is split between SERVER and a worker, and heavy-step looks
  inside `bash -c`/`.sh` wrappers (`--server` to keep one on SERVER). Since 16:50Z (P1) a wrapper or claim holding
  verify, verify:clean, checks:changed, typecheck or a project-wide tsc is refused at once unless `--because "<reason>"`;
  ledger lines carry SERVER's free memory (`freeMB`). All in `docs/sessions.md`, "The heavy-step turn".
  Since 2026-12-01 03:00Z (R1201-01) a job holding SERVER's turn lends it to the queue while its speed step waits for a
  worker and takes it back first in line; the lane's tests: `I:\DEBASER\sessions\tools\lane-tests\`. The night shift's
  first real run (R1201-02, 2026-12-01 on the PC): 301 of 302, only the on-purpose red `check-hidden-accounts`.
  The filler (which runs the night shift) loads its code only when it starts (SERVER's sign-in), so the 12-02 and 12-03
  night stamps said commit "". Since 562315f3 (R1204-18), a stamp whose log names no commit takes the commit the night
  asked for; it takes effect at the filler's next start. The night shift runs only on the PC, never on SERVER: a hot card
  (over 80 °C; since 2026-12-11 (Luke: "we can now use the gpu up to 90c") every job starts at 89 °C or under whatever the fan reads, a reading of 90 °C holds card work (drives, shots, speed steps, the local model) until 74 °C or under, a running job ends at 92 °C, and the stopped-fan phone alert comes once per hot spell: at 85 °C, then not again until the card has read under 75 °C) means no run that night. 2026-12-04 17:27Z: a daytime full run of
  562315f3 passed 368/369 (only the known red). The day stamp was written by hand on the coordinator's word, because main
  moved mid-run. Since heavy-step d245f856 (R1204-20, 2026-12-04 18:3xZ) a whole run's day stamp names the commit it
  started on (origin/main's tip then) if HEAD is still that commit with nothing uncommitted at its end, wherever main is
  by then; a run of an older commit finishing second never replaces a newer day stamp (`lane-tests\split\test-tip.cjs`).
  Since 2026-12-01 05:55Z (R1201-04) a plain `checks:changed` goes whole to the gaming PC when SERVER's queue is deep and
  nothing it picks needs SERVER itself; database checks there hold a lock that SERVER's checks give their turn back for.
  Since 10:16Z (bf41cd28) check-screens no longer keeps it on SERVER, and a worker's run gets SERVER's newest night stamp
  (no false FULL RUN DUE on the laptop); the first whole run went at 12:14Z (QUICK, 22 s on the PC).
  Since 14:12Z (63f0c2ab, R1201-08) a stale or missing build makes `check-build-trace` "not judged" (named on the last
  line, never passed) instead of red, and verify:clean judges the build it just made (a fault there fails it). Until the
  workers' runner is swapped, a verify:clean the lane sends to a worker still skips that step.
  Since 2026-12-04 14:4xZ (R1204-16, lane heavy-step 9ae637a5, remote-lane e7d8133c): a speed-measuring step that waits
  for SERVER's second lane keeps its place without holding the turn, and the steps behind it go first; a waiting step or
  claim ends when the command that asked for it is stopped (ledger machine "gone"; with Git Bash it watches the shell above
  bash's own helper); `npm run -s checks` splits like `npm run checks`. Tests: `I:\DEBASER\sessions\handovers\tooling-1204-files\`.
- The PC also runs a free local model (Ollama, gemma4:12b). `npm run local-tagging` words the old untagged search results
  and saved items with it (Luke, 2026-11-30: "Local model tags the old backlog"), run by the free models' idle filler
  (below), which lends it the card; it always stops Ollama after. Until 2026-12-01 every filler round failed ("SyntaxError
  while reading the settings and the lock": the database tool answers in another shape outside a Claude session; fixed, not
  yet seen to save an item). Free-model reads that may leave the house ask Gemini first since 2026-12-01 (SPEC-free-models.md).
  Its ids: `I:\DEBASER\local-tagging\log.jsonl`. Haiku
  keeps tagging new items. Why gemma4 (2026-11-30): 19 of 20 code questions right against qwen2.5-coder's 18 and
  2.5 times faster; on the same 20 untagged items it worded 16, qwen2.5-coder 1 (qwen mostly repeated the title, so the
  first 2,000 items tagged that day by qwen were the ones that passed its rules). qwen2.5-coder was removed from the PC
  the same day.
- NIGHT SHIFT (2026-11-30; Luke: "Yes, nightly when due (Recommended)"): between 01:00 and 06:00, when the whole check
  suite is due and the gaming PC is on with no game, the filler runs it there and leaves the result in
  `I:\DEBASER\sessions\night` and on `/admin/ops` (NIGHT CHECKS), each failure explained by the local model. Built and
  its first real night had not happened when this was written. A game started in the middle of a night run stops it
  within seconds (proven on the PC 2026-11-30 with a pretend Steam game: 2.8 s); that night reads as stopped, not red,
  and stays due.
- FREE MODELS (`SPEC-free-models.md`, 2026-11-30), steps 1-8: `npm run ask`, `npm run fm:drafts` (routine drafts
  queued for a free model, back as a patch a session reviews; failed logs explained) and the `free-models` tools
  (`.mcp.json`) put questions and repo files to the gaming PC's model, then to Groq, Gemini and OpenRouter's free tiers
  (keys in `.env.local`, 2026-11-30); sessions plan to use them (core.md "Use everything"). Keys and `.env*` are
  refused; database things never leave the house; drafts only. `npm run ask -- review` (R1201-17, 2026-12-01) asks Gemini
  for an optional second opinion on program code or a plan, and `npm run ask -- gemini` (R1201-16 part A) on a written
  question, the answer kept in `I:\DEBASER\sessions\gemini`; Google's own tool on Luke's AI Pro plan is installed on
  SERVER for it and asked first (switched on once a leak test held, 2026-12-01). Since R1204-09 (live 501f3027,
  2026-12-04) the review judges a drive or check script by its code: an account or sign-in named only in a comment no
  longer keeps the file home, and "password" anywhere still does. Known limits, left on coordinator-1204's word: a made-up
  secret without the word "password" in a comment is sent (real secrets live only in `.env.local`), and in JSX two
  apostrophes on one line can hide a sign-in call behind a fake `//` (a pairing across a newline falls back to the whole
  text). Since R1204-27 (2026-12-04) `ask -- gpt` and `ask -- deepseek` put a second opinion to OpenAI's gpt-oss-120b or a DeepSeek-R1 distill
  on Cloudflare Workers AI's free plan (not ChatGPT, not DeepSeek V4: GitHub Models is retired, DeepSeek's own API and V4 are paid;
  absent until Luke pastes `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_AI_TOKEN`). Gemini: billing stays off (his choice 2026-11-30, "Keep
  billing off"); not visible from code, so its plan shown beside the key in AI Studio is the proof. The PC task "DEBASER
  free models guard" takes the model off the graphics card while a Steam or League game runs (proved 2026-11-30 with
  stand-ins, under 3 s). Since 2026-12-04 (the PC hung with the card at 94 °C and its fan at 0%) it also stops for heat:
  over 80 °C, or over 60 °C with the fan at 0% (every Ollama at 88 °C), serving again only at 70 °C after 2 minutes
  paused. The card's fan is fixed at 60% in MSI Afterburner 4.6.6 (Luke: "60%"; the auto curve could drop to 0%; way
  back: the two files in `G:\debaser-worker\backups\afterburner-2026-12-04-before-fixed60`). The cooler is weak (idles
  60-70 °C, 81 °C within a minute of load): it needs a physical clean before the card can serve long answers. While it runs, `local-tagging` by hand refuses ("already running"): the filler lends it the
  card instead. Ollama's hosted models: his account has no free allowance (every one answered "add usage credits",
  2026-11-30; paid credit is never spent; looked at again daily, his choice "Leave it"). SERVER's sign-in task
  "DebaserFreeModels" (installed 2026-11-30, `G:\DEBASER-HOST\free-models`) keeps the card busy: first the code map
  (about 1,700 files, some hours; then new and changed ones), then old tagging. While a game has the card its log says so.
  Since R1130-75 (2026-12-01) the map also goes through the free hosted models at all hours, one file a minute, up to half
  their free day; OpenRouter has 1,000 free requests a day (counted), is second for reading jobs, and `fm_explain` races
  two models (`docs/sessions.md`, "The free models"). The 236 items that had only three words
  were worded again on 2026-11-30 (his choice "Redo weak ones too": 190 changed, 46 kept; old words in
  `I:\DEBASER\free-models\redo-words`).
- REUSE FIRST (2026-11-30): the `reuse-first` skill (core.md "Use everything") and its REUSE CARD start every M/L feature;
  `npm run catalogue` (`docs/catalogue/`) searches what DEBASER has (16 shared groups, which fill by
  themselves from the code map as it is read) and outside finds, and searches npm, GitHub, grep.app and Context7 with no sign-in. Context7
  and grep.app are also MCP tools in `.mcp.json` (Luke: "Add it"; the app asks him once to allow each). `gh` installed
  on SERVER and signed in (Luke's standard sign-in, 2026-11-30; read-only use only): `look code` uses GitHub's code
  search, grep.app when gh isn't signed in. First card: R1130-01.
- OPS, `https://debaser.site/admin/ops` (Luke's account only: the one in SCREENS_OWNER_ID; Luke, 2026-11-30: "Admin page on
  the site (Recommended)"). Its way in is the OPS key at the end of the top bar, which only the owner sees (`SiteNav.tsx`, 1 January). It opens with LIVE (1 January): one line of verdict, what waits on him, the pieces being built
  and the shares of Claude, from `I:\DEBASER\sessions\live\now.json` (the coordinator writes it) and the token counts in the
  saved chats; then DONE, MACHINES (the heavy-step tool's files, the card's record, GitHub's public run list), HELD UP BY and
  the list of wishes (`sessions\live\wishes.json`). The rest is folded below it: THE BOARD of requests (the cards `npm run
  board` writes), what the free models did by day, the
  graphics card's working / free / gaming hours, and three lists the filler writes: CHANGELOG (after each deploy), BUG
  HUNT (nightly; the last day's changed code, a few files at a time; the local model takes a second look at each claim and
  most are still only suspicions) and LORE (nightly when it changed; contradictions only,
  never an edit; the LORE folder held no documents on 2026-11-30, so it reads NOTHING YET). No database table: it reads
  `I:\DEBASER\free-models` and `I:\DEBASER\sessions` and asks again every 30 seconds while open. Not in any menu.
- FOR YOU for an account with nothing to go on yet (R1130-58, VISITOR 26; live 2026-12-01, the short line from the follow-up
  commit): once the history, browser taste and lessons have ALL answered and hold nothing, DISCOVER says "NOTHING TO GO ON YET.
  OPEN, PLAY OR READ A FEW THINGS AND THESE PICKS LEARN FROM THEM." and, when a song somebody has played or an open room with
  something on leads, adds "FIRST, WHAT PEOPLE HERE ARE PLAYING." SONGS (played ones, most played first) and OPEN ROOMS (rooms with
  something on first) then go first: an order, never a number, nothing new read (`music_play_counts`, live rooms). A read that
  failed is never taken for "nothing". MEDIA and BOOKS stay the daily sampler. Rule: `app/lib/recommender/cold-start.ts`;
  `Temp/check-for-you-cold.cjs` (red first); drive `scripts/drive-for-you-cold.cjs` (mock). Not proved: the SONGS order (the mock has
  no songs), the failure wiring (the mock cannot make a read fail), a signed-in look on the live site.

## Sessions now
Since 2026-11-30 the board is the current picture, not this paragraph: `npm run board` (one card per request of
Luke's, in `I:\DEBASER\sessions\board`; `npm run board -- lanes` says who is working where). How it runs:
`docs/sessions.md`, "Batches" (board, lanes, scouts, question rounds, the night shift), the `batch` skill. One
coordinator, pinned, on Opus 5.5 (Fable 5.2 only for design sessions, Luke, 2026-12-10); its notes:
`I:\DEBASER\sessions\coordinator-notes.md`. Builders work in lanes (`frontend`, `backend`, `media`, `browser`,
`tooling`, `quick`), each in its own worktree. Kept idle on purpose, never archived: BROWSER-FIREFOX (waits for the
Mozilla key) and REMOTE-ANYWHERE (waits for Luke's phone-hotspot try). What sessions did before 2026-11-30: git log and
the old notes folders (`docs/sessions.md`, "Notes").
Since the reset of 2026-12-11: speed first (Luke, decisions.md). Working: CYCLICAL, STARFIELD, TERRAIN (OMEGA, own push
words, first on the machines: `first-groups.json`), DOWNLOADS, CARDBOT, PIXEL, TOOLING, and the
coordinator's own helpers OMEGA ISLANDS, OMEGA PLACES and CROWD ONE and TWO (design: `I:\DEBASER\sessions\thinkers\OMEGA-STRUCTURE`, DESIGN.md and CROWD.md; the design session THINK OMEGA-STRUCTURE is idle, to be recalled). Paused: ANDROID, ANDROID APP, LEAGUEBOT, Bedrock.
STARFIELDPLUS is frozen at tag `starfieldplus-1`; STARFIELDPLUS-2 is CYCLICAL OMEGA (b875ec29).

## Half-done
- **ROUNDS** (2027-01-02; `rounds/README.md`): `/arcade/rounds`, linked from nowhere. One player, or two on one computer (the second on a gamepad): moving, gun, block, points and rounds, all 67 of the game's cards, in the game's own look (`public/rounds/look.js`, WebGL 2; `?plain` for plain shapes, which also come when a browser can't do it), on all 70 of its maps with what moves there (boxes, balls, saws, ropes, platforms, smashers; `rounds-core/src/solid.rs` is the solver of Box2D, which is inside Unity). The score is the game's dots, the cards its letters at the edge, and its own sounds are heard (`sound.js`, `sounds.ogg`; M turns them off). FULL GAME, ONLINE makes a link for one other person, who can also give a name: the first greeting goes over a random, unstored channel of the message service (`public/rounds/meet.js`), the game itself directly between the two browsers. The arcade does not open it yet. With `?frame=1` it runs as the background of the site (`public/rounds/host.js`). Blasts, layers and jolts are held against recordings of the real game; the moving is not yet. Waits on the answer to "Does it move like ROUNDS?". Next: the arcade (its invitations need a change of the database). After a change in `rounds/`, `public/rounds/rounds.wasm` has to be built anew (top of `rounds/prove.mjs`); the site's build doesn't do it.
- THE WHOLE MAP AT REST (LIVE 2027-01-01, b79dedce): the web's threads are laid by a helper thread, not in the picture (`cyclical/threads-helper.ts`); where it can't start, the page lays them as before. Same cells.
  Since 2027-01-02 DETAIL AUTO on the map goes by beats missed (over a tenth through 15 seconds), not by 8 ms a picture: a computer that keeps up keeps every galaxy (7c742265). One that doesn't first gets dots one size larger, once, with every
  galaxy kept (f5dc5b26), and its browser remembers it for a week by the window's size (49e2c8b3); only what is late even so loses galaxies, and WHAT IS REAL says both. DETAIL HIGH is never touched. The galaxy under the mouse is found at once (a33e8b94).
  On the laptop (a real browser, 2400 x 1292, AUTO, at the sky's heavy minute) some 4 to 8 of 100 beats still show nothing new at rest, 13 to 20 turning; on HIGH more. Tried and not landed, for a real browser showed no gain: a finer warm-up, one
  picture in hand, who meets whom asked once, galaxies placed by turns. Open: the new black holes (`ONE_HOLE.on`, off; branch `claude/holes-on`). Rides: `Temp/map-at-rest/`; `scripts/drive-omega-dots-kept.cjs`.
- OMEGA, THE TRUE MAP (5902f2921, off): `?truemap=1` (or `=674`, `=678`, `=679`) opens one of three universes kept for looking, with galaxies, holes
  and threads where a table of gravity puts them (`public/truemap/`); without the address, today's map. `scripts/drive-omega-true-map.cjs`.
  THE SAME FOR EVERY UNIVERSE (off; `?truemap=now`, for everybody by `TRUE_FOR_ALL` in `cyclical/true-map.ts`): tables for a CYCLE of 10 or 60, made ahead with `scripts/omega-tables.cjs --fill` (gaming PC or GitHub, never SERVER), once a day
  by SERVER's task DebaserOmegaTables (`scripts/host/omega-tables-daily.cjs`; log `logs/omega-tables.log`; stop: `schtasks /change /tn DebaserOmegaTables /disable`), served by `/api/omega/table/`, kept one day back and two ahead. None there: today's map for that universe. SANDBOX gone to another universe asks for its table. New ripples need new tables: `Temp/check-omega-tables.cjs` says so. `scripts/drive-omega-true-now.cjs`.
- OMEGA, GALAXIES THAT LIVE (off; `?galaxies=1` turns it on for one tab): a spiral's shape by its life (`cyclical/form.ts`): small torn lumps while it is mostly gas, arms as its gas turns into suns, a plain amber disc when it is gone, rounder with every
  meeting; each lies its own way (`lie.ts`); its heart feeds, blazes and blows its middle clear (`heart-life.ts`). Seen whole its own young gas runs in the helper's thread, a small run first and a whole one on from it (`hearth-gas.ts` `youngSteps`), and its
  suns stand on it (`hearth-suns.ts`). `check-omega-galaxies-live`, `scripts/drive-omega-galaxies-live.cjs`, `Temp/galaxies-alive/`. KNOWN: the clouds one flies among and the suns one can visit keep the grown one's places.
- OMEGA, THE WHOLE (off for everybody; `?whole=1` for one tab, in the three universes kept for the true map): one roll out past the whole map goes on, out to the entire universe as a body one can turn; roll in, W or ESC is home.
  Made ahead by gravity (on SERVER in `I:\DEBASER\web-wholes\1`, some 5 MB a universe, through `/api/omega/whole`; maker `Temp/WHOLE-UNIVERSE/`). Check `check-omega-whole.cjs`, drive `scripts/drive-omega-whole.cjs`.
- OMEGA, THE CROSSING (off for everybody; `?through=1` or `?through=-1` for one tab, 2 January 2027): the tab begins in the black, where nothing has a size or an hour. Rolled out, one comes past a black ball with the
  opening's colours bent round it to the start of the universe there is now, in another LINE: the same web, every galaxy made from another number, so other suns and worlds, the same for everybody who goes there. Rolled back in, or by W,
  one is home. In the line below (`-1`) one rolls in, and there is no ball. Files: `cyclical/through*.ts`, `ball.ts`, `opening-inside.ts` `aimPast`, `through-here.ts`. Not with `?block=1`, `?truemap=1`, `?whole=1`, `?ending=1` (those win).
  Dear while rolling (22 to 31 ms a picture on GitHub's computer). Checks: `check-omega-crossing`, `check-omega-through`; `scripts/drive-omega-through-key.cjs`.
- OMEGA, THE NEW BLACK HOLES: on for everybody since 2 January 2027 (one law for all, a ring of what each eats, one pulse for all in which each dot climbs its own fire, its light going outward). `?holes=0` shows the old ones in one tab,
  until about 9 January 2027: then that address goes. Switch `cyclical/one-hole-switch.ts`; drive `scripts/drive-omega-holes-key.cjs`. HIGH, like AUTO, makes its dots one size larger once where a computer falls behind (`auto-near.ts` ON_HIGH), and never lets a galaxy go.
- OMEGA, EVERY SPECK A SUN: on for everybody since 2 January 2027: inside a spiral galaxy every point of light is a sun with a place and an address of its own (`cyclical/suns-by-address.ts`, drawn by a kernel made from `Temp/every-speck/crowd.c`), one flies past them, and a sun glares by its light as it is now. `?suns=0` shows the sky before them in one tab, for a week. On AUTO the dots grow one size before anything else goes. Law and its faults: `Temp/every-speck/check.cjs --plants`.
- OMEGA, ONE WEB FOR EVERYBODY: which speck of the web's threads is lit goes by the moment's spread, on a ladder of ten rungs (`darkmatter.ts` LADDER), no longer by when a page opened; two pages in one size of window light the same
  cells but for the next set each goes over to in its own time. `Temp/check-omega-one-grid.cjs`. What is held to older code is asked with LADDER off (`Temp/no-hitch/kit.cjs` gridOff).
- KINO SUBTITLES (LIVE 2027-01-01, b1b876a8; SPEC-language-picker.md "Built"): a SUBTITLES picker under WATCH, kept in
  the browser; VidSrc opens in that language (seen on the real service), VidLink is listed first when English is wanted,
  NontonGo takes none. Not tried: a room with two people. supabase/pending/language_prefs.sql is not run (owner's OK).
  Found, not mended, older than this work: the dock's MEDIA window on a screen under 640 wide has no scrollbar, so what
  is below its foot cannot be reached (`DockWindow.tsx`: a `max-h-full` box inside a parent with only a max height).
- SERIES PLAY ON (LIVE 2027-01-01, be9815e2; SPEC-stream-series.md "Built (2027-01-01)"): a KINO season or whole series
  queues as one folded block; VidLink moves on by itself (seen once on the live site, signed out), VidSrc too but each
  episode waits for a press on play, NontonGo says nothing (skip key; it never played in a trial); PLAY ON stops it; a
  media server's show offers ALL OF SEASON n. Not tried live: signed in, a second person in the room. Open, older than
  this: a signed-out visitor's blank room can show NO SUCH STREAM (a heartbeat writes before the room is saved).
- NEW PROJECTS (SPEC-new-projects.md; database change A, `20261224063129_member_projects`, pushed 2026-12-24 on Luke's OK; on since
  the switch in `.env.production`): a signed-in member makes a project (PRIVATE / MEMBERS / EVERYONE) with CONCEPTS, NOTES,
  LINKS, GALLERY, PEOPLE, BOARD (cards in TO DO / DOING / DONE, moved by drag or by each card's own keys) and TIMELINE
  (events on a real date or a time in your own words; real dates keep their order) and MUSIC (played by the music bar; a
  project's song stays out of every public queue, count, playlist and room). CHAT and LORE / DOCS are built and switched off
  (each waits for its database change; LORE / DOCS: `app/lib/docs/project-switch.ts`). Not built yet: ANIMATE. The live check with the test
  accounts is still to do. Change A's rules on a throwaway database: `Temp/db/project-rules.sh` (fleet only).
- BODY EDITOR B7 to B10 (LIVE 2027-01-02: 7dc3447c9, b89508669, 8d635fd8), SANDBOX's card: an edit frees only its own body, the others stay on their orbits (`keep-rails.ts`); UNDO, COPY, PASTE; the path ahead while a slider is held, a red X where it
  ends in a crash and red arrowheads at the edge when that is out of the picture or under the card (`edit-ahead.ts`); ROUND ORBIT, STOP, LET LOOSE, BLOW UP, REMOVE, GOES ROUND (a world round one at least twice as heavy); a saved scene keeps every edit on bodies still on
  their orbits, and what each card marks (`scene-live.ts`, `looksOut` in `edits.ts`). Check: `Temp/check-omega-editor.cjs`; rides: `scripts/drive-cyclical-edit.cjs --only undo|scenes|host`.
- BODY EDITOR B6 (LIVE 2026-12-22, 67042401): on the EDIT card one of MASS, SIZE and DENSITY is held and the other two move together, a sun's size and heat follow its mass, GRAVITY and ESCAPE show, a gas world lights at 0.08 suns, a star under it goes dark, anything at 1,000 G/CM3 is a black hole. An edited world keeps its ground, air, moons it can hold and visit even off its rails, and swells where it stands; an edited sun stays in the middle; AS MADE works from any order of steps; the card names a world's ground (OCEAN WORLD, ICE WORLD...) and counts the moons the label counts. `docs/lanes/body-editor-b6/NOTES.md`.
- VISITOR / OPERATOR (SPEC-visitor-operator.md; live 2026-12-22): a newcomer (a browser holding nothing, signed out; an account made
  from 12:00Z that day) gets COMIC, BOARD, ROOMS, YOU and FULL DESKTOP, then a one-time offer; everyone else is unchanged
  (`app/lib/ui/visitor-mode.ts`, `visitor-mode-store.ts`; `scripts/drive-visitor-mode.cjs`). Signed out, a browser that
  came as a newcomer has [ SIMPLE DESKTOP ] on the full dock as the way back (PREFERENCES needs an account).
- SCALE STRETCH (STARFIELD, G0 live 0aa39f04, 2026-12-18): every planet and moon centre drawn, followed or clicked goes through
  `starfieldplus/stretch.ts` seen, with the three rulers at 1, so nothing on screen changed (proof: `Temp/check-omega-stretch-seam.cjs` + its
  plants, the pinned STARFIELDPLUS pictures). G1 THE STAR GULF step 1 (live 0fac515a, 2026-12-18): STARS 211 in code behind its OFF
  switch (`stretch.ts` gearStars; sim.ts state.ruler, syncRuler, galaxyCameraOf/setGalaxyCamera, StarDots.system), nothing on screen
  changed (8 pictures cell for cell; `Temp/check-omega-stretch.cjs` 10 claims with the gear on, 9 plants). Step 2a-2c (live
  0a9287b9, still OFF): POWERS' added bodies in the frame; `attendTo` (the ruler follows what the camera attends to: edit-live's
  held system, fated's comet follow; the visit wins); `outOf` (R12's roll by the galaxy distance, found by the glow still pair);
  check-omega-stretch 16 claims; the seam check restated to the frame design. Gear-off cost on the dive's pull-back ~0.04 ms a
  frame. Step 3 (live ca918f99, still OFF): `inFrameOf`, the one shared projection helper (FATED's rail through it; its press,
  seen and hold are CYCLICAL's to wire); RUSH flies in the galaxy's ruler while attended; a loose body eases from its system into
  the gulf over 1.5-2 reaches by any sun, shared where neighbours' edges meet (OMEGA's suns are ~2.6 reaches apart in galaxy
  numbers); 19 claims. The frame's spread is STARS x SUN (`starsOf`, SUN TRUE BODIES' own switch, 1). Turn-on cost (SERVER,
  --alone): gear on is cheaper, map 11.9 -> 6.2 ms, region 7.7 -> 3.5, visit 7.4 -> 4.7. CYCLICAL's road.ts/dive.ts/fated-live wiring is
  built (2026-12-18, gear off unchanged: `Temp/check-cyclical-g1-hooks.cjs` 36 claims, 22 plants; `Temp/check-cyclical-g1-fated.cjs`
  15 claims, 9 plants). On since 2026-12-18.
  TRUE BODIES (on, 2026-12-22; SCALE-STRETCH 17 and 24): OMEGA's worlds stand at their true distances from their sun (orbits x52 against the bodies, moons x18, a
  giant's x6) and every body is drawn at its true size; Luke: "it scales to true distance", "no it grows as you zoom", "Over 18 notches". `stretch.ts`: `RATIOS.SUN` and
  `MOONS` are always the true ones (camera, divisor, sizes); what grows is each system's gear (`gearOf`, `state.gear`; 1 from 18 notches out, full at the system's own view),
  which only the ramps read. Switches: `trueSun(on)`, `trueMoons(on)`. Plain STARFIELDPLUS never reads either. SIZE has no row in OMEGA's window (`withoutSize`). So that a
  one-cell world is found: orbits over the gas, a brighter near arc, a wake in the world's ink (`beacons.ts`, `readableIn`).
  The physics keeps the old compact numbers, so whatever meets a body from outside the drawing asks where it is DRAWN: `inFrameDrawn` (a point of a system), `planetPlace`,
  `moonDrawn`, `seenPlace` (a loose body or a bare point), and backwards `fromDrawn` (the hand). A new thing that projects, aims at or picks a body uses one of these. The RULER
  counts a system's unit as 0.25/52 AU. Known: two loose worlds that meet touch in the numbers, not on the screen (up to 52 times their gap apart); a comet that strikes a MOON
  is drawn by its world. Open: Luke's D22 (sizes). Proof: `Temp/check-omega-gear.cjs` (10 plants), `-drawn-places` (6), `-true-bodies` (11), `-true-sun`, `-true-moons`,
  `-readable-sky`, `-stretch-law`; pictures: `Temp/true-bodies/planets-live.cjs`.
  TWO SUNS (STARFIELD, live 223798c2, 2026-12-18; OMEGA, dealt galaxies only, HOME has none): a pair's other suns drawn as their own
  discs in their own heat, its worlds lit by both (each sun cut for being dimmer), far off a pair is two cells. Not lit by the second sun
  yet: clouds, the ground view, terrain; a wide companion's own planets not drawn; planets keep the first sun's frame (no barycentre).
  Proof: Temp/check-omega-two-suns-drawn.cjs + 4 plants; check-cyclical-true-colour samples a sun's own cells (pairDrawn, 3 plants).
  GRAND SPEED (STARFIELD, live 4919668b, 2026-12-18): the grand view a little quicker, same picture at full detail (grand.ts: lines of sight and sky kept while the view is still, fewer repeat sums; the sky tiles dropped as slower). PC alone: grand.ts 0.33-0.44 ms cheaper a stage; frames still 14.5-16.4 ms, so H1-H3 next. Bench tools in Temp/GRAND-SPEED/. Known reds: unlit-gas (big-heart trickle 2.4/s, card after G1), grand 4/164, the 8 ms check under load.
- TURNS (STARFIELD, live f7c7e781, 2026-12-12): planets' own spin and lean are live; left: T3 moons (their own turning and lean),
  T4 the turning kind's words on EDIT's card (only the SPIN row's words changed). T5 and T6 TERRAIN's halves live (d98e6e9 T6;
  T5 below). TURNS-AND-CRASHES.md's TURNS half.
- CARDBOT (R1206-03, `SPEC-cardbot.md`, pushes 0-6): KEEP OR THROW at the opening hand and PROBABLY <their deck> in LIVE, from Firestone's counts (2 January 2027; "The counted games" there; the file is made by `scripts/cardbot-counts.mjs` after the morning gathering). Before that, all six pushes built; left: one of Luke's real games, then its WIP mark comes off. Push 6 POLISH live f4a4e440 (2026-12-11): title lines and dotted rows for the stray boxes, the keyboard and screen-reader fixes, a match that couldn't be kept tried again; then the card strips cropped, so none starts blank white. Push 5 live ee07f0d0 (2026-12-11): STATS, counted from
  the kept matches (`app/lib/cardbot/stats.ts`): each deck (last 20 against all), [ SHOW ] for one deck against each class, going
  first against the coin, best and worst cards from 50 games; ranked and casual count until another mode is pressed on. Proof:
  `Temp/check-cardbot-stats.cjs`, `scripts/drive-cardbot-stats.cjs`. Push 4 live 9cb5bd17 (2026-12-06), keeping matches for real
  since 0aa2acf0 (2026-12-11, `SUPABASE_MATCHES_ON`): HISTORY, each
  finished match kept by itself to the account (when, length, both classes, first or coin, result, the picked deck only when
  its cards fit, the cards by turn), LIVE says "KEPT IN HISTORY ..." under it, [ OPEN ] shows a match by turn; the opening
  hand is turn 0. Luke's OK: "A: OK all of it" (2026-12-06); the live database checks passed, 0 test rows left. Proof: `Temp/check-cardbot-history.cjs` (red first),
  `scripts/drive-cardbot-history.cjs` (pictures). Push 3 live 930835de: LIVE during a match: the match
  line (mode, format, turn, whose turn, first or coin), your deck's cards left with each one's chance of being the next draw
  (from the zone moves; the deck picked by PLAY NEXT), the opponent's hand and deck counts and every card of theirs played or
  revealed and how (SPEC kinds 1-7, tokens folded into one "summoned" line), [ FLOAT ] (Document Picture-in-Picture,
  Edge/Chrome 116+, waits for its stylesheets), the quiet never-sleep line. No database. Proof: `Temp/check-cardbot-match.cjs`
  (12 HearthSim CC0 logs, gzipped, answer files naming their source; red first), `scripts/drive-cardbot-match.cjs` (every
  kind, FLOAT contrast, face, strips and % column). Owed on Luke's first game: the A5 fixture cut from his own Power.log, the
  real junction-folder run, real-log proof of discarded/burned/milled/pulled/took/copied/joust. Push 2 live 617b11b2: the log
  reader (CONNECT LOGS FOLDER / RECONNECT, the folder kept per account in this browser, a worker following Power.log by byte
  offset, the connection line in every state incl. NO NEW LOGS SINCE, the setup steps by hand; "N MATCHES FINISHED", the
  match itself is push 3). In the installed app the CARDBOT key and the icon's CARDBOT shortcut open its own window (D1),
  skipped by installed-fullscreen. Proof: `Temp/check-cardbot-follower.cjs`, `scripts/drive-cardbot-live.cjs` (states),
  `scripts/drive-cardbot-a1.cjs --half covered|minimised` (A1: raw DevTools, because a Playwright page always reports
  visible). SERVER has no Chrome: proved in Edge (headless, a test folder), Chrome untried (SPEC risk 3 flipped). Waits on
  Luke: A2 + his log's counts after his first game on SERVER, the D1 window, one connect. Guests-out rule on both tables
  live 7715ecd7 (migration 20261206161404, Luke's "Yes, apply it"; check-guests green). Pushes 0+1 live 8d8446b0 (read 2026-12-06). `/cardbot` and a CARDBOT
  dock key (pixel-block mark, slot `mark-dock-cardbot`): a HEARTHSTONE tab with DECKS (paste a deck code: every card with
  cost, count, rarity and Blizzard's thin strip from HearthstoneJSON, the sideboard, the whole card in a reserved side box
  on hover or focus; COPY CODE, PLAY NEXT kept in this browser; signed in, SAVE / RENAME / PUT AWAY), LIVE, HISTORY and
  STATS saying what comes; Blizzard's notice under the window (art.md's sixth exception). Tables `card_decks` and
  `card_matches` live (migration 20261206113618, owner only, Luke's OK; live check `Temp/cardbot-rls-live.cjs`, outside
  the suite). Deckstrings vendored (`app/lib/cardbot/vendor/deckstrings/`). Checks `Temp/check-cardbot-{deck,setup}.cjs`.
  The phone shows its desktop-only card until `/m/cardbot`. Next: push 4, storing finished matches (card_matches) and
  HISTORY, after Luke's typed OK.
- PIXEL TOOLS (live 2026-12-23 04:10Z, dc25babc): in a pixel project OUTLINE Shift+P,
  REPLACE COLOUR Shift+C, HUE, LIGHTNESS Ctrl+U, and OPEN A FILE also opens `.aseprite` / `.ase` as a new project. Checks
  `Temp/check-animate-pixel.cjs`, `Temp/check-animate-aseprite.cjs`, drive `--only pixeltools`.
- PIXEL MODE in ANIMATE (R1206-05, `SPEC-pixel-mode.md`, pushes 1-5): push 1 live aedbfbe9 (read 2026-12-06). MENU > PROJECTS > NEW:
  [ PIXEL ] makes a pixel project (16-256 squares, any size to 512, DRAW FOR A SLOT at the exact size `npm run art` checks); PENCIL B,
  ERASER E, BUCKET G, PICK I, LINE L, BOX U, OVAL Shift+U, sizes 1-16, pixel perfect, whole-step zoom, pixel grid from 4x, tile grid,
  checkerboard. Push 2 live 859a4ff4 (read 2026-12-06): SELECT M, LASSO Q, WAND W, whole-pixel moves, arrow nudges, FLIP Shift+H/V,
  TURN Shift+R/L, COPY/CUT/PASTE (a paste floats)/DELETE, second colour with X; COLOURS panel with MY PALETTES (this browser), 11 Lospec
  starters, Lospec name/link and coolors link, FROM A PICTURE, FROM THIS DRAWING, .gpl/.hex/.pal/.txt files. Checks
  `Temp/check-animate-pixel.cjs`, `Temp/check-animate-palettes.cjs`, drive `scripts/drive-animate.cjs --only pixel,pixel2`. Push 3 live
  b3255c90 (read 2026-12-06): SYMMETRY X/Y/BOTH (Shift+S) with a movable dotted axis, TILED 3x3 view (Shift+X) with wrap-around strokes,
  SHADE (Shift+E), DITHER (checker, 25/50/75%, Bayer with MIX) for pencil, shapes and bucket; drawing stays inside a selection. Drive
  `--only pixel3`. Push 4 live 1f54434a (served in 241cd3b5, read 2026-12-06 ~18:55Z): EXPORT in a pixel project at 1X-16X with hard
  edges, see-through by default, [ PNG ], a GIF in the drawing's exact colours, [ SPRITE SHEET ] (PNG + Aseprite-shape JSON in a zip),
  [ EXPORT FOR SLOT ] (download under the slot's file name and size); MENU > PIXEL MODE ON / OFF on drawings (to 512 at once; 513-2048
  asks MAKE A PIXEL COPY 1/2 1/4 1/8 or KEEP THIS SIZE; over 2048 only the copy). Drive `--only pixel4`. Push 5, the mock side, live 8a8ab525
  (read 2026-12-11 05:52Z). SWITCHED ON for everyone signed in (Luke, 2026-12-24: "OK both"; on `main` 2026-12-24, `.env.production`:
  `NEXT_PUBLIC_ANIMATE_DATA_SOURCE=supabase`, never "mock"; take the line away and it stops). Its live test passed 2026-12-24 11:05Z and left nothing
  behind. What it does: every ANIMATE project a signed-in person works on is kept on the server by itself, VERSIONS, MY PALETTES following
  you, SHARE LINK with a bare player (`X-Robots-Tag: noindex, nofollow`, `Cache-Control: private, no-store`, read live). Its tables and
  private folder are live since 2026-12-06 (20261206185736). 98 database checks were not run before the push (no database change in it).
  Check `Temp/check-animate-server.cjs`, drive `--only server5,palettes5,share5`. The Supabase side is live too, 5f8526cf (read
  2026-12-11 07:35Z), its checks `Temp/check-animate-door.cjs` and `Temp/animate-two-browsers.cjs`, its live test `Temp/live-animate-door.cjs`
  (only with Luke's own yes). A drawing open in two browsers: NEWER ON THE SERVER, OPEN IT or STAY HERE. Next (thinker ANIMATE-SAVING): S6 older
  drawings come along, S7 versions that reach back, S8 a link shows only what plays.
- CHARACTER EVERYWHERE (R1130-68, `SPEC-character-everywhere.md`, 3 pushes): all 3 pushes live (1+2 41c37928; 3 in e089dbbd, read 2026-12-06 11:32Z; card done). On
  the board's posts, replies and USERS (full rows) a 28 px still of the person's shown character sits after their name;
  pointing plays today's greeting once (`app/lib/character/daily.ts`: the Stockholm day + the person, the same for
  everyone), pressing opens their profile; your own name with none shown gets a dotted MAKE YOURS (only you) opening
  [ CHAR ]; guests see names alone ("guests stay out"). One batched read per page (`portrait-cache.ts`, both repository
  halves). Checks `Temp/check-character-{portrait,daily}.cjs`, drive `scripts/drive-character-portrait.cjs`. Push 3
  (2026-12-06): your companion plays the day's greeting once on your first page of the Stockholm day (per browser), a
  profile's ROOM owner opens with it, and the NAME CARD reads a small "TODAY: <MOOD>" while the owner shows a character.
- DOWNLOAD MY THINGS (R1130-69, `SPEC-download-my-things.md`, 4 pushes): push 1 "the gather list" live (962bed17,
  2026-12-06), nothing on screen, no database change. `app/lib/export/contents.ts`: 33 parts (what you made, then what the
  site keeps about you), each read only by its owner column or by ids gathered before it, exactly the named columns; COMMS
  reads only your own lines (with to whom); any owned row naming someone else is dropped whatever the database sends;
  visitors and guests refused before a read. Database half asks as the member (their token, public key, never the service
  key); mock half uses mock tables made for the mock account (the mock repositories' rows live in the browser). Check
  `scripts/check-export-contents.cjs` (tracked; red 5/5). Push 2 "the job" live (8238779b, 2026-12-06), still nothing on
  screen until push 4: `/api/account/export` on SERVER (POST start, GET state then a one-time ticket, DELETE) builds your
  zip streamed into `export/` beside the site's tmp folder: your own rows plus your own uploads only (the public buckets,
  your own folder, the house storage address only, never the service key), one zip a day each, 10 GB free kept, a zip
  deleted once fetched or after 30 minutes, leftovers swept at start-up (fire-and-forget in `instrumentation.ts`). Check `scripts/check-export-job.cjs` (10
  steps; red `scripts/red-export-job.cjs` 23/23), mock drive 7/7. Live read as TEST ACCOUNT A: zip made and fetched once
  (216 KB, checksums good, 2 uploads, 2 files left out as odd addresses), 0 addresses on the old cloud host; A's day is
  now used. Next: push 3, the page in the zip (OPEN-ME.html), then push 4 the key.
- CYCLICAL OMEGA (R1205-12, SPEC-starfield-2.md, Luke's cosmology as a background; 5 pushes, built from the gaming PC
  lane): push 1 "the rails" live (95635bf5, 2026-12-05), nothing on screen. The one shared universe on the real clock (an
  hour a cycle, his seven phase words), the sticky-web field, every dot's fate, holes that only grow and are carried into
  the next cycle's ripples, siblings, and his answer for the goo ("The holes take it too": by POINT B only the holes).
  `Temp/check-cyclical.cjs` (red under 8 mutations first); `node scripts/drive-cyclical.cjs` says where the universe is now.
  THE GALAXY OPENING (2026-12-18): BOUNCE r5 live f63c3d1 (Luke: no knot moves backwards after overshooting; each eases outward
  only), brushed up live e11e7ca (specks fade at the edge, today's flash, the faint matter speck by speck; from the flight's end the
  picture is today's): `check-omega-opening-motion` + 25 plants. (check-cyclical's horizon pin, red since UV3b, is re-pinned in the UV3b web bend + GL10 stream push.)
  THE REALM PULSE'S CARRY-ON (momentum.ts, live 6bee4d2, 2026-12-18): the ring's glow cools over about 6 s and a faint dotted ripple
  runs out from each hole; from 6.2 s the picture is today's (`check-omega-event-momentum` + 14 plants). MARK AND GO
  (LIVE since 2026-12-23 05:43Z, 5a504635; film `docs/lanes/mark-and-go/mark-and-go.mp4`): inside a
  galaxy a click on another star marks it and the wheel goes there and back (`cyclical/mark-live.ts`, one switch `MARK_LIVE.on`;
  `check-omega-mark-live` + 19 plants, `drive-omega-mark.cjs`). Second session (2026-12-23, `claude/mark-and-go-2`): every click on a star marks it, none flies; no big card on that click; the view holds still.
  GL2b THE GREAT LIST (2026-12-18): a galaxy's hover ends with its meeting and its taking (`MEETS A SPIRAL AT MINUTE 19 · A GREAT
  COLLISION · TAKEN BY KNOT 21'S HOLE AT MINUTE 37`; HOME's none, by decree). The list (great.ts, GALAXY-LIFE 18-19, thinned to
  about 40 great at once) is made in idle time in the page and on timers in the worker, never in a frame; it takes a few seconds
  after a cycle starts before hovers show it. `check-cyclical-great` (36 plants) + `check-cyclical-great-hover` (11 plants). Nothing
  of a meeting is drawn yet (GL5); great-stages.ts waits for it.
  GL7 / GL7b THE TIDE and its TIDE LINE (2026-12-18, nothing reads it yet): tide.ts is Toomre and Toomre's method for a colliding pair,
  kept as at most 56 keys under 1.5 MB. `tideAt` turns each star's shift back by its ring's turning (a quiet disc stays still) but that
  pulls a tail apart ring by ring, so as drawn it had none; GL8a's TIDE LINE adds `tideReal` / `starReal` (a grain takes the shift of the
  star really at its place, turned forward): the tails are back (sheet and film in the handovers, tide-real-sheet.png and
  tide-real-film.gif). `check-cyclical-tide-real` (4 proofs) + 9 plants in Temp/cyclical/mutate-tide-real.cjs. But a grain read that way is
  a place stars race through, which shimmers in motion (a tail grain jumps half a radius one frame in six): TIDE LINE 2 'by fate'
  (GALAXY-LIFE 20.11) ties a grain to FIXED stars and turns each star's frame with it only once it is thrown: `fateOf`, `tideFated`,
  `starFated`; `check-cyclical-tide-fated` (7 proofs, the film's measure asserted at a true 60 frames a second: no step over 0.06 R) +
  9 plants in Temp/cyclical/mutate-tide-fated.cjs; film tide-fated-film.gif in the handovers. A grain's cell, stretched, is made FAINT (20.13: `tideFated`'s out[3], LIGHT = (area still / area now)^`FATE.thin.power`, not drawn under
  0.08; `FATE.thin`): the blend's speckle and strings go faint; the 20.12 split (a grain takes one
  star whole) is withdrawn and stays as a setting, `FATE.splitOn` false. The power is 0.2 since 2026-12-22 (0.5 wiped the tails out).
  GL8a THE FOLD (2026-12-22, DARK: nothing draws it): `cyclical/fold.ts` carries every grain of both galaxies from where the tide left it, at the
  speed it was moving, to one home in one remnant (kept disc, swarm, two shells, a stream that falls back by POINT B); a pure function of the
  moment. `check-cyclical-fold` (7 proofs), its plants in Temp/cyclical/mutate-fold.cjs, `scripts/omega-fold-sheet.cjs` (HOME's collision in
  eight stills). GL8 and GL5 draw it, after Luke's look.
  GALAXIES MEET (2026-12-22): `cyclical/pair-make.ts` and `cyclical/pair-draw.ts` draw a whole collision in the map's own grains; on the
  map since 2026-12-23 with a mark and a ride (`cyclical/pair-map.ts`), one switch, `MEET.on`, on `main` and ON since 2026-12-24 (Luke: "Yes to both"); `docs/lanes/galaxies-meet-map/`. NO HITCH came with it (`shared/slices.ts`, `docs/omega-files.md` "No hitch"; `docs/lanes/no-hitch/REPORT.md`): what takes long is made a little a picture, ahead of time, so the stops of 100 to 215 ms after a click, on the way in and on the way home are gone (the gaming PC, scaled: middle 6.6 to 11.0 ms, one in twenty 12.6 to 19.4).
  GL6a THE WIDTH (2026-12-18, 0c22b1b): at the cosmos scale the corner readout says the universe's true width, `WIDTH 61 BILLION
  LIGHT-YEARS · SPREADING OUT`, 93 billion `AT ITS WIDEST` at minute 36, `DRAWING IN` to 31 at POINT B (GALAXY-LIFE 6.2); hidden
  under 640 wide with the rest of the readout.
  GL6b THE PICTURE SPREADS (2026-12-18, 39438f9, live): from minute 4:48 to POINT B the galaxies drift apart, 3x at minute 36,
  each keeping its size, and back; the dark matter and web stretch into big swirls (D11). Rolled all the way out is the whole
  spread universe (zoom 1/k); the resting view stays zoom 1. `cosmology.ts` SPREAD.on is the way back. check-cyclical-spread
  (9 claims, 11 plants in Temp/cyclical/mutate-spread.cjs); the older zoom checks run with it off. Left: GL6c (the far deep
  field, the threads laid anew ~18 times over the spread), the goo keeping its grain (Luke's option two, off switch).
  GL6b: GRAIN (88fa3ff, live) is the goo keeping its grain, off (D11's swirls stay); Luke's choice. GL6c (62bacda): the threads go in
  over the old as space stretches, never the whole web re-dealt; the far galaxies' near-list follows k (check-cyclical-spread 11,
  check-omega-deepfield 4 and 8).
  D5 DETAIL AUTO (2026-12-18, 62bacda): OMEGA's DETAIL comes AUTO again (HIGH since ONE LOOK 12-12): a slow machine drops a
  level after a few slow seconds and climbs back; a hand-picked DETAIL is kept. store.ts: OMEGA's defaults stamp is 3
  (STARFIELDPLUS keeps 2); an OMEGA copy stamped 2 that moved a knob keeps HIGH; saved lists _sb 3, _sb 2 read on ONE LOOK's base.
  check-omega-looks D5 block, 7 plants (Temp/cyclical/d5/mutate-d5.cjs), mock drive Temp/cyclical/d5/drive-d5.cjs.
  FOUR WAYS OF SEEING, NATURAL (2026-12-22; Luke, "should OMEGA open in NATURAL": "Yes, natural first (Recommended)"): OMEGA comes in
  COLOURS TRUE (was MIX), and TRUE is seen as a long exposure takes it: `app/lib/backdrops/seeing/` says what each thing IS (`matter.ts`)
  and what a layer makes of it (`layers.ts`); hydrogen red, oxygen teal, dust dark. Any other COLOURS draws as before, cell for cell.
  store.ts: OMEGA's defaults stamp is 4; an older copy still on MIX goes to TRUE, one that picked other COLOURS keeps them; named saved
  settings and profile looks keep theirs. `check-omega-seeing` (its own plants), `check-omega-looks`; the pinned pictures of the older checks run in MIX.
  GASES and HEAT (2026-12-22, `claude/seeing-3-gases-heat`): the corner's last line is a key (or V, or SEEN IN beside COLOURS in the settings):
  NATURAL, GASES (gold hydrogen, teal oxygen, red sulphur), HEAT (dust turns to mist; ground by its warmth, an EYE world hottest under its sun).
  The reader's own choice, in this browser only (`seeing/seen-in.ts`): in no setting, look, scene or PARTY. `drive-seen-in` proves the switch.
  WEIGHT (2026-12-22, `claude/seeing-4-weight`; Luke: "Yes, WEIGHT (Recommended)"; "Filaments, map as a layer (Recommended)"): the fourth: no light, a
  chart of where the mass is. On the web a thread is as strong as what weighs about it (`LEADS`, `cyclical/darksheet.ts`), so the knots lead; in the dark ages the
  solid dark matter's shape is part of the map, there alone (`BODY`, `seeing/weigh-web.ts`). Down on a world it shows what NATURAL does and the corner says why
  (`onWorld`, `cyclical/dive.ts`). With time running the web costs less than NATURAL's (a cloud machine; the laptop not timed): `Temp/SEEING/web-cost.cjs`.
  check-cyclical-moon-weight watches GAL MIREN since M3's sort (1c50b543) dealt QUO-55 a tight, moonless system.
  Field build: SERVER warm 94 ms, the PC 78 ms (processor time; limit 150). Push 2 "the picture" pushed 2026-12-06, still
  in no list (nothing on screen until push 3): the engine its thread runs (goo as dithered density, matter coloured by
  potential and lit by its burn, holes as black discs with a faint glow, the 6 biggest lensed by STARFIELDPLUS's lens),
  six pinned pictures in the check, frame ALONE SERVER 2.56 / 3.24 ms, the PC 1.67 / 2.24 (budget 4 / 6). The browser
  drive (`node Temp/run-mock-drive.cjs scripts/drive-cyclical.cjs`) needs push 3's hookup; green with it in a worktree.
  Push 3 "the turn" live (d2bbb4b3, 2026-12-06): POINT B holds still, then the picture zooms into one of its own small
  copies, which becomes the next cycle; the corner readout (CYCLE, phase in his words, TIME stopping at POINT B, ENTROPY /
  POTENTIAL / FRICTION as text bars; READOUT on/off); the dimmer web (Luke: "lets go for the dimmer web"). Push 3b, the
  hookup (CYCLICAL OMEGA in the backgrounds list, on its thread, the readout mounted), landed by CYCLICAL on the
  coordinator's word (STARFIELDPLUS-4 silent 15 min). `Temp/check-cyclical-readout.cjs` renders the readout. Push 4
  "parallel" (2026-12-06): PARALLEL OFF/2/3/4 splits the desktop into sibling universes behind a dotted divider, SPREAD
  (evenly apart) or IN STEP; the B9 flicker brightens the light round every hole in every pane on the same frame, every
  40-120 s, never from POINT B to the turn; PBH SPREAD NARROW/MIDDLE/WIDE; a readout line per pane. Whole cycle ALONE on
  the laptop (the slowest machine): OFF 2.77 / 3.94 ms, PARALLEL 4 2.36 / 3.26 (budget 4 / 6). Holes have mass only from
  about 0.22 of the cycle, so the flicker shows FRICTION to EVENT HORIZON. Push 4b (Luke: "3b"): the readout is a small
  two-line label in the bottom-left corner (above the windows until 2026-12-24, when Luke had it put BEHIND them all: `z-sky-corner`;
  its keys take a press where no window covers them), hidden under 640 wide; PARALLEL's pane lines stay faint in the sky; live (e80a95c).
  Luke's scan lines (R1206-17, 2026-12-06, live 06c1e7d1): since push 2 the goo was redrawn a band of rows a frame straight
  onto the screen, so a seam of new rows over old crept down it; now the bands are drawn behind and swapped in whole
  (check-cyclical's frame sequence, red under `Temp/cyclical/mutate-scanlines.cjs`).
  SPEC-starfield-3 (R1206-08, Luke: "a new itteration of starfieldplus ... like universe sandbox 2"; pictures to the
  coordinator until it calls it very good) folds in SPEC-2's push 5. Its push 1 (2026-12-06): a `[ SANDBOX ]` key in the
  settings window puts the windows and the dock away under a strip of TIME (pause, x1 to x1M, the seven phases to drag, `[ NOW ]` gliding
  back, WATCH THE CYCLE; long phase names wrap whole) and TOOLS (LOOK, FRICTION, HOLE); ESC LOOK then out; the wheel zooms the cosmos where the pointer
  is, to 16, with smudges from 3x; POINTER FRICTION / BLACK HOLE / IGNORE on the calm sky, pokes fading back in three
  minutes; the hover label after half a second still (`Engine.probe`, a worker question); AUTO steps DETAIL down (since
  2b it climbs back); a dimmed time-scale line in the corner label (`1 S = 28 MILLION YEARS`; PORTABLE `shared/time-scale.ts`).
  `Temp/check-cyclical-sandbox.cjs` (red under 25 plants); drive step 9; SPEC-3 ends with the OMEGA parity list.
  HOME IS SWITCHED OFF since 2026-12-22 (Luke: "Home galaxy for now will be switched off. Will be implemented better later"):
  `cyclical/home-switch.ts`. Every line here on HOME (its rings, panel, exceptions) is as it is with the switch on. Off, the galaxy
  there is ordinary, OMEGA opens on the whole web and ESC goes back to it, and the corner says how to go into a galaxy. Lost in
  a void, a dotted line at the edge points to the nearest lit galaxy, named, with its distance (`cyclical/light-way.ts`). Checks
  `check-omega-home-off`, `check-omega-click-in`, `check-omega-light-way`; the way back: `docs/lanes/home-off/BACK.md`.
  Push 2a (2026-12-07; Luke 23:20Z: OMEGA IS STARFIELDPLUS-2, STARFIELDPLUS frozen at tag `starfieldplus-1`): at the deepest
  zoom, rolling once more over a dot goes into the HOME galaxy (since 2026-12-11 with no fade: THE ROAD, below), which IS
  STARFIELDPLUS (`cyclical/dive.ts` `omegaEngine` wraps the cosmos and one `starfieldplusEngine` state, imported): FIND,
  FOLLOW, close-ups, DESCENT, POWERS, PHOTO, the hover names, every STARFIELDPLUS knob in OMEGA's window (`withGalaxy`);
  rolling out past the PULL-BACK climbs back onto the same dot. Visits kept in OMEGA's own store (`omega-atlas.ts`, R1's
  `newStars(w, h, { atlas })`). `Temp/check-cyclical-dive.cjs` (red under 13 plants); drive step 10 (`--dive-only`).
  Push 2b (2026-12-07): every dot holds a galaxy of its own (`cyclical/galaxies.ts`: seeded by the cycle and where the dot
  started, so the same on every machine and at every DETAIL; R1's `{ systems, holes }`, STARFIELDPLUS's own makers); the dot
  the universe's middle starts in holds the HOME galaxy (THE universe, seed 1998); visited galaxies kept loaded (`keep.ts`,
  about 30), each galaxy's atlas under its own key; DETAIL AUTO is now the governor (`governor.ts`): steps down a 5 s window
  at a time, back up after a quiet minute, never in the dead band; the + key at the deepest zoom dives into the dot nearest the middle; SKY SOUND (STARFIELD's, R1205-18) has its LOOK knob in OMEGA, off as it comes, and every galaxy carries its readings. Governor and keep built by the API lane (PORTABLE). Checks: dive
  section 7, sandbox section 6.
  Push 3 (2026-12-07): a dot's galaxy looks its own stage on its rails (`fate.ts`, `phase-layer.ts`, PORTABLE, from the API
  lane): unlit dark, young brightest, then fewer and dimmer suns, more dwarfs, bigger holes (R3 `ageStars`), never
  frozen (D7); HOME like any other since 2026-12-22 (THE LONG RED GLOW, below), and the age inside is the universe's own moment. The corner label names the scale as you arrive at it (COSMOS, GALAXY, SYSTEM, PLANET; E P F stay the cosmos's), says
  `THIS GALAXY · <stage> · <years> IN`, and reads the galaxy's time rate (TIME at a day a second) inside one; OMEGA's label
  readings are `quiet` (the settings window's meters skip them). Check: dive section 8, 34 plants.
  Push 3b (2026-12-07): the stages are plain where a dive lands. Young is brighter than your own settings, spent is ash in the
  sky's heat colours, and swallowed and unlit carried the STAGE VEIL (`veil.ts`, the web laid over the galaxy) until
  2026-12-11, when it was taken out: Luke saw it as a glitch. Check: phase check widened. D9 (a) (2026-12-07): the galaxy of the dot under the pointer is made ahead while it rests
  there at the deepest zoom, so the dive's first frame no longer pays the ~27 ms (`prefetch.ts`, `makeAhead`; dive section
  10); since 2026-12-11 made 4 ms a frame (`workAhead`), HOME too, and the galaxies' drawing warmed up meanwhile. Push 4 (2026-12-07): live gravity inside a galaxy. What POWERS adds pulls on everything else added (every pair, on
  the CPU, `live-step.ts`): 100 live bodies on the CPU path, more with the card path (not wired). `[ LIVE ]` counts them.
  Holding a body shows a dotted line where it flies if let go (`aim-path.ts` over `aim-ahead.ts`), built over frames at
  0.3 ms a frame. `[ < ]` takes the galaxy back 5 s a press (`sandbox-rewind.ts`). The count is coordinator-1206's rule: a
  whole frame (step and drawing, in a visit, holding or not) within median 8 / 95th 12 ms on SERVER. Checks: dive sections 11-12,
  21 plants. Push 5 (2026-12-07, D6): inside a galaxy a click on a sun, planet, moon, hole or added body opens its card
  (top right; `edit-model.ts` and `InspectCard.tsx` from the API lane), every row editable in real units; the first change
  takes that system off its rails into the live sandbox (R4 GONE, every body a free body where it was), so a heavier sun
  pulls harder at once; the camera stays with it while the card is open; `[ RESET ]` puts it back on its rails
  (`edit-live.ts`, words `edit-words.ts`, the page's store `lib/backdrops/card.ts`, `OmegaInspect.tsx`). Check: dive
  section 13, 9 plants. Push 6 (2026-12-11): the room for live bodies grows by itself from 100 while frames keep 8 / 12 ms
  (`live-cap.ts`, `roomWatch` in `dive.ts`), and the systems' pull goes through a grid; the graphics-card path stays on
  `claude/omega-api-scale` (it only pays over 350 bodies, past what the gaming PC's frames carry). Check: dive section 14.
  Push 7 (2026-12-11): SANDBOX's `[ SCENES ]` saves and loads the universe as it stands in this browser (`scenes.ts`,
  `scene-live.ts`, `SceneShelf.tsx`). Checks: `check-cyclical-scenes`, dive section 15, `drive-cyclical-edit`.
  CROWD C8 and the hearts' pull (2026-12-11): every sun near you has its own crowd of small dots (belts, clumps,
  rings, comets: up to 3,000 on the screen as the machine allows, LOOK's CROWD knob, 60 as it comes, 0 none), on set paths until something heavy passes;
  then those near it wake and fall by gravity, and what it eats is gone. A fast crash of two bodies you added leaves lumps
  and dust. A galaxy's heart pulls what you add, whatever BLACK HOLES says. `[ LIVE ]` counts bodies and grains.
  (`crowd/hookup.ts`, `hearts.ts`; drawn in among the bodies by C6; check `check-cyclical-crowd-hookup`, 40 plants.) THE DIVE FIXED (2026-12-11): one number says
  how far in you are (`depthOf` in `dive.ts`), and it alone decides which is drawn, the web or the galaxy; rolling the other way turns it
  round at once; a resized window keeps your place; a trackpad's pushes add up to notches (`wheel.ts`). Check: `check-omega-rolls`
  (thousands of rolls at random, every frame looked at). THE ROAD (DIVE.md part 1, 2026-12-11): no fade and no flight between the web and a
  galaxy; the switch is one frame in which both are drawn at the same cell, size and lean, with what you point at staying under the pointer
  both ways (`road.ts` turns the camera; `Visit.off`), one roll 1.25 times at every scale in OMEGA, the dark matter's haze gone by then, and
  the galaxies round yours still there just outside it. THE WEB HAS DEPTH (DIVE.md part 3, `cyclical/lift.ts`): every galaxy has a height;
  rolled in past zoom 2, those nearer than the one aimed at grow and slide out past the edges, those beyond stay behind. NO COLOUR JUMP: from zoom 22 the galaxy you roll at is drawn on the web
  by its own sky, wholly by 42 (`Stand` in `dive.ts`), so nothing changes colour where the web ends (the meter's COLOUR rule). THE WEB IS THE SKY (DIVE part 4): inside a galaxy the 160 web galaxies nearest it are its far
  galaxies, where the web drew them (`websky.ts`; STARFIELDPLUS keeps its painted nine). A cycle is 100 billion years in the words. `features.terrain` is on: TERRAIN's grounds are in every OMEGA galaxy.
  THE DARK MATTER UNSEEN (live 0527c5b3, 2026-12-11; Luke chose STRONGER): the web's grey is gone; the dark matter shows only by what it
  bends, a far light behind everything picking out the threads (DIVE 3b; never on or beside a galaxy, under half a young one's light), thinning
  as you roll in; the vaults are sealed black rings with a glimpse of a galaxy not ours from their own line; at the reset it draws in to a point,
  ~5 s black, and every vault opens in its own colours for about a minute, then seals (`darkmatter.ts`, `DARK.look = 'goo'` brings the grey
  back; check `check-omega-darkmatter`, 34 plants). Known red: the dive film meter, a galaxy's sky coming in at depth 33 in one frame (hidden
  by the grey before, seen without it): CYCLICAL smoothing.
  HOME ARRIVAL card 1b (live b04fda74, 2026-12-13; LIFE-LAYER.md §15): inside HOME, with the windows hidden, a panel with
  five corner keys (TIMELINE; ENTROPY, LIFE and LINES say COMING; HOME). TIMELINE gives HOME's description from the sky's own
  readings, its seed, and a scale through the whole cycle (START opens SANDBOX on your own clock; dragging it previews, letting
  go comes back to NOW). HOME: fly to any planet and PICK ONE, then a name (24 letters at most) and one of eight colours; the
  name sits over that planet at SYSTEM and PLANET scale, a dot of its colour at GALAXY scale. Kept in this browser only
  (`cyclical/home-store.ts`, IndexedDB); the shared HOMES table comes with the SHARED SPINE card (Luke's OK, after a backup
  and a dry run). Check `check-cyclical-home-arrival` (63 claims, 7 plants at 1b), drive `scripts/drive-omega-home.cjs`.
  Card 1b-2 (live 0b16a26f, 2026-12-13): at SYSTEM and PLANET scale the visited system's worlds that will green breathe (a
  faint emerald dotted ring, a breath every 4 s; none with reduced motion); the planet under the hand draws its orbit dotted
  and its hover label carries one line (`A COLD ONE. WATER UNDER ITS CLOUD. IT WILL GREEN BY 169.9 MILLION YEARS.`; a giant:
  NO GROUND TO STAND ON); N1 reads `HOME · <NAME>` once named (this browser only). Facts: STARFIELDPLUS's `worldBasics` (an
  addition) and `homeWorldFacts` (§15.3's fallback until card 6). The drift (b) (live e16bd1fc, 2026-12-13): in HOME at
  GALAXY scale, after 30 s untouched (no pointer move, press, wheel or key) the view's own circling eases over 2 s into a turn
  toward the first breathing system, at the view's own pace (0.5 to 6 deg/s), and stops with it straight behind the visited
  sun; no zoom, no flight, same sun; any touch hands it back; none with reduced motion, while M1 eases or in a drag.
  `dive.ts` driftStep writes visit.yaw before the galaxy's step (STARFIELD's OK; sim.ts untouched). Check
  `check-omega-drift` (25 claims, 8 plants), drive `scripts/drive-omega-drift.cjs`; home-arrival now 104 claims, 20 plants.
  REAL TIME (2026-12-22): SANDBOX's speed goes down to `1 MINUTE/S` and `REAL TIME` below `1 HOUR/S` (it still opens at
  1 HOUR/S). There only what goes by world time slows (orbits, spin, climate, thrown bodies; crash marks give world time);
  twinkle, fire, rain, wind and the drift keep their pace, and a planet's ground slows no further than real time
  (`paceGalaxy` in `dive.ts`, `slowShare` in `sandbox.ts`). Checks `check-cyclical-pace`, dive; drive
  `scripts/drive-omega-realtime.cjs`.
  STORMS (LIVE 2026-12-22, 2a316fa2, `docs/lanes/storms.md`): on a planet followed inside a galaxy its storms are
  ringed and named; a click on a name (or FOLLOW) rides one down into its air, one ESC or a drag lets go. Weather and lightning
  go at TIME's pace, back with BACKWARDS, and stand with SANDBOX's PAUSE.
  WHO LIVES WHERE (on `main` 2026-12-23, SWITCHED OFF till provinces have inks of their own, with PAPER LAND: `GROWN.on`, `starfieldplus/terrain/grown/life.ts`):
  each place on a living world goes to the kind that lives best there; woods follow rivers. On the laptop a tile takes 0.2 to 0.5 ms more to make (of 2).
  `docs/lanes/who-lives-where/REPORT.md`. LAND BY RAIN 2 has a GROWN of its own (`grown/switch.ts`): one object when both are on `main`.
  FIRE AND TIME, steps 1 and 2 (2026-12-23, SWITCHED OFF, nothing drawn yet: `GROWN_FIRE.on`, `terrain/grown/fire.ts`): the law of one fire, the woods' past, its helper. `docs/lanes/fire-and-time/REPORT.md`.
  CANYONS IN BEDS (2026-12-24, SWITCHED OFF: `GROWN.beds`, `terrain/grown/strata.ts`, needs `GROWN.rain`): the shape, and `bedAt` for the new ground's colours. `docs/lanes/canyons/REPORT.md`.
  LANDS TOGETHER 2 (2026-12-24, branch `claude/lands-together-2`, every switch OFF): ten lands on one world, by one order of causes, and one door to them all, `terrain/land-at.ts`. `docs/lanes/lands-together-2/REPORT.md`.
  AN EVENING WITH TWO SUNS (ON since 2026-12-26, Luke: "Put it live"; `SECOND_SKY.on` in `terrain/sunair.ts`): under two suns each lights sky, land and sea by its height and colour; under any sun the evening's glow has no rings. About 3.6 ms more a picture on two-sun worlds on the laptop, one sun level. Check: `check-terrain-second-sky` (it judges the switch off too).
  EVEN WHEEL (ON since 2026-12-26; Luke, having tried it: "Good, turn it on"; `EVEN_WHEEL.on` in `even-wheel.ts`): many rolls of the wheel are one glide, from the web of galaxies down to the ground. Known: a firm stop for a slow hand (`LAW.over`), and a galaxy not made yet stops the eye at its door. Check: `check-even-wheel` (it judges the switch off too).
  ORBIT TO GROUND (for everybody, no switch; joined 2026-12-27; `step-visit.ts` `highLeft`, `handOver`; `step-ground.ts`): rolled down to a world and up again the ball no longer drops or is thrown aside where the ground's camera takes over: it glides by its size; rolled in while the view still comes round, the camera waits; a roll no longer moves the land on the ball. Known: up to 9 degrees a picture for half a second for whoever rolls hard as he arrives; not timed on the laptop. Checks: `check-orbit-to-ground`, `-day-side`, `-land-still`, `-poles` (`--plants`).
  WORLDS LET GO (for everybody, no switch; joined 2026-12-27; `starfieldplus/terrain/let-go.ts`): the ground of the last few worlds looked at stays (40 MB, `WORLDS_KEPT`), the others' goes and is made again on the way back, the same to the last cell; an edit is never lost. 24 worlds held +219 MB in the page's threads, now +24. Known: the way back is a little dearer (one picture in twenty +0.9 ms); not timed on the laptop. Check: `check-terrain-let-go` (`--plants`).
  ONE TIME (OFF; `ONE_TIME.on` in `starfieldplus/world-pace.ts`, `?onetime=1` for one tab; 2027-01-01): one calm day for each world, the same from space and from its ground: ten minutes for a middling one, nothing slowed down there, and the corner says 1 S = 2.4 MIN. Quicker to draw than today. A storm is the same for everybody too, its name, its cloud and its lightning (`starfieldplus/storm-record.ts`; some seconds after one arrives). Open: down in a gas world's clouds time is still slowed for whoever is there. Check: `check-omega-one-time`.
  THE SHARED PACE, first step (OFF; `PACE.on` in `starfieldplus/shared-pace.ts`, `?pace=1` for one tab): the universe runs quick as today; while one is on a world, rides a storm or changes something the whole of it slows (a day there lasts minutes), lingers half a minute and gathers pace again, and the corner says why. Each tab by itself: shared by everybody needs one new table, not made. Check: `check-omega-pace`.
  ONE LIST OF ADDRESSES (2027-01-02; `app/lib/backdrops/addresses/`): a new `?something=1` is one small file and one line in `list.ts`, never a line in `CanvasBackdrop.tsx` or `backdrop.worker.ts`; git joins two new lines by itself. How: the head of `address.ts`.
  ONE SHARED UNIVERSE, first step (OFF; `SHARED.on` in `shared-universe/deeds.ts`, `?shared=1` for one tab; 2027-01-02): a black hole dropped in the web (there a press in the void drops one) is seen by everybody at that address, and the universe slows for all of them while anybody is at work. SERVER keeps the list in memory and one small file (`debaser-omega-shared` in the temp folder, or `OMEGA_SHARED_DIR`): no table, no names. There CYCLE is 60 minutes for all; a clock of one's own (SANDBOX) sends nothing.
  LOOK BACK (OFF; `LOOK_BACK.on` in `look-back-key.ts`, `?lookback=1` for one tab; 2026-12-27): each faint far galaxy of a galaxy's night sky is seen as it was when its light set off, and says so when pointed at. Hardly to be seen in the picture itself, on purpose. Open: what the sky does after THE TURN. `docs/lanes/look-back/REPORT.md`.
  ON MAIN, SWITCHED OFF, each waiting for its times and Luke's yes (25 to 26 December 2026; off = every picture as it was, cell for cell):
  - ONE LIGHT (on for everybody since 27 December 2026, `ONE_LIGHT.on` in `terrain/one-light.ts`): a world from space is lit in four flat steps over land, sea and cloud alike, with dotted air outside its edge; near the ground today's light. On costs up to 4 in 100 more than off, off 2 to 6 more than before it. Check: `check-terrain-one-light`. `docs/lanes/one-light/REPORT.md`.
  - INTO A GAS WORLD (e6ccc5dd5, its air 22d80cbfd; `GAS_WAY.on` in `starfieldplus/gas/way.ts`): down through its cloud decks. Its air is ordered as one sets off, so it stands on arriving by a click, 3 to 4 s after it by the wheel (`gas/ahead.ts`). In Luke's window a click holds (9.1 / 17.6 -> 10.1 / 17.2 ms), the wheel doesn't yet (13 -> 32 pictures over 35 ms): claude/gas-air-2. Memory +134 MB. Checks: `check-omega-gas-air`, `check-omega-gas-way` (red in a crowd of tests by its clock, green alone).
  - WORLDS 2 (200b4f473): climate by cause (`CLIMATE_FIRST` in `terrain/climate-first.ts`; first step `seas`, `on`, `winds`, `storm`, `ice` with `PALE.ice`; not `air`, not `PALE.storm`) and what a dead world went through (`PASTS` in `terrain/past.ts`; not before the land without water draws them; it must stand before the bodies are made). 71 kept worlds never move (`terrain/kept.ts`). Checks: `check-climate-first`, `check-world-pasts`.
  - ONE BLACK HOLE (landed and switched OFF again on 1 January 2027: on the laptop one picture in twenty cost 2.8 and 3.6 ms more while rolling, 1.5 allowed; `ONE_HOLE.on` in `cyclical/one-hole.ts`): one law for every hole on the map: a disc, a ring of what it eats, as bright as it eats, flowing, quicker inside, seen a second time as the thin rim; each galaxy behind it bent by its own depth (`one-hole-deep.ts`); two that are near share their matter and become one (`one-hole-pair.ts`). Two kernels (`Temp/one-hole/kernel`) do the sums. At GitHub, against the old holes: rolling +0.2 ms (one in twenty +1.3), the resting map +0.55, near a hole cheaper. One that somebody drops takes the gas round it (`gasInto`). Not yet: close pairs on the whole map still look like crossed hoops; the holes INSIDE a galaxy are the older ones (`ONE_HEART.on` in `starfieldplus/one-heart.ts`, off). Check: `check-omega-black-holes` beside those below; a check that holds a picture to a commit from before it puts it off on both sides (`holesOff`, `Temp/no-hitch/kit.cjs`).
  - THE ENDING (2 January 2027, behind `?ending=1`, off for everybody): the one chosen on 26 December, THE DRAWN-OUT ENDING (`MASS`, switch and numbers in `cyclical/ending-switch.ts`, law in `drawing-in.ts`, look in `mass-draw.ts`) with the new black holes: one straight edge of dark comes in from one side, from about 47:30 to 50:42; from 51:00 every picture is the one from before. The tab opens at 35:30; best at CYCLE 10. Checks `check-omega-drawing-out`, `-drawing-out-look`, `-ending-ways`, `-ending-dust`, `-ending-helper`, `-ending-rings`; drive `scripts/drive-omega-ending-key.cjs`; cost `Temp/ending/cost-december.cjs`. Still too dear to be on for everybody (the bend round the holes). THE ONE CENTRE (`ONE_CENTRE`, `ending.ts`), all into the heaviest hole ON the map, was behind that address for some hours: no address turns it on any more.
  - THE DRAWN-OUT ENDING (1cbc17ce1, off: `MASS.on` in `cyclical/drawing-in.ts`): the end of a universe drawn out toward its one great dark. Since 26 December everybody sees the same small rings at the same moment, and HEAT and GASES colour them in their own way. Checks: `check-omega-one-hole`, `-one-hole-dark`, `-holes-first`, `-ending-ways`, `-ending-rings`.
  TESTS THAT FILLED GITHUB'S COMPUTERS (mended 2026-12-25, 80e128c50): `check-ball-map` and `check-calm-meadow` started four helpers for the same rivers in every picture opened at once, 24 in all, and took every other test on that computer with them; made once now (`Temp/ball-map/courses.cjs`, `Temp/land-record/ball.cjs`). How many claims 750 tests ask is counted (`scripts/fleet-claims.json`).
  THE LAND'S LINE and FLY THE LAND (LIVE BEHIND ITS KEY since 2026-12-25 17:04Z, a09234e88, Luke: "switch on the new land"; the new ground, `terrain/round/`): `/forum?land=1` opens OMEGA over one prepared world, drawn by the graphics card; since 26 December it gives its memory back two minutes after one has left (ff71eee5f), and no face of the ball is missing for one who stands near its edge (5813409ac); 52 MB in `public/land` are fetched with the key alone (some 87 MB stay in git's history for good; these are the last packed ones: land for everybody is grown in the page, `docs/lanes/land-for-all`, not begun). Browsers and Cloudflare keep those files for four hours, so each is asked for by what is in it (`?v=`, `fly-the-land-names.ts`, written by `Temp/fly-the-land/names.cjs`; `check-land-names`). Without the key no cell, no request and no thread is other. Films and stills stay on `claude/round-ground` and `claude/fly-the-land`. `docs/lanes/fly-the-land/REPORT.md`, `docs/lanes/the-line/REPORT.md`.
  THE NEW GROUND'S NEXT STEP (2027-01-01, behind the same `?land=1`): the line and the land's helpers are joined. On every other living world there are trees, reeds and stones where the ground was bare (`ANYWHERE`), and the helpers make next to nothing twice. Built and off: THE COUNTRY (`COUNTRY_ON`), the crowns, the great shadow (`GREAT`). FAR STREAMS AND SMALL ROCK (2027-01-01): seen from 160 m to 15 km up they are as clear again as before 25 December (`squares.ts` `FAR_TO`: squares 195 m wide and larger are asked for from 0.96 of their distance); who falls or turns fast does without that outer ring for as long (`choose.ts` `RUSH`); and land nobody wants any more is grown no further (`land-helper.ts` `keep`, `send`). Timed on the gaming PC against the line before it, one picture in twenty: first fast turn 32.0 to 30.4 ms, fall from 40 km 39.2 to 34.5, other turns level; on the laptop: first fast turn 69.8 to 57.5, fall level. TO MEND BEFORE THE LAND IS SHOWN WITHOUT THE KEY: on the laptop a turn at 160 m over land already there is some 2 ms slower in one picture of twenty (7 rounds, 5 of them slower; cause not looked for). Known: from 40 m up pale dry gullies on a slope are a little fainter than on the old land (squares under 195 m keep their later start, for speed). Bench: `Temp/land-rides/card.cjs`.
  THE NEW LAND ON ANY LIVING WORLD (2027-01-02, behind `?land=1`, off for everybody: `LIVING.on`, `land-living.ts`, its row in `addresses/living.ts`; `?land=show` is the one prepared world, `?land=0` today's ground): grown on the page from the World as it stands. Its evening, night and clouds from above are in; the hour's world made ahead (`LAND_FOR_ALL`), its mark and the new law of the woods (`STANDS`) are built and off. HOLES in the ground on a real card are cured: each drawing call has a store of its own (`round.ts` `lot`). TO MEND BEFORE IT IS SHOWN: dark straight-edged slabs of shade by a low sun, cliffs while far land arrives, coasts that lean some 4 in 100 toward the sea. Bench: `Temp/land-living/go.cjs`.
  THE HOT SOUP and THE LIGHT ESCAPES (on `main` and ON, 2026-12-23, Luke of its films: "looking good"; `SOUP.on`, `cyclical/soup.ts`, `clearing.ts`): 3:00 to 4:58 of the hour, the opening's
  colours come loose, bubbles, first elements, sound, and the light escaping, on the map and from inside. Work a picture: `Temp/SOUP-FAST/work.cjs`.
  THE OPENING FROM INSIDE and MOMENTUM (both ON, 2026-12-23, Luke: "Yes, both"; `cyclical/opening-inside.ts` `OPENING_INSIDE.on`, `darkmatter.ts` `COAST.on`; check-omega-opening-inside): who was inside a galaxy at its end and has not touched the map since is taken at the turn into the galaxy that
  lights first where the hole that took it stood (or where it stood itself, if the edge of the dark took it), sees the opening rush out past, and waits there for its first light. Before the fog has cleared (4:58) nothing of a galaxy is drawn for anybody inside one (`galaxyThere`); then its gas comes up over 7 s, and no crash is marked in it before it lights. On the map the opening's colours glide on instead of stopping dead. Until it lights the corner says only that there is no galaxy yet, and the place. On the laptop at DOT 5 at most 11.4 ms.
  SHOW AND TRUE (2026-12-23, Luke: yes to the plan; `backdrops/show-view.ts`, `cyclical/show-words.ts`, `sky-temperature.ts`, `real-words.ts`): [ SHOW ] in OMEGA's corner or S sets the sky out for a room (windows out of sight, the act's
  name very large, the corner's few facts), ESC or S brings all back; the corner says the sky's temperature and, till the first suns, NOT TO SCALE; [ WHAT IS REAL ] says what is computed, chosen and drawn. No switch.
  INSIDE A STORM (on `main` and ON, 2026-12-23, Luke of its film: "looks good so far"; `INSIDE.on`, `starfieldplus/inside.ts`, `veil.ts`; on the laptop at DOT 5 the middle second 15.0 ms off and on over water, 8.0 / 8.9 over a giant; the first flash on a fresh page 22.4): dark and close in it, its eye, its lightning.
  Check: `check-omega-inside-storm`; ridden on the built page: `Temp/ride-storm.cjs`.
  PAUSE HOLDS THE VIEW AND THE SPARKLE TOO (2026-12-23): the slow slide over the ground and the slow turn round a star or a world come softly to rest (`timeStands`,
  `starfieldplus/state.ts`); a hand still moves it, and free flight goes on. Check: `check-omega-pause-view`. Still moving: two near wisps (known law).
  SANDBOX FAULTS (2026-12-22, branch `claude/sandbox-faults`): PAUSE holds a galaxy's bodies still at every speed of your own
  clock (`heldShare` in `sandbox.ts`; your own flight and the twinkle go on); the EDIT card's RESET brings a white dwarf back a
  dwarf, no heavier than it was; a crash's countdown gives the time on your own clock at every speed, and stands when paused.
  Check `check-sandbox-faults` (`--plants`), drive `scripts/drive-sandbox-pause.cjs`.
  OMEGA SETTINGS (live efc1f339, 2026-12-12): CYCLICAL OMEGA's settings window is its own (1250 x 570, no scrolling at 1366 x 768 or 1920 x 1080):
  a top bar (THEME, YOUR SETTINGS DEFAULT / SAVE / [ v ], PARTY, MORPH, SANDBOX / PHOTO / GHOST), three columns by where a
  setting works, a help strip along the foot. SAVE keeps every setting as "SETTING (n)" in a random dye (up to 8; pencil ✎ renames, recolours, deletes) in the
  account row as `_saved`, no database change (`cyclical/saved-settings.ts`, `OmegaSaved.tsx`). ONE LOOK (2026-12-12, Luke: one default, not two): OMEGA has ONE default, UNSEEN's (DETAIL HIGH, DOT SIZE 4, COLOURS MIX), frozen as `OMEGA_DEFAULT` in
  `cyclical/looks.ts` and equal to the def's defaults; CLASSIC and the look keys are gone, and a saved list written before it still loads with exactly the values
  it had (`OMEGA_OLD_SAVED_BASE`, the `_sb` stamp in `store.ts`; no database change). THEME is no look's or default's: one preference, APPLY THEME TO BACKDROPS
  (PREFERENCES, directly above the themes, on as it comes, synced as `backdropTheme`, `lib/backdrops/theme-pref.ts`), is what every background's [ THEME ] reads
  and turns; RESET never changes it. A black hole bends the sky UNSEEN's way at every DOT SIZE (the lens sizes scale to GRID 4's, `lensing.ts` `unit`).
  Rows live in `cyclical/settings-sheet.ts`: a new def knob needs a row there and a value in `OMEGA_DEFAULT` (`check-omega-looks`).
  OMEGA-STRUCTURE (2026-12-11): the web's galaxies have kinds, sizes and places (spirals, giants, dwarfs, lone islands; `places.ts`,
  `structure.ts`, `layout.ts`), the cosmos zooms to 48 with each galaxy's shape showing, and `[ TO THE HEART ]` flies to a galaxy's giant hole.
  The dive (349dc3ed, 2026-12-11): on the laptop alone no frame from resting on a dot to inside is over 33 ms but the odd one at 36
  (`Temp/cyclical/dive-hitch.cjs`). A galaxy its black hole has taken can't be rolled into: the pointer is on the hole, so the wheel takes a
  live galaxy within reach or does nothing; one taken in mid-dive or while you are inside carries on, and the wheel rolls back out
  (`scripts/drive-omega-swallowed.cjs`, a mock drive).
  FATED CRASHES (CROWD ONE, live 3082ddc1 in 818eeeb, 2026-12-12; `I:\DEBASER\sessions\thinkers\OMEGA-STRUCTURE\FATED-CRASHES.md`):
  every galaxy has a seeded list of fated events, the same for every reader: comets that strike, moons that sink, now and then a
  world lost into its sun (HOME every kind). A red mark shows each one coming; a click on it flies there; a plain press takes a
  comet (its card reads COMET) and stops it, and the camera stays on it. `cyclical/fated*.ts`; checks `check-omega-fated*`.
  MAP MARKS (same push): HOME's two dotted rings carry the word HOME; a galaxy you have been in wears four faint corner ticks, not a
  ring; N2's pointed-at bracket is longer and brighter (`map-marks.ts`, `map-words.ts`; `check-cyclical-map-rings`, `-map-go`).
  MOON HOLD (same push): a planet taken off its rails keeps its own moons, and they are still held after a save and reload
  (`moon-links.ts`; `check-cyclical-moon-weight`).
  LIVING SKY (Luke, 2026-12-11; live 1de83442, 2026-12-12): inside an OMEGA galaxy the clouds, suns and far stars come from the place, not from
  sliders: clouds where the gas is, thinner as a galaxy ages, near wisps you fly through, novas light the gas, a wake in it. No NEBULAE setting.
  A cloud stays where it is and keeps its size and shape as you roll in to a star (NEBULA BODY LIVE, 2026-12-23): it fades evenly by night
  (`NIGHT_KEEPS`), with no hollow and no ring round the star. Check: `check-omega-cloud-stays`. Paused, two near wisps still move (`wisps.ts`).
  One SKY dial (SPARSE to RICH) thins or thickens clouds, wisps, suns and far stars; no FAR STARS or STAR SYSTEMS setting (saved values kept, unused).
  Clouds and wisps fade in and out, none pop (live 04b2243, 2026-12-13; `scripts/drive-omega-sky.cjs` flies and counts it).
  THE NIGHT SKY (Luke, 2026-12-22: "Yes, put it live (Recommended)"): as you roll in on a star or a world everything far is drawn farther off the same way, the more the
  farther it is (20 times at 240 units, 1,000 at most), so close up you stand under dark space with a faint field of stars and small far galaxies; a system near a giant hole still
  sees it (distance alone decides); rolling out gives the first picture back. The empty sky's darkness follows the universe's hour. `starfieldplus/faraway.ts` (`AWAY.on` is the one
  switch), `starfieldplus/nightsky.ts`. STARFIELDPLUS untouched. Check: `check-omega-nightsky` (13 claims, 16 plants). Clouds close up are the NEBULAE lane's.
  NEAR SKY (Luke, 2026-12-22, at a planet: "this close to a planet that the outer universe shouldnt be so visible or look so close?"): close to a star or a world another galaxy is a
  faint smudge of 7 cells at the most with no arms, at every hour and in every state; none is left once a universe has drawn in, nor for who stays in an old galaxy when the next begins
  (its hour is past its cycle's end); a giant hole's plumes draw off with it. `SMALL` in `nightsky.ts`, `away` in `jets.ts`. Check: `check-omega-near-sky` (9 states, 6 plants); a real
  page through the turn: `Temp/NIGHT-SKY/turn-drive.cjs`.
  THREE MORE FOR THE SKY (2026-12-22): light only adds, so nothing but a hole, a night side or dust in front of light is darker than the theme's page (`starfieldplus/on-page.ts`,
  `check-omega-never-darker`, every theme); in a night sky an old galaxy's hole is no larger than when it was young (`holeOff`, `faraway.ts`); and that sky follows the map: its far
  galaxies are the web's own neighbours, in their places and inks, as many as are alight at that hour, with specks painted in behind (`cyclical/nightmap.ts`, `check-omega-sky-map`).
  The heart draws it in (2026-12-18): near wisps within three gulfs of a galaxy's giant heart stream round it and fall in (`heartveil.ts`), gas round suns that have died
  (`deadshells.ts`), far stars shimmer through the gas on their ray (`twinkle.ts`). SPACE SOUND (Luke, 2026-12-13, "Separate knob, off"): a LOOK knob, 0 as it comes;
  a low wash in gas clouds and a faint hiss in the gaps (`placesound.ts`, `spacesound.ts`, `SkySound.tsx`); planet wind is separate, space is silent unless it is on.
  Not wired, on purpose: `cyclical/gasdraw.ts` (a gas-rich galaxy's web dot bluer from afar). Measured by CYCLICAL 2026-12-19 (`Temp/cyclical/g1on/probe-gas.cjs`):
  a spiral with gas is already drawn blue, so it would show on about 4 in 10 spirals near f 0.30 and none at f 0.15, 0.45, 0.60 or 0.75, for about 20 s of background work a cycle.
  OUT BEFORE THE END (Luke's pick, 2026-12-22, `cyclical/way-out.ts`, check-omega-way-out): nobody is inside a galaxy that is gone. When its hole takes
  it the picture goes dark (2 s), stays dark (2 s), and you are on the web over that hole, whose hover says HOLDS YOUR SPIRAL. A saved scene of one gone
  opens there too. The cycle's end is seen whole: a view left over a hole draws out to the whole web by minute 55. In a galaxy with no suns yet no star, shooting star or flare is drawn (check-omega-unlit-dark).
  THE DRAWING IN (Luke, 2026-12-23, of its film: "new one looks good"; `cyclical/drawing-in.ts`, ON, first cycle `DRAWN.from` 456, counted from 5 December by each viewer's own CYCLE: at 60 minutes from 00:00 UTC on 24 December, at any shorter length at once; `rim-look.ts`;
  check-omega-drawing-in, check-omega-drawn-fates): after the turn one dark spreads from the heaviest hole with a soft, uneven edge. What it is coming for dims, thins and is
  drawn out along it; a hole it reaches goes. Only what a hole takes falls in. Counts: `docs/lanes/drawing-in-fates/`. The corner says no place and no way in from the last galaxy's end to the next cycle (`readout.ts` `webWords`).
  THE BLACK ENDING (Luke, 2026-12-23: the holes stay gone, the crunch stays; `rim-look.ts` `leftAt`, `ENDS.rise`; check-omega-black-ending): the heaviest hole fades last, and
  from 51:00 nothing is on the screen (`POINT B: ONE HORIZON HOLDS EVERYTHING`). From 55:48 the crunch's own lights come up out of the black, few at first; from 58:41 the crunch and the opening are as they were.
  THE LONG RED GLOW (Luke, 2026-12-22: "Yes, build it"): no galaxy goes dark by itself, a hole takes it. Its age comes from its gas and three sorts of star
  (`cyclical/fate.ts` `GLOW`, `ageOf`): blue while there is gas (2.4 burn times), then gold, then a red glow to the end; the label says RED GLOW where it said
  SPENT. One age at every zoom: stay inside and it grows old round you at the universe's own moment (`dive.ts` `rephase`, four small steps a second), and is
  taken when its hole takes it. HOME goes like any other ("It goes like any other"): its hover says its stage and when it is taken, and the web's several ways
  into it share one list of crashes, dealt by its own dot (`fated-hookup.ts`). Two galaxies that meet light blue suns from the gas they have left
  (`last-blue.ts`), worked out from the first picture of the web with no hover. Left to CAUSES: the hole seen coming from inside, suns with lives of their own.
  Checks: `check-omega-red-glow` (ten plants), `check-cyclical-fate`; drive: `drive-omega-red-glow`.
  ONE LIFE (K1, 2026-12-22): a galaxy has one life at LOW, MEDIUM and HIGH, its patch's (`rails.ts` `patchRailsOf`), read by the web's dots, the words and the
  inside alike, HOME's six patches as one; its age goes in whole steps from its first light (`dive.ts` `steppedAge`), so whoever is in it sees the same suns,
  whenever they came. Its fated crashes now run its whole life, until a hole takes it (they stopped after its first burn time): the list is longer and its moments
  are others than before 2026-12-22, and it is the same for everyone. Check: `check-omega-one-life` (eleven plants).
  THE DRAG (Luke, 2026-12-11): a press and drag on the bare web moves the whole universe, at any zoom, with no edge; it glides on a little
  when let go; rolled all the way out it stays where you dragged it, ESC is home (`dragCyclical` in `sim.ts`; `scripts/drive-omega-drag.cjs`, a mock drive).
  OFF or not wired: comets' tails (not built until Luke says), TERRAIN on STARFIELDPLUS itself (`TERRAIN.on`), the
  graphics-card gravity, `bake-client.ts`.
  SLOW DAYS (STARFIELD, 9111249c, 2026-12-11): rolling down to a planet, time slows with no step until sunrise to sunrise takes about
  ten minutes as low as you go (`slowing` in `sim.ts`, on `timeEase`), the scale line says the true rate, and you land by day.
  HEART (STARFIELD, 2026-12-11, 4d5099af live 05:27Z): a galaxy's giant black hole (part 8 gives galaxies one) is drawn from
  anywhere in its galaxy: one bright cell in a warm glow, then a black disc, a bright rim, nested dotted rings, the sky bent
  round it (`starfieldplus/heart.ts`, `bendRim`). STARFIELDPLUS has none. Check: `check-starfieldplus-heart`.
  GRAND (STARFIELD, 2026-12-11): come near that hole and it takes over the screen (`starfieldplus/grand.ts`): a black disc up to wider
  than the screen, the whole sky bent round it, matter wheeling in a disc over, under and behind it, no light or rim of its own; at the
  last stop the burning edge still curves across. The eye adjusts smoothly, full again in 0.4 s (`zoomfx.ts`). STARFIELDPLUS has none.
  It is surrounded (`starfieldplus/around.ts`): stars and gas right up round it, streams winding in, suns pulled apart, and close
  in the sky's stars packed into arcs at the dark's edge. Where pictures take over 10 ms it sheds its own detail, a little at a time.
  Check: `check-starfieldplus-grand`. On the gaming PC a frame at the heart is 17 ms in the middle, 27 at the 95th (db017243); part
  way out 17 / 19 with every lane's work in. OMEGA's afterglow is kept in a third of the memory (the same to a step).
  GRAND part 6, a planet's ground under it (TERRAIN, d17b9273, live 2026-12-11): from orbit a lit line of air along the edge, brightest
  toward the sun; a cold world's far land fades into its own air colour; at night near a heart, slopes facing it catch its light and
  their backs go dark; moons close up have a face. Check: `check-starfield-ground` (34 claims). Ground frames 17 ms on the gaming PC.
  The suns' glow at the heart (TERRAIN, 22941298, live 2026-12-11): a crowded row of planet dots no longer leaves dark streaks in the
  glow (it kept only six spans a row and ran the rest together), so the heart's gold no longer steps at the wave's start; the glow is
  a fifth cheaper at the heart (SERVER, 3.5 to 2.8 ms) and is about 2.5 of a heart frame's 22 ms. Check: `check-omega-suns` (88 claims).
  SURFACE SKY (TERRAIN, 1d6d70f, live 2026-12-12; Luke: "Thin to thick", "Dithered curtains", the night "all of the variation"):
  from the ground a sky with air covers space by its own brightness (`terrain/skycover.ts`): by day only bright bodies show through
  (a big moon, faint), at twilight a dusk glow holds, at night the stars thin toward the horizon under deep air and the night takes
  light and colour from a big moon or a heart; dithered aurora curtains at high latitudes by night; each world's air its own depth
  (thin icy and dusty, deep sea and volcanic). Airless worlds as before. About +0.35 ms a ground frame. Checks: `check-starfield-terrain`
  (COVER, NIGHT, AURORA, AIRLESS), `check-starfield-ground`; descent's "bends the sky" claim runs with it off. Pictures:
  `I:\DEBASER\sessions\handovers\surface-sky-*.png`. Not built: a ring arc across the sky, a true eclipse.
  FLIGHTS (STARFIELD, GRAND.md part 7): in OMEGA a click flies by distance (to another system 4 s and up to 9, within one 2.5 to 4);
  any roll of the wheel or drag ends a flight where it is, still following what it flew to (fab76175, live 2026-12-11). A steady
  roll out (notches more than 0.08 s apart) steps out planet, sun, galaxy, a notch's pause at each; a flick still stops at the far
  zoom; stepping out from a planet keeps its sun where it is drawn and slides it back under the pointer as the roll goes out
  (DIVE.md rule 2; CYCLICAL's meter, FOLLOW 130 to 0 on the film). Check: `check-starfieldplus-omega` (sections 10, 11).
  TURNS (STARFIELD, f7c7e781, live 2026-12-12; Luke's "3 in 10 odd (Recommended)", thinkers/OMEGA-STRUCTURE/TURNS-AND-CRASHES.md):
  every planet turns at its own rate and way round about an axis fixed among the stars (`starfieldplus/turns.ts`); 3 worlds in 10
  lean 30-60 degrees, lie on their side, turn backwards and slowly, or (rocky, inner) keep one face to their sun, with weather to
  match (a side world's polar-winter night dry, a slow turner stormier); the five hand-set systems untouched; rings follow the
  equator; EDIT's SPIN (under 0: backwards) and AXIS rows show live; the floor's day is 600 s x clamp(its day / its kind's middle,
  0.5, 2.5), 5 to 25 minutes. Half-done: T3 moons (moons still turn as before), T4 the kind's words on EDIT's card, T6's season and
  bearing proofs. Check: `check-starfieldplus-turns` (26 claims, 5 plants).
  TURNS T6 ON THE GROUND (TERRAIN, d98e6e9, live 2026-12-12): the weather's sun is the drawn sun (climate.ts sunOf reads turns.ts's
  frame: its day, its way round, its season), so the dawn and afternoon cloud sit on the right side; the floor's day proved in
  OMEGA (41 s and 123 s days take 350 s and 1055 s). Check: `check-starfield-turns-ground` (12 claims, 4 plants).
  TURNS T5 EDIT LIVE (TERRAIN's half, 2026-12-12): half a second after SPIN or AXIS is let go the globe's climate and biomes are
  made again in the baker's slices (the ice caps and wind belts move; RESET gives back the very world), the weather's belts follow
  the live turning, and an AXIS drag is never drawn from a set taken at rest. Check: `check-starfield-turns-edit` (15 claims, 5 plants).
  THE HUE RULE (TERRAIN P4, a6aaaaf, live 2026-12-13; Luke: "some that are fully hued some gardually some not", "By age, air
  and water"): an OMEGA world's land is fully its own colour, graded from natural into it, or natural, by its age, air and water
  (`terrain/hue.ts`); it reads as one colour from orbit and close up, and under the haze inside its air it keeps its own hue.
  ROUND EIGHT'S GROUND (TERRAIN, code c44dccae; ON 2026-12-19: `R8.on` true in `terrain/finish.ts`, flipped in its own push after Luke's D17 answer "Switch it on"; shipped OFF
  2026-12-18 until then): the ground is cut in flat-plane facets with finer detail planes inside them and brushes by world kind (crags, mesas, canyons,
  craters). Luke saw and approved it on a temperate world and on a desert mesa field at 1.03 / 1.01, one sun; he has not seen ice, airless, volcanic, ocean or metal
  under it, a desert close-up or a low sun (pictures for him: I:\DEBASER\sessions\handovers\r8-kinds.png, r8-rivers-choice.png, r8-two-changes.png). A world keeps
  the switch it was made with. WHY THE RIVERS MOVE: round eight rescales the hills and ranges (`scaleEight`, applied in planet.ts after the sea level is set: hills
  1.67x broader and 1.5x taller, ranges 0.65x as tall with ridges 1.4x finer: the round-four scale-up Luke asked for), so the rivers, which run down the ground, run
  elsewhere; the river map reading the finished ground is not the cause. Measured on a temperate, an ice and a desert world (Temp/zz-keep.txt): of today's river cells
  (flow 5 or more) round eight keeps 27 / 24 / 7%; keeping today's hills (`R8.rescale` false, shipped true) keeps 98% and the coasts 100%, and loses the bigger look.
  'No coast, biome edge or river changes place' was THINK OMEGA-STRUCTURE's promise (TERRAIN-LOOK.md:191-193), not Luke's. Water above its tile's middle height:
  today 48 / 33 / 36%, round eight 29 / 41 / 27%. Frame cost on against off, gaming PC alone, moving camera: range 1.01 7.7 -> 10.8 ms (1.41x), range 1.004 1.10x,
  valley 1.004 1.20x, valley 1.1 0.97x (D10: kept); about 3 ms is the gaming PC's figure and a weak 1366x768 laptop is unmeasured against Luke's "at most 4ms more per
  frame" (SPEC-starfield-descent.md:32). Measured alone (frame ms, moving camera, R8 off then on): gaming PC range 1.01 7.9->11.0 (+3.1), range 1.004 9.5->10.2 (+0.7), valley 1.004 10.7->11.8 (+1.1), valley 1.1 6.1->6.0 (0); SERVER range 1.01 9.6->13.1 (+3.5), range 1.004 10.9->12.2 (+1.3), valley 1.004 12.1->13.8 (+1.7), valley 1.1 7.4->7.1 (0); the dearest view (range at 1.01) is about +3.1 / +3.5 ms, inside the 4 ms. Coasts: ocean-world islands sink under R8's rescale (land stays land 76/66/80% on three ocean worlds, volcanic 98%, temperate 79-88%; metal and airless have no sea): a line for D17. Luke was told of the cost (about 3 ms a frame more at the closest views) when he answered; THE STEP-DOWN FOR SLOW MACHINES (`R8.step` true in `terrain/finish.ts`; globe.ts `crispStep`, fed by `state.gov.ground` in `skydial.ts`, `GROUND_GOVERN`): the +3 ms is the crisp band (cell-by-cell rock, snow, land) drawn from camera height 0.045 up; the sky's own governor, counting only while the ground camera is inside that band, steps the ground down when a picture takes over 22 ms for 0.4 s and back up under 15 ms for 4 s: step 1 = today's narrower band (saves 2.4 ms at range 1.01, nothing in the valley), step 2 = no crisp band (saves 2.9 / 3.3 / 3.9 ms at range 1.01 / 1.004 / valley 1.004, a greener, lighter, softer-edged ground). 22 and not lower because the gaming PC at 1920x1080 measured 17.5 to 19 ms a picture over the ground with round eight on: it does not step; a machine steps when it is about 1.2x as slow (+3.5 ms, inside Luke's 4 ms). A stepped ground keeps the full one's INKS (coordinator-1218 saw the snow go lime and the shore green at step 2: the hue rule's hued half was used where the cells' own colours were left out; `plainInk` in globe.ts now keeps the biome's own colours, as the cells do; the close ground has always been drawn in the biome's own colours, the hued half only shows farther out). The ground steps down only when its own draw is at least 0.4 of the picture's time (a picture slow because of a build beside it or the sky gains nothing from a plainer ground: `GROUND_GOVERN.share`, the page times the terrain draw alone). Check `check-terrain-r8-step` (16 plants, SHARE, INKS: block-mean chromaticity within 0.012 of step 0 at four fixed views); pictures I:\DEBASER\sessions\handovers\r8-step-2.png and r8-step-what-he-sees.png; picture I:\DEBASER\sessions\handovers\r8-step-down.png. Landing: with a second or more in the sky first the ground looks complete about 0.75 s after the
  jump to it; landing straight onto the ground with no time in the sky takes 1.2 to 1.6 s on a first visit (cold) and about 1.0 s once the helpers are up.
  Under round eight: no river or stream is drawn on bare rock, nor on snow and ice but on an ice world (frozen streams on temperate snow showed as dotted flecks);
  dunes are lit fully (the recommended answer to D17's follow-up, which Luke has not answered separately; they were 15% in the judged sheet). `check-starfield-terrain`, `check-starfield-ground` and `check-terrain-subrivers` judge
  TODAY's noise ground and pin R8 off; run with R8_ON=1 the first two show ten reds and subrivers one, each named in its pin comment (SAME, RELIEF, CRISP and the ground
  colours and side light are by design; GLOBE, STREAMS, the stream density and the side light are carried by r8-look's COAST, RIVERS, DENSITY and SLOPES; GLINT is the far
  sea at that frame's horizon, I:\DEBASER\sessions\handovers\r8-glint-frame.png). Round eight is proved by `check-terrain-bake2` (every tile and frame bit for bit) and
  `check-terrain-r8-look` (AIMED, SHIPPED, RIVERS, DENSITY, COAST, STEEP, KEEPS, SLOPES; ten plants, each saved to Temp/r8look-plants.txt by `--plants`). Not proved:
  the rule that no water is drawn on bare rock (over nine worlds the river map never meets a bare-rock cell: `info ROCK`). Spec: SPEC-starfield-terrain.md.
  BAKE2 (TERRAIN, live 9c629b4c, 2026-12-18): a planet's ground is baked by two helper threads beside the sky (`terrain/bake-thread.ts`, wired by
  `bake-boot.ts` and one guarded line in `backdrop.worker.ts`); the picture is the same to the bit (check-terrain-bake2: sha1 of every tile and
  frame), so today's ground fills in faster even with R8 off. No Worker or an error: the page bakes alone as before. Helpers end 2.5 s after the
  terrain is left or settles (browser: 3 workers to 1 within ~1 s of leaving, back to 3 on return). Step 2a (2514f768) sends a child in the frame its parent lands: looks-complete
  warm 1.03 s, cold 1.7 s from nothing (Node emulation; 10.7 s on one thread); the rest is the helpers' own bake work.
  Known reds not from it: starfieldplus-grand, -nebulae, -portrait (same on main's terrain code). The portrait, nebulae and portrait-kit checks
  belong to STARFIELD now (2026-12-19; its word to the integrator).
  THE GIANT HOLE'S ZOOM (STARFIELD, 027c8fc1; Luke, 2026-12-11: "in a single zoom it goes from one to the other"): close to a
  galaxy's giant hole the wheel goes in and out alike, its notch growing smoothly from the heart's slow one to the sky's by 3x
  ARRIVE_AT (`heartStep`, sim.ts and cyclical/road.ts), and the close-in look (streaks, twice the matter) comes over 6 to 14
  radii, never in one notch: no notch to 100 radii changes the picture by more than 1.4x. Left: the hand-over to the heart's
  knot at 110 to 190 radii (2.3x a notch, portrait.ts; after grand-land-2). Check: `check-starfieldplus-grand` section 8.
  SCALE RETAINED (STARFIELD, 87082556 + 8b3f8aec live 2026-12-12; Luke: "i need the scale to be entirely retained"): in a
  galaxy with no sun lit yet the giant hole's knot and its GRAND look fade as the view rises, as a lit galaxy's do (A); rolling
  out from a planet the view no longer snaps round (it turned 70 degrees in a frame; now under 10: cyclical/road.ts turnCamera,
  with CYCLICAL's OK) (B); a flight to a planet goes round its sun as the flight to the heart does round the hole, and no body
  on the screen comes nearer by more than 1.2x a frame (it threw the camera 11 units and 34 degrees in a frame, the sun 34 to
  367 cells; flights keep their time) (C). Check: `check-omega-scale-retained` (the walk in and out, then three flights to
  planets of other systems).
  M1's first fix (STARFIELD, 90b91246 live 2026-12-13 in c8d65de1): in OMEGA a flight's view turns at most 6 degrees a frame
  (it turned 89 to 97 degrees in a frame passing the planet flown to close by, sideways) and eases on after arrival till caught
  up; the path and the flight's time are as they were. The check now flies the 15 nearest systems with planets (the old code: 5
  breaks; the fix: none of turning).
  SCALE M1 CLEAN MOVEMENT (STARFIELD, 53127298 live 2026-12-13 in ab8c7808; SCALE-STRETCH card 1): in OMEGA the zoom follows the
  wheel by one easing with no bounce (the 4% spring stays in plain STARFIELDPLUS) and moves at most 1.2x a frame however hard
  the wheel is flung; every flight's view, its first frame too, turns at most 2.4 degrees a frame (it turned up to 85 at once),
  from where the last visit itself looked (flown off from the ground, from the ground camera: it snapped 64.7 degrees;
  check-starfieldplus-omega claims it). With less motion asked for (env.still) both are there at once.
  `check-omega-scale-retained` has no KNOWN lines: claims 5 (no overshoot) and 6 (1.2x a frame), a fling of 8 rolls, every
  first frame held (most turn 2.52 degrees). Plants: the old code 34 breaks; the cap off 6.
  M3 `made` (STARFIELD, af7556b1 live in c8d65de1): bodies.ts keeps a re-dealt or swapped system's worlds' spin, metal, pattern
  and turn when CYCLICAL's sorts set Planet.made, StarSystem.made and .from (unset: every body as before). Check: check-omega-made.
  GALAXY MEANING M2 THE SEATS (ARMS, 37714a35 live 2026-12-13): a galaxy's layout puts a sun on every seat of its skeleton (fixed list places, `seats.ts`), charted by visiting, rogue holes by cause, knots on seats; LAYOUT_VERSION 5 (shared with V1/M3). Checks: check-omega-seats, check-structure, check-omega-layout. sortSystems (M3) is hooked up (buildSteps: universe, skeleton, seats, sortSystems, layout; HOME not sorted; check-omega-sorts-hookup, dive claim).
  GALAXY MEANING M4 THE CHART (TRUE COLOUR, hook-up 2026-12-18): `structure.ts` buildSteps makes each galaxy's chart (`chart.ts`: trunks, lanes, traces, tiers, routes) from its layout and skeleton, a piece of its own after the variety, carried as `Structure.chart`; nothing draws it (`CHART.on` false; M5 draws). Gate answers (GRAND ARMS, 2026-12-12): a dwarf wholly uncharted is fine, crossing is judged for spirals and dwarfs only, every PLACE reaches an anchor after traces. Checks: check-omega-chart (hand-made and stub layouts), check-omega-chart-hookup (20 dealt galaxies and HOME); plants Temp/cyclical/mutate-chart.cjs, mutate-chart-hookup.cjs.
  GALAXY MEANING M8a THE WORDS (CYCLICAL, 2026-12-18): the chart in words, shown only while `CHART.on` (off as shipped: every word as before). A sun's hover reads `ORRO-7 · DIM SUN · 1 WORLD · 2 LANES AWAY · 6,400 LY` (lanes away from the visited sun over the whole chart, whatever the dial shows), `KESH · ANCHOR ...`, `HUB`, OFF THE LANES for an outlier or remote sun, `UNCHARTED SUN · NO LANE`, and only `UNCHARTED SUN` while you stand in the uncharted part; the corner's GALAXY line adds `171 CHARTED SUNS OF 200 BILLION · 7 ANCHORS` (the charted suns on show: it follows the sky dial, R12), its SYSTEM line `ON THE LEAD ARM'S TRUNK · 3 LANES TO KESH`, `OFF THE LANES · NEAREST LANE 4,100 LY` or `UNCHARTED · NO FIX`. `cyclical/chart-words.ts` (from the chart), `chart-lines.ts` (every word in one block, `CHART_WORDS`, for Luke to judge at M5a part 2; the corner's, for the page), wired in `dive.ts` `probeGalaxy` and `chartReadings`, said by `readout.ts` `whereLine`. Checks: check-cyclical-chart-words (a chart by hand, word for word; real galaxies dived into, off and on), check-cyclical-readout; plants Temp/cyclical/m8a/mutate-m8a.cjs.
  GALAXY MEANING M0 THE SHEET (TRUE COLOUR, 2026-12-18): `node scripts/omega-chart-sheet.cjs [out.png]` draws nine galaxies (HOME, four spirals, two giants, two dwarfs) from above as dot maps: suns by sort, trunks, lanes, traces, anchors ringed, the uncharted part hatched, REMOTE and OUTLIER suns ringed, beside each the skeleton in the universe map's oval at 64 and 28 cells; a table of REMOTE / OUTLIER counts at `LANES.trace` 900 to 1400 on top. No browser (sharp renders an SVG); reads the real build (structure.ts) so it cannot drift. Sheet: `I:\DEBASER\sessions\handovers\galaxy-meaning-m0-sheet.png`. Seen on it: giants are mostly OUTLIER (116 to 135 of 320), HOME REMOTE 22.
  UV3a THE HOLE'S STATES (ARMS): a great hole is QUIET, FEEDING or BLAZING from what it took in the last 1% of the cycle (same for every visitor; none before f 0.25; all quiet from POINT B). Feeding: a thin tilted ring of fine grains in the meal's colour, brighter on the near side; blazing: hotter ring, dithered glare, two knotted jets 3-6 discs long square to the ring. Hover: `FEEDING · EATING 4 GALAXIES · NEXT IN 1 SEC`. Code: cyclical/hole-look.ts, drawn after drawHole in sim.ts (a quiet hole is dot for dot as before). Check: check-hole-look + plants (Temp/OMEGA-ISLANDS/mutate-hole-look.cjs).
  UV3b THE WEB ANSWERS (ARMS, live 2026-12-13 in fb1f1f0): a blazing hole blows two bubbles in the goo web along its jets: an irregular cone (up to 12 discs, never over half the screen), a wall of swept-up goo one tone denser leaning toward the meal and broken where the web is thin, the inside the web thinned (stars and matter untouched), fading over 8 windows after the blaze until it is gone (null before f 0.25 and from POINT B). Drawn at compose time in cyclical/hole-look.ts `drawBubbles` after `drawHole` (a hole with no bubble is dot for dot as before); about 4 ms a blazing frame at 400x400. Check: check-hole-bubbles + plants (Temp/OMEGA-ISLANDS/mutate-hole-bubbles.cjs). The web bending toward a feeding hole and its stream: built 2026-12-18 (next line). Reds seen at this push that are not UV3b (same without it): check-cyclical (horizon pin), check-omega-unlit-gas (groove), check-cyclical-dive timing, starfieldplus-grand.
  TRUE DISTANCES ON and THE FOLLOW (live 2026-12-19 in f3dbc642, SEE-IT TRAIN ONE): inside an OMEGA galaxy the stars stand at their
  true distances (STARFIELD's switch, `gearStars(true)` in `starfieldplus/stretch.ts`, STARS 211; plain STARFIELDPLUS never reads it).
  THE FOLLOW (CYCLICAL; `followed`/`follow` in `cyclical/sim.ts`): on the web a galaxy rolled in on stays under a still pointer between
  rolls; a pointer moved, a drag, a key, PARALLEL or the view rolled all the way out lets go from where it is. With no pointer it
  costs nothing. Checks: `check-cyclical-spread` (claim 12 and the follow's own), `check-omega-dive-film`, and in a real browser `Temp/cyclical/g1on/browser-follow.cjs` through run-mock-drive (green 2026-12-19: 4 of 4 galaxies still there after 20 s, gone once let go). The sky is remade every
  few PICTURES DRAWN, not by the clock: one moment drawn twice can differ by 20,000 cells, so a check that compares two pictures
  first needs two that agree (`crowdCells` in `check-cyclical-crowd-hookup`).
  A GALAXY'S LIGHT IS ONE SUM on the map, AND EACH GIANT AND DWARF ITS OWN (Luke's yes: 2026-12-25): from a round smudge to its own sky the light of a galaxy's cells, over its half squared, leads evenly down (`cyclical/one-light.ts`); while its own sky comes in the map's grains give what that has not yet (`dive.ts` `grainsLeft`); a galaxy smaller than the dither's step is one cell and never goes out. A giant is long the way its neighbours stand, hangs over to where more of them are, and shows for a while what it met this hour, in shells or a second heart (`cyclical/giants.ts` `giantOf`: whoever draws one can ask it; inside it is a round ball still); a dwarf lies in the very heaps its suns near by lie in (`grains.ts` `heapsOf`). Both are drawn sun by sun, each sun at a place of its own. An old giant keeps its dull red, a little short of its light. Check: `check-omega-one-light` (fifteen plants); tools: `Temp/ONE-LIGHT/`.
  EVERY GALAXY ON THE MAP IS WHAT IT IS BY ITSELF ALONE (2026-12-25): each large enough to read has its own grains, however many crowd round it and however fast the view goes. Till then only the 64 biggest had, past 60,000 cells the rest were flat discs, and a fast pan made ovals of all: in a thick knot (370 at once) one after another went back and forth, up to 18 times on one roll in (ordinary spots were steady). Grain patterns are made a few a picture (`stamps.ts` STAMPS.made); a halo is drawn only where it lies. Thick knots are some 10% darker for it, a galaxy's grains being fewer than its oval's. `check-cyclical-uv1a` stands on today's map with the grains taken out (its BASE was a file of 18 Dec), tells every claim, and its plants count only by a claim gone red. Tools: `Temp/GRAINS/` (flips, cost, knot, same).
  UV1a GALAXIES IN THEIR OWN GRAINS, the stamp (GRAND ARMS-2 built it, CYCLICAL wired it, 2026-12-18, LIVE): zoomed into the web, the nearer galaxies are drawn in their own grains (a spiral's arms, an elliptical's swarm, a dwarf's faint cloud) in place of a plain oval. `cyclical/stamps.ts` is CYCLICAL's from now on (GRAND ARMS-2 archived); CYCLICAL's one change to it is additive: `stampAt(..., part = 1)` skips cells by a stable grain, byte for byte the same at 1. The hook (sim.ts `crowdDraw`): the halo, then the stamp, then the core; at most 64 stamped (`STAMP_LOOK`), the busiest first, and a galaxy stamped last frame stays stamped while it is inside the top 72, so none blinks on and off as you pan (29 changes over a 120-frame roll, none twice). Cost on the busiest knot, alone on the PC: +0.11 to +0.32 ms a frame (worst frame 3.83 ms median, 6.36 at the 95th, against Luke's 17). Check `Temp/check-cyclical-uv1a.cjs`, 23 claims, 17 plants (`Temp/cyclical/uv1a/mutate-uv1a.cjs`). Off check-structure's WAITING_WIRING. `makeStamp(look, kind, seed, cells, flat, tilt)` works a galaxy's shape into a tone map (at most 41 by 41, already tilted and flat, no colour): a spiral's own dealt arms (`armsOf`/`armAngle`: count, turn, bar, each arm's pitch, brightness and reach), core two steps older than the rim, young arm grains (shift -1) shown only as `young` rises; an elliptical a steep warm swarm of one colour; a dwarf faint with no core. `stampAt(pixels, w, h, cx, cy, stamp, cells, ink(tone, shift), young)` puts it down dithered through the LIVE ink (the stamp holds none); `stampable(look, cells, flat, {gliding, left})` says no for the plain oval's cases (edge-on under 0.3, under 4 cells, gliding, past the budget `costOf`); `makeCache()` keeps 600. Not here: spurs, the true stamp (UV2a), ragged/irregular and the form's changes (UV1d). Check: `Temp/check-stamps.cjs` + 13 plants (`Temp/OMEGA-ISLANDS/mutate-stamps.cjs`, `STAMPS_SRC`). Costs measured here: a 20-cell stamp makes in 0.25 to 0.45 ms (the card's 0.07 is for the common 6 to 12 cells), puts down in 0.02 to 0.05 ms. The hook is CYCLICAL's: ask `stampable` inside the SMUDGE.cells loop, read the oval's cells/flat/tilt from `shapeAt`'s own, ink through `inkOf`.
  UV3b web bend + GL10 stream (GRAND ARMS-2, live 2026-12-18 in 6ba71e80): two pure pieces hooked into `renderPane` by 7 lines in sim.ts. `web-bend.ts`: while a hole is taking things (takes in its 36 s window, none before dawn or from POINT B) the goo web's threads bend toward it and swirl a little (`bendWebToHoles` after the goo layer, goo only, reach half a frame, a ring of the disc plus 1 stays clear; about 0.7 to 1 ms a frame; no slow drift on purpose, it would crawl the dither). `stream-look.ts`: a galaxy in its last three minutes is a dotted stream in its own colour heated toward white that winds from it round the hole to its ring (stages 130/60/20 s of GALAXY-LIFE 4.3), up to 64 streams of the holes within 60 cells of the screen (the cap first took the soonest of the whole universe and drew nothing on the real view; the cull is the hole OR the galaxy on screen, because the stream grows in from the galaxy's end), HOME never torn, about 0.3 to 1.2 ms; parts of the spiral that cannot touch the screen are skipped (proven pixel-identical, `Temp/OMEGA-ISLANDS/same-stream-cull.cjs`). On the gaming PC alone check-cyclical's 6 ms frame bar reads 7.3 with the hook off and 8.6 to 9.6 with it on (bend about 1.3, streams about 1.0): red before the hook, so it is not the hook's alone; MOST 32 gained nothing. Switches: `BEND.on`, `STREAMS.on`. Checks: `Temp/check-web-bend.cjs` + 6 plants, `Temp/check-stream-look.cjs` + 9 plants (Temp/OMEGA-ISLANDS/mutate-*.cjs); strips `make-bend-stream-strip.cjs`, `look-pins.cjs`; `time-hook.cjs`. check-cyclical re-pinned after looking at the frames: horizon b76e13a9 (UV3b's bubbles; the red since 12-13 was theirs), then with the hook friction 7362938e and horizon 1c593f19; its "nothing else is drawn" rule allows stream grains and its theme rule compares empty/hole/goo and matter+other. Not built: the two-colour pair stream (the `pair` callback of drawStreams waits for GL5), the lean oval, suns leaving outside-in, the BEING WRITTEN DOWN hover words.
  THE BAND (OMEGA, Luke 2026-12-13 "Fix it, no band"; live a541c20a): the widest view's blue threads are laid from a whole copy of the goo field (the live one was rebuilt into the buffer being read, which drew a thick band that stepped up), and each set glides into the next, nearest same-colour speck (`darkmatter.ts` copyField, pairLaid, drawTween). Check: `check-omega-thread-field` (the 20 busiest rows hold under 0.15 of the lit cells; plant: the live buffer reads 0.19). `check-omega-darkmatter` zoom 1 now allows 0.4 a frame (specks glide).
  C8 part 2 (STARFIELD, 99a37aef, live 2026-12-13 in 7276d12f): the unlit galaxy's gas clumps and heart gas (unlitgas.ts, heartgas.ts, sim.ts); check-omega-unlit-gas. At this push check-cyclical-dive, -moon-weight and starfieldplus-grand were red on main (C8p2 touches only starfieldplus).
  C8 part 1 (STARFIELD, 65f74b37 live 2026-12-13 in 912b8fc7): in OMEGA a galaxy whose suns are not lit yet is drawn with no
  suns or planets, only 5-cell clumps of dark gas, and its giant hole drawn at the heart's size (none before the heart forms).
  Checks: check-omega-unlit (a plant of the old drawing: 13 suns), check-omega-streaks (HOME keeps its suns, after CYCLICAL's
  bbea1bd homeDotOf: the nearest dot in a HOME patch; at HIGH the middle two columns tied and it went one
  patch west). check-starfieldplus-grand: 4 of 164 red on main before C8 too (ROLL 1, DISC held still, SURROUNDED, SPEED).
  M2 THE RULER AND THE WORDS (CYCLICAL, bbea1bd live 2026-12-13, SCALE-STRETCH sections 8-9): at a sun the place line reads
  NEAREST SUN n LY, then 3 SUNS WITHIN n LY where it is crowded or NOTHING WITHIN n LY where it is quiet (quiet.ts, the layout's
  own lonely). A dotted ruler down the right edge, behind the windows: a tick per factor of ten from 120,000 LY to 300 M, the
  six families on black tags, a marker at the view's width (in a system it reads in AU, so it steps down on arrival until G0).
  OMEGA GRAND part 4 hooked up in the same push: LIVING SKY's far galaxies and companions behind the web (deepfield.ts).
  Checks: check-cyclical-readout, check-cyclical-dive (its B1 RESET and V2 reds after V1 THE DEAL were the check's, fixed
  in b6b02ee7), drive-cyclical (its = DIVES AGAIN step is red on main too).
  V4a THE BRIEF ONES (CYCLICAL, 108fe96 live 2026-12-13, written and held, nothing seen yet): fated.ts deals PASS, CAUGHT
  and SPIKE into slots of the list (SCALE-STRETCH section 22) behind BRIEF.on = false until V4b (PASS, CAUGHT: CYCLICAL) and
  V4c (SPIKE: CROWD ONE) play them. Off, every list is main's old one to the bit. Check: check-omega-brief (17 claims, 11 plants).
  BRIEF is per kind since 88c1fb9 ({ pass, caught, spike }; one switched on never moves another's slots).
  V4c THE SPIKE (CROWD ONE, 6739c13 live 2026-12-13; BRIEF.spike on): about once a cycle a comet strikes a world's moon; it
  breaks into a swarm (ten or more moons on the aimed one, each lump at most half the moon's size), which falls, is thrown,
  merges or stays over the spike's minutes, ending 0-2 moons up, a faint ring 1 in 4; the hover says `10 MOONS · 8 OF THEM
  WRECKAGE · 9 MIN LEFT`. spike-play.ts; spikeMoonsNow (fated-hookup) for L1's halo. spikeOf now picks from a seeded order
  (a world taken at one DETAIL moves only that pick). Checks: check-cyclical-spike-play (293 claims, 18 plants), the fated
  ones; drive-omega-spike (one film through a spike). Not yet: V4b's belt stir, G3 places, the mark's 'swallowed' word.
  SECOND SUNS 4 to 7, THE NEW EVENING SKY (OMEGA; on `main` and ON, one switch: `EVENING.on`, `starfieldplus/terrain/sunair.ts`; Luke, 2026-12-24: "Yes to both"; the sky no longer brightens as a whole towards sunset, the haze throws its light forward; timed before that on the gaming PC, 384x216, scaled to the laptop, while the view moves: two low suns 16.3 / 23.4, many clouds 16.6 / 22.9, one sun 11.1 / 17.2, at most 5.4% slower than without): each sun's glow, streaks of haze, light in the clouds; since 7 a glow only where the air makes one (none in the open sky from 25 degrees up, so noon stays blue), and by night a slope has a lit side only from a moon that is up (`docs/lanes/second-suns/REPORT-7.md`). The evening's GROUND (`darkens`, `globe.ts`) hangs on `READ.on` alone: from 38 degrees of sun down it evens gentle slopes. Switched off, the sky is cell for cell
  the one there was (`check-terrain-evening-off`). A second sun low in the sky, the night's own light and the dusk sea need the new ground (`READ.on`) as well.
  V4b SECOND SUNS (on `main` 2026-12-22, the PASS and the CAUGHT sun switched OFF: `BRIEF` in `cyclical/fated.ts`; they wait for Luke; from 2027-01-02 `?passing=1` deals them for one tab, `passing-key.ts`). Also since 2027-01-02: `?why=1` a sun's card says why (`why.ts`, from THE BOOK and the branch of `sun-fate.ts` that decided); `?chart=1` the chart's lanes on GALAXY MAP and the M8a words. A
  PASS (3 minutes) or a CAUGHT sun (8 to 20; leaves, stays or sinks) is put on its system as one of its `companions` at its
  moment and taken off after (`wander-play.ts`, pure; `wanderStep` in fated-live). Always a red dwarf dimmer than its host; it
  pulls nothing; never inside its dealt width. Its brightening, glow and dotted orbit are laid over the picture by `drawFated`
  (the drawing itself has no way to dim a second sun). Press and hold one to stop it; its mark stays red and on it while it is
  there, and the flight from it keeps both suns in view. A gas giant is lit by both suns, each over its whole half (`litShare`); a
  world born with two suns lights its moons and its giant's ring by both; its rocky ground and sky do so only with the readable ground (`READ`, off). Check: check-omega-second-suns (46 plants); drive-omega-second-suns.
  GL1 WHERE YOU ARE (CYCLICAL, 88c1fb9 live 2026-12-13): inside a galaxy the corner label says where it stands on the web
  (`IN A KNOT OF 31 · NEAREST GALAXY 395 MILLION LY · PULLED HARD TOWARD A HOLE`; the hover too), read by patch from
  surroundings.ts, the same at every DETAIL; voids crowd first and thin from about minute 33. Check: check-omega-where (28
  claims, 5 plants). drive-cyclical dives by pressing = on; its dive steps are green on f3dbc642 (2026-12-19, `--dive-only`).
  L1 THE BEACONS (GRAND BODY, 7e570c62 live 2026-12-13, SCALE-STRETCH card 4): in OMEGA a world or moon under a cell is one
  cell in its own colour (never its dim night side, never under 55%), so nothing vanishes when small; a world too small to draw
  its moons shows them as cells round it (MOON HALO). BEACONS.on in starfieldplus/beacons.ts; STARFIELDPLUS untouched. The
  GLARE's numbers are written, not drawn: they wait on G0's stretch.ts. Check: check-starfieldplus-beacons (76 claims, 6 plants).
  THE SKY STRAIGHT OVERHEAD AS A SUN GOES DOWN, AND OZONE FROM LIFE (one switch: `HIGH_AIR.on`, `starfieldplus/terrain/overhead.ts`; on `main` and ON since 2026-12-25; Luke, 2026-12-25, of the picture: "Yes, put it live"): from a sun 25 degrees up down to 12 under, the sky overhead goes by the light that still
  reaches the high air (a table per world, by its air and its ozone), so it stays blue while the ground is in dusk; by day and by night not one cell is another. Each of two suns lights it for itself. The blue is ozone's, and ozone
  comes from life (`terrain/ozone.ts`: how much of a world lives, by its ground, times how far its galaxy's age has come): a dead world's dusk overhead is paler. Its place is taken by the ladder of life when that comes. Left out: light
  scattered twice (the last 4 degrees); under a red sun the high air should be a little less blue (with the new ground). Checks: check-terrain-overhead (9 plants), check-terrain-ozone (7 plants).
  GREY STREAKS (STARFIELD, 700bb980 live 2026-12-12, Luke's grey streaks and the rainbow dashes in body-editor-b1.png): in
  OMEGA a sun's or a dust speck's streak goes back along the camera's move, never its turn, so turning the view streaks
  nothing (49.9 cells before, 0 now) and moving still does. STARFIELDPLUS as it was. Check: `check-omega-streaks`.
  COLOURS MIX (STARFIELD; Luke, 2026-12-11: "also yes make colours mix the default"): OMEGA comes in MIX, its suns and planets as
  SKY has them and everything else (band, grains, nebulae, far stars, moments, sparks) as RAINBOW. MIX is OMEGA's alone: frozen
  STARFIELDPLUS's menu and PARTY never offer it.
  A COLOURS someone chose stays theirs (one who had picked RAINBOW, the old default, saved nothing and moves to MIX); THEME ON with
  a theme's inks still sets DYES. Check: `check-starfieldplus-omega` (section 12).
  MIX's RAINBOW SYSTEMS (TRUE COLOUR, d04c9019, live 2026-12-12; Luke: "one in 50 systems, rainbow and much more common inside
  black hole vaults"): in MIX one system in 50 keeps RAINBOW suns and planets (picked by its name and mass, `starfieldplus/mix.ts`),
  one in four in a galaxy inside one of dark matter's sealed vaults (`matterInVault`, darkmatter.ts; dive.ts only asks yes or no).
  Check: `check-cyclical-mix` (10 plants).
  SUNS (TERRAIN, 2026-12-11, Luke: "Yes, put them live (Recommended)"): in OMEGA a sun is a solid ball of marble, each its own
  (`starfieldplus/suns.ts`), and its colour blooms over its system and the sky round it (`starfieldplus/bloom.ts`). No flames.
  STARFIELDPLUS for visitors keeps its own. Check: `check-omega-suns`.
  Physics core pushes 1-4 are live and unwired (the GRAVITY lane, R1206-08, 2026-12-06, served in ce38771d, read ~19:40Z;
  SPEC-starfield-3 "Physics core (as built)").
  - `cyclical/nbody.ts`: leapfrog on a fixed 1/60 s step, merges that keep mass and momentum, an exact 2-minute rewind,
    the aim line, the `Gravity` shape. PORTABLE: it imports only STARFIELDPLUS's powers.
  - `cyclical/octree.ts`: Barnes-Hut past 1,024 bodies.
  - Proof: `node Temp/gravity/prove.cjs nbody|octree` (red, each planted bug caught, green); check
    `Temp/check-cyclical-nbody.cjs`.
  - 1,000 live bodies, physics only: SERVER (alone) at x1, median 4.2 ms and 95% 10.4 ms; the LAPTOP 4.2 ms a step.
  - About 1,000 live bodies at x1 is the CPU's ceiling in JavaScript. Real-time scale is the card path:
  - Push 3: `cyclical/gpu-gravity.ts`, the same shape on the graphics card (three's GPUComputationRenderer, readback
    exactly one frame late, CPU fallback with a reason). It is proved in Chrome on SwiftShader with
    `node Temp/gravity/prove.cjs gpu`: 512 bodies within 4e-4 of the CPU over 1,000 steps, merges, rewind bit for bit,
    edits, a context lost mid-frame.
  - On the gaming PC's RTX 3060 one card step a frame costs 0.50 ms at 512 bodies, 0.60 ms at 4,096 and 1.40 ms at
    16,384 (median; 4 of 60 reads late at 16,384), `Temp/gravity/bench-gpu.cjs`.
  - All three sit in check-structure's WAITING_WIRING until CYCLICAL's engine imports them.
  - Push 4, THE SERVER HELPS (D9(d)): `/api/omega/bake/<kind>/v<n>-<rest>` bakes seed fields once on SERVER. It keeps
    them 96 MB in memory and 512 MB on disk (`OMEGA_BAKE_DIR`, default the temp folder), and serves them for a year
    under versioned keys, at 60 a minute and 600 an hour per address.
    - `shared/bake-client.ts` (PORTABLE) takes the server's bytes or bakes in the page.
    - Only a stand-in kind so far: CYCLICAL's cycle field and atlas join when it sends them. `bake-client.ts` waits in
      WAITING_WIRING.
    - Proof: `node Temp/gravity/prove.cjs bake` (17 plants caught, the 80% gate pinned from both sides) and a real
      `next dev` drive (`Temp/gravity/drive-bake-route.cjs`).
- STARFIELDPLUS TERRAIN (R1206-09, `SPEC-starfield-terrain.md`, 8 pushes T1-T8): T1 THE WORLD AS DATA live
  (4a327038, 2026-12-06). T2 THE GLOBE on main, still behind `TERRAIN.on` (false): nothing on screen changes until hook
  H1 lands in sim.ts (asked of the STARFIELD lane through the coordinator). `terrain/globe.ts` draws the followed planet
  from tiles (`tiles.ts`, a cube-sphere quadtree baked 1.5 ms a frame, finer tiles dissolving in): relief light, biomes,
  ocean glint, the air's rim and sunset band (`atmosphere.ts`), night coasts and city lights, clouds. A ray every 1-3
  cells by the disc's size, the cells between blended. `node scripts/starfield-terrain.cjs --stages <s> <p>` prints each
  stage at day, sunset (edge-on), dusk (at a slant) and night. T3's first part, the line into night: a narrow warm band
  (a third as wide as T2's) dithered into night, fainter close in. T3b, biome contrast under the tint: dark maria on
  bright highlands on airless worlds, stronger greens, ochres and seas, the world's colour a lean (15%, was 24%). T3b2:
  the airless highlands textured again (crater rims and shadows read in sunlight) and the maria's shores ragged and
  dithered, not a straight cut. T3c, the camera and time as pure modules (nothing drawn through them yet): `terrain/time.ts`
  slows time near the ground (1 from 2.4 radii out, a day in ~10 minutes at the floor; CYCLICAL owns the readout) and
  `terrain/camera.ts` grabs the ground, springs every move, never locks at a pole. T3d: the globe drawn through that
  camera from any height, with the horizon and the air above it (`--low` prints 1.4 to 1.01 radii); without a camera
  every frame unchanged. T4: the sky from below (inside the air, from 1.1 radii down, a gradient paler at the horizon, warm toward a low sun, the stars kept at night), each kind's own air (desert butterscotch, volcanic sulphur, ice pale), dunes on the sand seas, valley fog at dawn and dusk. T5: rivers and lakes (`terrain/rivers.ts`, from an API run): rivers meander to the sea, lakes lie flat, valleys carved, frozen on ice worlds, baked in slices; close in the tributaries as thin lines reaching inland, green banks along rivers through dry ground. T5c: under 1.03 radii the ground stands up (`terrain/raycast.ts` from an API run, heights from the tiles with no LOD seam in `heights.ts`): ridges against the sky, hills hiding what is behind them, coasts matching orbit's; T7's first part (2026-12-11): the close-in frames from 14-20 ms to 6-9 ms on SERVER (the numbers against the ceilings: the SPEC's "T7 SPEED"), steep faces as banded rock, a grain on the rest, starlight on the night ground, the planet's clouds overhead under about 1.02 radii, small streams feeding the rivers close in; towns' lights by night as small clusters; rock and snow in crisp cells with a ragged snow line under about 1.008 radii, the far clouds broken into wisps; `TERRAIN.on` still off for visitors, the speed gate passed (coordinator-1211's ruling), so OMEGA's `features.terrain` is CYCLICAL's to turn on. `Temp/check-starfield-terrain.cjs` 552 claims, 86 planted faults caught. Gaming PC,
  alone, at 1366: ORBIT 2-3 ms, ATMOSPHERE 3-5 ms, ORBIT LOW (the disc filling the screen) 5-8 ms, over the ~5 ms share
  (PRESENTABLE's terrain step: T7). OMEGA's `features.terrain` hooks H2-H4 live (STARFIELD's, f7ea9fbe: the terrain camera takes a followed rocky planet under 2.4 radii; wheel, drag, SHIFT turn, arrows, ESC back out; on in OMEGA since 2026-12-11). Since cb80b139 SKY SOUND hears under the terrain camera, and with windows open the terrain camera looks aside by the bare spot (no jump at the hand-over); since e019fbdc thin air is heard there from a floor (0.6 of full air's loudness at least) and no black hole bends the terrain view. Since 2026-12-11 a close planet runs at 60 frames a second on the gaming PC: a still view takes its samples a share a frame (`terrain/rest.ts`), a fast move fewer of them. Next: T8 (gas giants, rings, anomalies) and the rest of T6 (surf, aurora, lava, idle drift).
- VISITOR 16, the member's slower board (R1130-53, DONE 2026-12-04 on SERVER's numbers: Q13 answered (c) by the
  coordinator; the outside cloud re-measure only at Luke's next visitor test). Live count at 178c42c1, /forum cold, one run
  each: member first post 1.60 s, guest 2.73 s; member requests 128 -> 110, 47 before the first post; guest 42; A's ended
  stream room read once (was twice). Part (a) is live (500cfec, 2026-12-04), with nothing changed on screen.
  A page reads its profiles in one batched request instead of one per author: live 3-4 reads, down from 9-10. It reads the
  account list once, held 30 s and dropped on the member's own save, a ban or unban: live 1, down from 5 for a member.
  The conversations are read once, with no group probe: comms_threads 1 (was 3), comms_members 0 (was 2). Point 3, the
  watch rooms' first-join refresh, was kept: it closes the gap between the first read and the channel joining.
  Part (b)(i) is live (178c42c1): a stream post's LIVE marker and facts line share one read of its room. Before, the
  second asked "once more", 4 extra requests per stream post; the stub count went from guest 23 and member 66 to 19 and
  62. (b)(ii) was left as it is: the 8-20 MEDIA reads on /forum are R1130-64's MediaWarm, after the first post and only
  when idle. The cloud tester's 12.3 s against 6.2 s was not re-measured from outside (Q13: (c), close on SERVER's
  numbers). On SERVER the member's first post is no slower than the guest's.
- PROFILE PAGES (R1205-11, `SPEC-profile-pages.md`, five pushes). Push 1 (2026-12-05): a profile is blocks on a 12-column
  grid with empty space between them. The window is clear around the blocks, so the background shows in the gaps; the
  title bar and side panel keep their fill. Every profile draws the default layout (`app/lib/profile/layout.ts`). Below
  820 px of page width the blocks stack in reading order. An empty block (no BIO) is not drawn.
  Push 2 (781e5343, live 2026-12-05): the owner's [ EDIT LAYOUT ] (desktop width) drags, sizes, adds and takes off blocks
  (the NAME CARD stays), also by keys; SAVE LAYOUT, CANCEL (asks if unsaved), START AGAIN. Stored in the new
  `profiles.profile_layout` (migration 20261205115353, also `profile_look` and `song_autoplay` default off, both unused
  until pushes 3 and 4). react-grid-layout 2.4.0 loads only inside the editor. Live read as TEST ACCOUNT A passed
  (saved, stored, seen by B, reset). Leaving through an in-site link with unsaved moves asks first (R1206-19, 2026-12-16).
  Push 3 (13e4b37a, live 2026-12-05): a profile with a look of its own (theme, material, background and its knobs, set in
  the customiser's [ LOOK ] tab, stored in `profile_look`) is shown in it, worn and never saved: THEIR LOOK | MY LOOK on
  the NAME CARD and ON PROFILES in PREFERENCES (synced, `profileLook`); leaving, a reload or back puts the viewer's own
  back. Known edge: on a profile,
  PREFERENCES' background list shows the worn one as selected, and pressing any ends the wearing.
  Push 3b (361ef816, live 2026-12-05): opened fresh, a profile shows in its owner's look from the first frame (the page
  reads `profile_look` on the server, at most 1.5 s, and a small script puts it on before the first paint; a MY LOOK
  viewer gets nothing of it); moving to it inside the site still cross-fades. A person the reader blocked lends no look,
  even at first paint (R1206-21, 2026-12-16: the browser keeps its last-known block list). Live read as TEST ACCOUNT A passed (saved, served in the page, seen by B, reset).
  Push 4 (fd3b87d8, live 2026-12-06; Luke: "Owner off, visitor on (Recommended)"): a profile's song starts by itself
  when the owner's PLAY MY SONG TO VISITORS (off by default, `profiles.song_autoplay`) and the visitor's PLAY PROFILE
  SONGS WHEN I VISIT (on by default, synced `profileAutoplay`; the same switch in PREFERENCES, the SONG block and the
  player's OPTIONS, which replaced AUTOPLAY PROFILES; an old ON carries over) are both on. Never over the visitor's own
  song (the SONG key glows PLAY THEIR SONG), never on your own profile; a tab not yet pressed says PRESS ANYWHERE TO HEAR;
  leaving stops it unless touched (any press, media key or headset counts). Untouched it is no listen, HISTORY, FOR YOU,
  RADI-OH or QUEUE row, unless it plays to its end. Proof: drive-profile-blocks `--only autoplay` 37/37 on mock (reds
  first), check-profile-autoplay 21 steps + 9 plants; live read as TEST ACCOUNT A passed (on, served to a signed-out
  visitor, reset, reads off again). Not driven: the phone's compact profile panel, headset/OS media keys, a window
  re-opened on the same profile. Rides along unseen: the player's in-memory list keeps an autoplayed song (no window draws it).
  Push 5a (159981e6, live 2026-12-06; Luke: "1a 2b"): TEXT BOX (up to four; the owner writes it in the editor's panel,
  inside the layout's 12 KB) with a [ ! ] that files the usual account report with at most 440 of its characters copied
  in (the existing file_report, no DB change). PICTURE FRAME holds one of the owner's filed pictures, picked in the
  editor, and has its own [ FILE A PICTURE ] (owner only): the PICTURE tab's upload, bucket, limits and catalogue rule,
  filed into the PICTURE history as FILED FOR A PICTURE FRAME without becoming the main picture or moving its square;
  the existing storage and version rules, no new policy. Proof on mock: drive-profile-blocks `--only textbox` 20/20,
  check-profile-editor 10 groups with red-profile-frame-file 4/4, check-profile-blocks red 8/8. Not driven live (no
  live write: nothing to see without a box).
  Push 5b (59bad8a8, pushed 2026-12-06; Luke: "Anything public", "Hidden, owner sees GONE (Recommended)"): one SHOWCASE a
  page (starts full width, 12 x 9: four cards side by side, each whole) holds up to four things public on the site,
  anybody's: a FILES file, a book, a song or a board post, each drawn as the site's own card and opening where it lives.
  Picked in the editor's SHOWCASE PICKER; the layout keeps only `{ kind, id }`. Every view asks
  `/api/profile/showcase`, which reads as a signed-out guest (public key only; 30 a minute; at most four). A thing deleted,
  made private, hidden, or whose maker is banned or a hidden account is left out for visitors (the rest close up; an empty
  SHOWCASE is not drawn) and shows GONE to the owner, the same shape whatever the reason. No DB change, no notice, no new
  access. Proof on mock: drive-profile-blocks `--only showcase` 12/12 (no card cut off, red first on 8 x 9),
  check-profile-showcase with 13/13 plants red (rate limit, four-pick cap, one GONE shape). Not driven live (no live write).
  Phone: ANDROID stacks it in PhoneProfile (their push). The builder's notes: `I:\DEBASER\sessions\handovers\profile-pages-handover.md`.
- MEDIA PARTS (Luke, 2026-12-24; on `main` since 2026-12-24): under the search line, ALL, MOVIES, SHOWS, YOUTUBE, NEWS, PAPERS, BOOKS, on the page and in the dock's MEDIA window. The last four are the WHERE FROM filter (`?in=`); MOVIES and SHOWS (`?part=`) show TMDB, JELLYFIN, INTERNET ARCHIVE and YOUTUBE on a shelf each, every picture one height (poster where the film is known), read by `/api/web/films` (`films-read.ts`; whole films only, `films.ts`). YOUTUBE with nothing typed is Wikidata's best-known films with a video, not a word search. JELLYFIN can only be searched until the bridge on SERVER has a list (asked of Luke 12-24; plan: a local-only `/debaser/list`, signed-in readers, type and TMDB number only). Proof: `scripts/check-web-media-parts.cjs`, `scripts/drive-media-parts.cjs`.
- MEDIA PAGE REDESIGN phase 1 (R1216-01, `SPEC-media-redesign.md`; live bb8671f9, 2026-12-16): six views (LIST, GRID, LARGE, COMPACT, EDITORIAL, DENSE) in the VIEW panel, kept in the address as `view=`. The mixed GRID is uniform (one 16:9 frame, one height, one facts line KIND · SOURCE · DATE, keys at one y); kind shapes (book tall, recording square) only when one kind is searched or in EDITORIAL, with a [ UNIFORM GRID ] key. Row code lives in `app/components/media-card/`. Proof: mock drive `scripts/drive-media-views.cjs`; live read shows only that /media answers (the view keys draw after load).
- MEDIA PAGE REDESIGN phase 2, SEARCH (live f6f98a8e, 2026-12-16): simple box + SEARCH with a [ + ADVANCED ] workspace over the real syntax (`in:` `type:` `from:"name"` `lang:` `sort:` `vibe:on` `is:live`), a READ AS line (links named), removable filter chips with CLEAR ALL, RECENT searches (this browser only), `/` focuses the box and Esc closes ADVANCED then clears, suggestions wait 150 ms (the dock MEDIA window too), a new search aborts the old request (AbortController beside the `generation` guard), NOTHING MATCHES keys and a source [ RETRY ]. Shared pieces: `app/components/media-search/SearchPieces.tsx`, rules `app/lib/web/search-panel.ts`. Proof: `check-web-search-panel` (96), mock drive `scripts/drive-media-search-panel.cjs` (60 x 2 themes). Not seen live: the keys draw after load, so the live read shows only that /media answers. Phase 3 (filters) not started.
- SIGNAL, the 20th theme (MEDIA redesign piece 4, 2026-12-17): last in the theme picker; pale green on green-black, cyan links, amber captions, neon-green keys, still scanlines over the whole site, a faint glow on titles. Everything of it is under `html[data-theme='signal']`; tokens in `app/lib/ui/themes.ts`. Words measure 12.6:1 or more, outlines 4.6:1. It opens MEDIA at the RICH density. Not yet: its own dressing of the placeholder frame, a forum thread looked at in it.
- PLANNED 2026-12-17, not built: the personal video window (`SPEC-player-bars.md`, steps 3 on). Luke's YouTube and browser history with WATCH LATER (`SPEC-bring-your-history.md`): STEP 1 IS LIVE (2026-12-18, 49d7a69d; tables from migration `20261217161318_history_import.sql`, Luke 2026-12-17: "Yes, add them"). HISTORY's [ BRING IN YOUR HISTORY ] takes Takeout's watch-history (JSON or HTML) and Watch later-videos.csv, dropped or chosen, with progress, STOP and a came in / already there / could not be read summary, into `user_visits` and `watch_later` (`app/lib/history/visits/`, `HistoryBrought.tsx`); ARRANGE BY (DAY, SOURCE, SITE, KIND, CHANNEL OR MAKER), SHOW chips and search; FORGET THIS SITE, DON'T LEARN, ERASE by source, PAUSE (Watch Later keeps PAUSE and FORGET too); /privacy and DOWNLOAD MY THINGS (visits, site rules, Watch Later) changed with it. Proof: `Temp/check-history-visits.cjs`, `scripts/drive-history-visits.cjs`, and a live run as TEST ACCOUNT A (import twice, FORGET, ERASE, ended 0 rows). The Takeout shapes follow `takeout.ts`: no real YouTube download was on this machine, so Luke's first real file is the real test. STEP 3 (2 January 2027, extension 0.9.10): YOUR BROWSER'S OWN HISTORY, off until two presses on the extension's SITES page and the browser's box, then 90 days back and each new page by itself (docs/seeing-machine.md); it works in a browser once 0.9.10 is put in there. STILL TO BUILD: step 4 suggestions learning from it (the LEARN FROM BROUGHT-IN HISTORY switch is saved but read by nothing). Known small gaps (the step-2 nits list) are in `I:\DEBASER\sessions\handovers\l2-history-1.md`. Hardening (l2-history-3, 2026-12-19): the Watch Later pause guard fails closed (an unreadable pause counts as paused), FORGET takes Watch Later lines by HOST (no text pattern, so `evilyoutube.com` is safe) and its words say what really went if a batch fails; proof `Temp/check-history-visits.cjs` (22 steps, plants red) and `scripts/drive-history-visits.cjs` V2b, V4.
- WATCH LATER, THE REST OF STEP 2 (built 2026-12-22, `l2-later-1`; NOT LIVE until pushed; no database change: `watch_later.done_at` and its owner-only rule were already in migration `20261217161318`, and the nightly job already takes a line out 30 days after it): (1) DONE: a saved video watched to nine tenths or to its end moves to a DONE part under the list ("DONE · n · KEPT 30 DAYS", each line with its days left, NOT DONE and ×); a ✓ key beside the × on every card says it by hand, for a player that cannot say it. Heard from the floating player's clock and end (`WatchLaterDoneKeeper.tsx`, mounted in `app/layout.tsx`) and from a room's screen reaching its end (`noteLinkFinished`, one line in `WatchRoom.tsx`'s `fileEnded`); a room's player is not asked for nine tenths, only its end. (2) PLAY ALL and QUEUE ALL on the list: your own queue only (`ownOnly`, asked once whether your room is open to others; then nothing is added and it says so); the lines a room cannot play are counted, not queued (`app/lib/watch-later/play-all*.ts`). (3) QUEUE: SOURCE [ WATCH LATER ] (`in:watch-later`, `laterRows` in `blank-screen.ts`), rows drawn as any QUEUE result, DONE ones left out. (4) HISTORY: the same `WatchLaterKey` on a YouTube or Vimeo visit and play line. (5) The room chat's CHAT count: lines that arrive while the page is in the background or the room window is folded are not read, and the phone's room follows the desktop's `chatFolded`. /privacy says the DONE time and the 30 days. Proof: `Temp/check-watch-later.cjs` (via `Temp/later-1-run-check.cjs`), `scripts/check-queue-filters.cjs` (via `Temp/later-1-run-qf.cjs`), `scripts/drive-watch-later-2.cjs` (24 held, SIGNAL and dark), `scripts/drive-roomui.cjs --only 12`. NOT DONE: KINO and server titles, the key on the player bars (bars-6's files), the phone, ordering by dragging, the SOURCE / KIND / CHANNEL / LENGTH rows; nine tenths for a room's player; DONE by watching was not driven with a real player (the mock's YouTube never loads).
- ONE BAR IN ROOMS (Luke, 2026-12-25; built on `l2-room-subs`, NOT LIVE until pushed and, for LUKE'S SERVER, until the bridge is swapped): players whose subtitles the room can't switch say `SUBS: IN THE PLAYER`; LUKE'S SERVER gets its subtitles on our SUBS key with its bottom bar hidden (`[ SERVER BAR ]` brings it back) once the bridge serves `/debaser/subs.js`. SPEC-subtitles.md, "One bar in a room".
- AUTOPLAY GOES ON (Luke, 2026-12-24; on `main` since 2026-12-24): UP NEXT asks what a video is while it plays and looks for the next in its last 20 s; a slow or failed answer is asked again (4 tries inside 2 minutes), never kept as "nothing"; a first pick that will not play gives way to the second, then third; with nothing, one line and [ LOOK AGAIN ]. Cause found: archive.org answering over 7 s was kept as "nothing to play". Proof: `drive-up-next --only stall` (all five red on the old code), check-up-next-auto. Still red as on main: that drive's `ownsong`, `window`, `door`; `live` fails the same on the old code (the viewer's copy of the queue empties).
- MEDIA PAGE REDESIGN piece 1b, THE PLACEHOLDER FRAME (live dff5b2a1, 2026-12-17): wherever a media picture is missing, late or broken (MEDIA page and window, HISTORY, QUEUE search, UP NEXT, Tag Station, live rooms, BROWSER's tray, song covers) one frame stands in its box: a tile pattern and mark per kind, then NO PICTURE, LOADING..., FAILED TO LOAD (dashed, red) or SIGN IN TO WATCH. Twelve loading cards hold the page's room while MEDIA is read (live they appear once the page's scripts start: /media bails out to drawing in the browser, BAILOUT_TO_CLIENT_SIDE_RENDERING, which only the dev server's first HTML does not show). `app/components/media-card/MediaThumb.tsx`, `.media-frame` in `app/globals.css`; the nine symbols are built from pixel blocks (`app/lib/ui/art/media-marks.ts`, art.md's exception of 2026-12-17), and a drawing of Luke's in `assets/media-kinds/` (README there) replaces its symbol. Proof: mock drive `scripts/drive-media-frame.cjs` (123 held, three themes, on dff5b2a1); live: the served script carries it (`data-media-loading-cards`).
- THE SIDE PANEL OUT OF ITS SPOT (PANEL-1, built 2026-12-18, not pushed until the coordinator says): the panel has a dotted title line with MOVE, its fold key and, once out, x. Drag it by the dots to an edge of the OS window (stuck outside, flush, same top and height; folded it is a slim tab) or anywhere else (floating, a window of its own); x or dropping it on its spot sends it back folded; Esc while carried puts it back. It sticks only where it fits whole; with no room (smaller browser, FILL WINDOW) it is drawn folded at its spot by itself and returns when there is room. Rules and store: `app/lib/ui/side-panel-place.ts` (place kept in this browser, `debaser.shell.sidebar.place.v1`; HOME's open/folded answer is still `debaser.shell.sidebar.v1`), drag `use-side-panel-drag.ts`, title line `SidePanelGrip.tsx`, layout from `<html>` marks in `app/globals.css`. Check `Temp/check-side-panel-place.cjs`, drive `scripts/drive-side-panel.cjs`. Not done: resizing a floating panel; the first-frame boot script and the side-aware DESK need `layout.tsx` / `DeskWindow.tsx` (waiting on the coordinator).
- MEDIA YOU CAN SCAN (l2-scan-1, built 2026-12-17, not pushed until the coordinator says): the five DENSITY stops became one CALM / DENSE key (its words name what a press does; old `density=` links and choices map: minimal and calm to CALM, the rest to DENSE; DENSE opens in every theme, EDITORIAL at CALM; a narrow window steps to CALM itself). A GRID card is a 16:9 picture (square or tall ones whole on plain black), two title lines, the three dots at the title's end holding every key (QUEUE, PLAY, TO BAR, playlist, letter, DOWNLOAD, DISCUSS, feedback, DETAILS), one line `channel · source · age`; + QUEUE shows on the picture when hovered. CALM is 3 across, DENSE 4. Titles and channel names are IBM Plex Sans (`--font-media-text`). The top is search, then one row ALL / YOUR YOUTUBE / KINO / LIVE / READ YOUR OWN BOOK / CALM-DENSE / OPTIONS (FILTERS, VIEW, ORDER behind it). /media is wider with the side panel folded (remembered for MEDIA only, `debaser.shell.sidebar.media.v1`). The VIEW once named DENSE is labelled CATALOGUE. Not built: YOUR YOUTUBE length (the data has none: `youtube-mine.ts` asks playlistItems only) and the LINK/IMPORT YOUTUBE keys moving into OPTIONS (`WebYouTubeHome.tsx`).
- MEDIA FILTERS (l2-filters-1, built 2026-12-18, not pushed until the coordinator says): behind OPTIONS, FILTERS is four foldable groups, CONTENT (kind, language, mood), SOURCE (a FIND A SOURCE box narrows the long list), ORDER (what is in use, a key to the ORDER keys) and PERSONAL (PICKS, ORIGIN, a chosen creator), above them PRESETS; ATTRIBUTES (LENGTH, DATE, LICENCE) are greyed, disabled, marked LATER. A key shows a number when the rows listed now would give one (`VIDEO 11`; nothing for 0). ORIGIN (Q19): ALL / FROM YOUR BROWSING / KEPT IN BROWSER / MEDIA SOURCES with counts, only for a signed-in reader whose browser-suggestions switch is on (otherwise one dim line BROWSER SUGGESTIONS ARE OFF and a key that opens HISTORY); FROM YOUR BROWSING and KEPT IN BROWSER put the reader's own browsed cards INSIDE a search or filter by title, on purpose; MEDIA SOURCES folds none into the feed; held as `origin=` in the address. `NOTHING IS TURNED ON` with an ALL SOURCES key when no source can give the kind asked (the shut OPTIONS / FILTERS keys are outlined). R1206-13: the site's own files (DEBASER.SITE) that answer after the cards are drawn stand under the list. R1206-15: the dock MEDIA window's search box keeps 16rem and wraps. Rules `app/lib/web/media-origin.ts`, `media-filter-groups.ts`; proof `check-media-origin`, `check-media-filter-groups`, mock drive `scripts/drive-media-filters.cjs` (four themes, 390).
- (REPLACED by the next line, MEDIA YOU CAN SCAN) MEDIA PAGE REDESIGN piece 1, DENSITY (live f4e46da5, 2026-12-17): a DENSITY key under the search box with five stops, MINIMAL (box, big pictures, titles; a card's keys show on focus or pointer), CALM, STANDARD, RICH (descriptions and tags), MAXIMAL (smallest cards, filters open, a line of counts), remembered per theme and kept in the address as `density=`; a theme opens at its own stop (SIGNAL RICH, the rest STANDARD). At every stop GRID's cards are one size with their keys on one line, TO BAR waits behind the arrow, and what the arrow opens lies over its own card. Under 520px of room it steps down to CALM and says so; his own press wins. GRID is one Tab stop: arrows move, Enter goes to a card's keys, Esc comes back. COMPACT is now DENSE (`view=compact` still works). Card sizes are GRID's only; the dock's MEDIA window is not on it. Rules `app/lib/web/media-density.ts`, sizes `[data-media-density]` in `app/globals.css`. Proof: `scripts/check-media-density.cjs`, mock drive `scripts/drive-media-density.cjs` (four themes).
- TWO BARS (ec31f4f5, 2026-12-17; `SPEC-player-bars.md` step 2): from 1000 px wide, your music (PERSONAL) and a room's bar (ROOM) stand side by side in one shared three-line layout (`BarHalf.tsx`, `BarsFoot.tsx`), swap by key or by carrying a bar by its name, and sound together; opening a room no longer stops your music there. Narrower: one bar with the switch key, one sound at a time. Step 2b (2026-12-17): a room's SONG plays on its own channel beside yours, with its own volume and mute remembered in the browser (`app/lib/watch/room-sound.ts`). Proved in the mock only, not with two real accounts. Not yet: steps 3-7.
- PLAYER BARS, STEP 3 (built 2026-12-19 on branch `l2-bars-4`, 7b958684; goes live with train two on 2026-12-19; `SPEC-player-bars.md`): from 1000 px wide a bar can be plucked off the foot: carried by its name strip (or ENTER on it, or its FLOAT key) it floats like a window over the docked windows and above the dock, never on the other floating bar (the one touched last is in front) and never in the band of the dock and the docked bar; carried back over the foot it docks in the half it is over, and ESC puts it back. Resizing is by WIDTH ONLY (left and right edges, SHIFT + LEFT/RIGHT on the keyboard): a bar's height is its fixed three-line frame (ruling 2026-12-18, written in the SPEC; the personal video window of step 5 resizes both ways). Everything the mouse does has a key (ENTER lifts and docks, the four ARROWS move, the words for the keys stand on screen while a name or an edge has the focus). Where a bar floats and how wide is remembered per screen shape as a `bars` part of the saved module choices (`user_modules.choices`, the dock's own pattern, no schema change; the browser's copy draws the first frame) behind `app/lib/ui/bar-float.ts`'s `BarStore`, so it follows an account to another machine. Under 1000 px nothing floats. Proof: `Temp/check-bar-float.cjs`, `scripts/drive-bar-float.cjs` (two themes, keyboard alone, stacking, floor, lone bar), the step-2 drive `scripts/drive-bars-two.cjs` updated for the new key. Not built: steps 4 and 5 are in their own branches (`l2-bars-4-s4`, `l2-bars-4-s5`); known gaps in `I:\DEBASER\sessions\handovers\l2-bars-4.md`.
- PLAYER BARS, STEP 4 (built 2026-12-19, branch `l2-bars-4-s5`; `SPEC-player-bars.md` step 4): carry a bar's display (its picture or title) onto the other bar, or press its ⇥ key: with both bars up the two SWAP songs at once (each at its own second) and the bar says SWAPPED WITH THE ROOM with an UNDO for 8 seconds; with nothing on the room it MOVES; a media CARD dropped on a bar still gets step 1's QUEUE or PLAY NOW, and with one bar up the missing bar's dashed DROP IT HERE space opens. A room gone public (live) or one that is not yours is never swapped or moved: your song goes to its queue, or the bar says the room is live. Driven in a browser (drive-bar-carry): the swap, UNDO and the send key. NOT driven: a room taken live (the mock visitor cannot go live).
- PLAYER BARS, STEP 5 (built 2026-12-19, same branch): a video sent to the PERSONAL bar (a FILES row's TO BAR key or drag, PLAY NOW) plays on the bar as a small live picture with a SCREEN key that opens the PERSONAL SCREEN window (play/pause, -10/+10, seek, clock, sound, PIP, ADD TO ROOM, which hands the video to your room). It is never handed to your room by the keeper. Only FILES rows reach it; like, list, DISCUSS, DETAILS, SOURCE, BKG, notes and ANNOTATE are not wired. With a room open that has its own video the site's one video layer is the room's (not proved here).
- PLAYER BARS, STEP 5 KEYS (live 68c50b02, 2026-12-21; `I:\DEBASER\sessions\handovers\l2-bars-5.md`): the PERSONAL SCREEN window has the site's own keys under the picture: a speed key (1x, 1.25, 1.5, 2, 0.5, 0.75), BKG, PIP, FULL, ADD TO ROOM, + QUEUE (to your OWN queue only, whatever room you are in; with your own room open to others it adds nothing and says so), + LETTER, + PLAYLIST, DISCUSS (opens the forum composer already written: title "<video> at 00:05", the second and the file's link in the body), DETAILS (the file's row on FILES) and SOURCE (the file, in a new tab). A video of his own is called PERSONAL :: VIDEO / ON YOUR PERSONAL BAR; a lone floating PERSONAL bar still names the video, its play key pauses the video, and the little TV shows at half size; UP NEXT stands just above a floating PERSONAL bar (below it with no room above). Not built: no like key (the site has likes for songs only), ANNOTATE (step 6), YouTube still-picture fallback, MEDIA rows' own choice to send a link video to the personal bar. Proof: `scripts/drive-personal-screen.cjs`, `scripts/drive-bar-float.cjs` (F12, F13), `Temp/check-personal-screen-render.cjs`; its `scripts/drive-bar-carry.cjs` was unreliable (see the l2-bars-6 line).
- PLAYER BARS 6 (built 2026-12-22 on branch `l2-bars-6`, from main 68c50b02; NOT live until pushed; `I:\DEBASER\sessions\handovers\l2-bars-6.md`): Luke could not find how to move or resize a bar. A bar is now picked up by ANY empty part of it (the hand cursor shows where; keys, the time line, the volume, links and fields keep their job, and with both bars up the display still carries its media across); the edges are wider (16 px floating, 10 px just inside a docked bar, which keeps that margin free of keys) and draw a line along the bar when pointed at; pulling a DOCKED bar's edge in lifts it into floating at the new width in one move (width only, never off-screen, least width 500, Esc leaves it docked; the keyboard way is the FLOAT key then SHIFT + LEFT/RIGHT). The words for the keys (`.bars-key-hint`) show for keyboard focus only (a mouse click no longer leaves them up) and stand over the dock, the docked windows and CYCLICAL OMEGA's readout while they show. UP NEXT beside a floating PERSONAL bar is measured again when the bar or the dock changes height (ResizeObserver). Float, drag, resize, dock and swap were driven with a room taken LIVE (GO LIVE, START, in the mock), and `drive-bar-carry` now drives the live-room carry (ADDED TO THE ROOM'S QUEUE, never swapped) and is reliable: it waits for what it needs (autoplay off, the song row waited for, UNDO pressed the moment the swap shows). Proof: `scripts/drive-bar-grab.cjs` (new: help line, grab anywhere, edges, live room), `drive-bar-float` (F9 keyboard, F13 UP NEXT grows), `drive-bar-carry`, with `--omega` for the CYCLICAL OMEGA backdrop.
- SAFETY NET (live 2026-12-19 with train two, 06:22Z; `claude/contained-1218`): one broken piece no longer takes the whole site. Each backdrop, window and floating piece in `app/layout.tsx` stands in a `Contained` boundary of its own, and `app/error.tsx` and `app/global-error.tsx` catch what is left; a caught fault leaves a `[page-error]` line in the host's `site.log`. Proof: `scripts/drive-contained.cjs --built` (all held on a990e87b).
- HOST BUILDS (live 2026-12-19, TOOLING): the host keeps the previous build's `.next/static` for 48 hours, so a tab opened before a deploy still finds its files; and when a build's wrapper died it builds once more (`Temp/check-build-wrapper-died.cjs`).
- OMEGA, LOW OVER A WORLD (GROUND WORDS; on `main` 2026-12-23 with Luke's yes; every word: `docs/lanes/ground-words/WORDS.md`): from 0.03 radii over the ground down, the corner's `FROM ITS SUN` line becomes what is under the middle of the view and the nearest other thing, how far and which way (`OVER OPEN SEA · LAND 400 KM NORTH`; `cyclical/ground-words.ts`, the words in `readout.ts` `GROUND_WORDS`; `Temp/check-omega-ground-words.cjs`).
- ON `main` BUT SWITCHED OFF (Luke, 2026-12-23: "features that need work"): THE NEW GROUND (`READ.on`, `starfieldplus/terrain/finish.ts`; stays off for good unless PAPER LAND stands on it). Its checks switch it on for themselves.
- NEBULAE YOU FLY INTO (OMEGA; one switch, `NEBULAE.on`, `starfieldplus/nebula/live.ts`; on `main` and ON since 2026-12-24, Luke: "the nebula may go live, the pictures sent yesterday were great"; `docs/lanes/nebula-look/REPORT.md`): star-birth clouds and dark ones, one solid cloud at every zoom, made by a helper thread of their own; a helper that falls silent is started again and asked for less, then the page makes small still pictures itself (`NEBULAE_SEEN.why` says what became of it). Off again: `false`, and the line for `0.3/burning/gulf/still` back in `Temp/omega-laws/known.cjs`. Known: small dark clouds far off are one plain fill; the brown dust's smooth round edge at cycle 466; why the helper was lost once at cycle 463 was not found. TIME (384x216, scaled from the gaming PC by the clouds' own factor, 1.39 / 1.36): in and out of a bright cloud 12.0 / 17.3 at most, of a dark one 11.4 / 16.5, at its edge 9.7 / 15.6; beside a great hole 16.5 / 24.6, where the site was over already (17.5 / 27.7). As you roll in the gas keeps its shape (live 2026-12-25 20:25Z, 69edbb6ce; `nebula/kept.ts` `steady`): no holes, no boxes with bright rims, none in twelve flights judged blind. TIMED ON THE LAPTOP ITSELF (8fd617636, before the dead suns' light was joined to it), six pairs, middle / one in twenty: way in 10.8 / 16.9, at rest 10.3 / 15.8, way out 10.8 / 16.1, within what we allow and level with the site before; Luke's window (600x323, CYCLE 10) 10.6 / 16.6, 9.8 / 13.1, 8.2 / 15.0. The laptop itself stands still for some 50 ms now and then, with no page open too: a single very long picture there proves nothing (count by the thread's own work). COMING, not on `main` yet (lane nebula-near, claude/nebula-near): a star-birth cloud as a landscape and round you; right by its look from 1.3 of its size inward, still too slow.
- OMEGA, THE CLOUDS FROM NEAR (off; `?nebulae=1` turns them on for one tab, `?nebulae=0` is the way back once they are on; `cyclical/clouds-switch.ts`): a cloud is a landscape once it fills the picture and, round you, black space and walls that light goes through; a dark one can be flown through by the wheel. Without the address every picture is as it was. Before they go on for everybody: cheaper on the way in and out (the laptop, 2 January 2027: two to three times as many beats with nothing new as today there), and the look inside richer. `check-omega-nebula-four` is red by two of its four limits.
- OMEGA, WHAT GOES LIVE NEXT, each as soon as its proof, its time and a ride of the built page are good (the coordinator, 2026-12-24): the new ground's look on today's land (Luke chose it step by step: "rivers, dunes and seas after"); then the lands joined. Each is ridden on the built page in the plain brown look before it goes on: that is what a visitor has who has chosen nothing.
- HOT DISC (OMEGA, on `main` 2026-12-24, no switch; `docs/lanes/hot-disc/REPORT.md`, `docs/lanes/hot-disc-2/REPORT-1B.md`): the glowing matter round a great hole thins out in dots, with the sky between them, and hides it in a dim ink of the page's own; no black blocks. `check-omega-hot-disc`. Its contrast by dark lanes along the flow comes after Luke has seen it (`claude/hot-disc-2`).
- NO BARS (OMEGA, the W view, WHOLE; on `main` 2026-12-24, no switch; Luke of its picture: "i like the no bars"; of the first, with an oval edge: "you actually see less of it"; `docs/lanes/no-bars-2/REPORT.md`): the web goes on to all four edges of the window in one light, no line, no dimmed strip; a black hole, and in the opening a glowing place, stands there once (`cyclical/survey.ts` `standing`, `fitBox`: the one function that says where the universe lies, `x0` or `y0` under 0 where it is larger than the window). `check-omega-no-bars-2`. An upright window sees less at once (1000x1400: 41 in 100): the phone comes later. The crunch still repeats, as before.
- HOLD THE DRAWER (OMEGA and STARFIELDPLUS; no switch, every picture as before; `terrain/globe.ts` `held`, `dropDrawer`): on the way down to a world, and back to one, most of the late pictures are gone (24 pairs at GitHub, over 35 ms a ride: new worlds 2 to 6 from 6.5 to 1.0, back to a world 2.7 to 0). The functions a picture of the ground is drawn with are made anew each time; they are now held till the next picture, or a great clearing of memory in between takes the engine its fast code. A new function in `drawOnce` goes into that list. Left: the first world of a page. `check-terrain-held-drawer` (`--plants`).
- SOFT LANDING (OMEGA and STARFIELDPLUS; on `main` 2026-12-24, no switch; every picture as before; `docs/lanes/soft-landing/REPORT-2.md`): the way down to a world without the stutter: the drawing of ground is practised beforehand on a stand-in world nobody sees, on the flight there; what a short flight leaves goes on seldom in orbit and quickly once the wheel starts down (`terrain/globe.ts` `practise`). `check-terrain-soft-landing`.
- THE BLOCK 2 (OMEGA, only with `?block=1` in the address; on `main` 2026-12-24, its second half 2026-12-25): the whole universe as a real room you turn, not a slice: T turns, B is the map again; depth comes in by itself, as much as the picture bears (the M key is gone), and nothing hops as the helper answers. ON for everybody only on Luke's word about the look. Its sums run in a small kernel of our own, made from `Temp/block-kernel/block.c` by the script beside it (`block-kernel.ts` is never edited by hand). For everybody else nothing of it is fetched, started or drawn (`cyclical/block-door.ts`; `block-far.ts` keeps the order the files are met in: turned round, everybody loads 28 kB more). `check-omega-block`, `-block-cut`, `-block-laws`; `Temp/BLOCK/built.cjs` weighs it on the built page.
- THE PICKER (OMEGA, 2027-01-01; OFF as it comes, on by the setting WORLDS, under GALAXY MAP; `?picker=1` for one tab): at a sun its worlds wear numerals and stand in a list at the left, orbits never break, a press glides there. `docs/lanes/picker/REPORT.md`.
- THE GALAXY'S MAP (OMEGA, on `main` 2026-12-25; OFF as it comes, on by the setting GALAXY MAP in OMEGA's settings, under CORNER WORDS, kept in the browser: Luke, 2026-12-26, "Off, with a key"; `GALAXY_MAP.on` stays false, `?galaxymap=1` still shows it in one tab): at rest over a galaxy its own chart comes up in its dots, with the names of its arms and great suns and a ruler. Luke's window: 0.5 to 0.9 ms more, no slow picture. Not timed: the laptop, and the names; on SERVER it took over 5 s from rest to the first word. `docs/lanes/galaxy-map/REPORT.md`, `check-omega-galaxy-map`.
- THE FROZEN SEA IN FLAT TONES (OMEGA, on `main` 2026-12-25, SWITCHED OFF: `PALE.ice`, `starfieldplus/terrain/globe.ts`; waits for its time in Luke's window and his yes): frozen sea without dots, its light and shade in torn patches fixed to the ground. `PALE.storm` beside it (a storm's cloud dark or light) stays off: no storm on nine worlds was strong enough to be dark. `check-terrain-pale-ice`.
- THE MAP GATHERS GENTLY (OMEGA; on `main` and ON since 2026-12-24, one switch: `GENTLE.on`, `cyclical/rails.ts`; Luke, 2026-12-24: "put it live"; `docs/lanes/gentle-map/REPORT-2.md`): galaxies come to stand in their threads and stay, the hollows empty. It begins with cycle 478 (`GENTLE_FROM`, never to be changed once begun): at CYCLE 60 that is 24 December 22:00 UTC; at a shorter one, Luke's 10, long past, so there with the first load; at 180 only in February. Meetings begin from minute 21, with a second rise after the turn. `check-omega-mark-live` keeps today's four galaxies of the old map. The specks of the threads are drawn by a small kernel of our own (`cyclical/slide.ts`, made from `Temp/gentle-swift/slide.c`), with a plain way for a browser that has none, the same cells: in Luke's window (600 x 323 cells, HIGH, CYCLE 10) the map is 43 to 46% quicker than the one before it.
- HEARTH (OMEGA; on `main` and ON since 2026-12-24, one switch: `HEARTH.on`, `starfieldplus/hearth.ts`; Luke, 2026-12-24, beside today's: clearly better; `docs/lanes/hearth/REPORT.md`): a galaxy seen whole from outside is drawn from its own gas and suns: gold heart, arms with births on them, dust lanes, old ones red; dwarfs and round ones too, the same in every browser (its gas is made by a kernel of ours in a helper thread). Rolled in, the clouds leave dot by dot, then the disc thins into today's arms (`hearth-live.ts`; the disc while it comes by a second kernel, `hearth-coming.ts`, with a plain way). KNOWN: seen on edge (under 7 degrees) it is still today's grey dots. NINE WAYS TO SEE IT (Luke, 2026-12-24: yes; `docs/lanes/hearth-ways/`): V goes round NATURAL, GASES, HEAT, WEIGHT as before; I goes round five new ones, WHAT IS LEFT, WHAT IS HAPPENING, THE GOO, WHAT IS SEALED, HOW HOT; the name stands in large words for two seconds (`WayName.tsx`). Every way is practised while one rests in a galaxy, or its first press is a stumble of 30 to 47 ms (`ways-ahead.ts`). The five are for a galaxy seen whole; inside, the corner says what one sees instead. `check-omega-hearth`, `check-omega-hearth-ways`.
- DOTS AND GLOW (OMEGA; on `main` and ON since 2026-12-25, one switch: `GLOW.on`, `cyclical/glow.ts`; Luke, 2026-12-25, of the dotted galaxies and the clouds' softer edge: "Yes, both"; `docs/lanes/dots-and-glow/REPORT.md`): each galaxy as misty as its own gas and dust make it: a rich one all glow, one that has used up or lost its gas single suns with black between them, the same light either way (`starfieldplus/hearth-dots.ts`). `check-omega-glow`. KNOWN: at 600 x 323 an old dotted spiral is about a fifth darker; the faint outermost arms get no dots; the ovals on the map and the hover don't ask the law yet.
- THE CLOUDS' EDGE (OMEGA; on `main` 2026-12-25, no switch): cold gas thins outward and frays, so the ball a cloud is worked out in no longer shows; a small dark cloud has a lit side (`nebula/march.ts` `LOOK.swept`, `SKYLIT.sided`; `check-omega-nebulae`).
- THE KEY TO THE HEART (OMEGA; mended 2026-12-25, a fault of THE HOLE IS FAR): from outside a galaxy its flight to the great hole laid one flat ink over the whole screen for some four seconds. What is drawn on that flight now goes by where one is (`outer.p`), while the view's roll and aim keep the flight's own time (`framing.ts` `viewOut`). `check-omega-key-to-heart`.
- THE HOLE IS FAR (OMEGA; on `main` and ON since 2026-12-24, one switch: `HOLE_FAR.on`, `starfieldplus/hole-far.ts`; how long the way in is: `HOLE_FAR.way`, 1; Luke, 2026-12-24, of the film with three lengths: "all of it"; `docs/lanes/hole-is-far/REPORT.md`, `docs/lanes/hole-is-far-2/REPORT.md`): a galaxy's great hole at the size its mass gives it, so from every sun it is too small to see, and the way in is 87 rolls from the nearest one (or the key TO THE HEART, about ten seconds); close by it is as it was. No sky goes black on the way in any more. What fills the middle of the way (a ring of gas, whirling suns) comes later. `check-omega-hole-far`; `check-omega-rolls` is red by one known jump, see there.
- OMEGA, KNOWN FAULTS ON THE LIVE SITE (2026-12-24): dead clicks at the foot of the page (the Pro lane).
- ROLL JUMP (OMEGA, on `main` since 2026-12-24; `docs/lanes/roll-jump/REPORT.md`): a world flown to stays in the middle of the picture all the way (on every long flight it was 100 to 127 degrees off as one arrived, then swung back), so such a flight takes up to a second longer; a galaxy no longer jumps as one rolls out of it; the way to a marked star no longer turns the view sharply. Whatever waits for the view ends within two seconds of its own time, whatever the clock (`check-omega-mark-live`, claim 13).
- SUNS LIVE AND DIE (OMEGA; Luke, 2026-12-23, of the film: "Yes, use it"; ONE SWITCH, `SUNS_LIVE.on`, `starfieldplus/sun-now.ts`; on `main`, ON, 2026-12-23; on the laptop the middle picture is under 16.7 ms all through, one in twenty at 19 to 24 in three short moments: a great one's last 8 steps, a 41-Suns one's blast and its skin coming off): every sun of a galaxy has a life of its own, its length and its end from its weight, its gas, its spin, its partner and what passes it (`cyclical/sun-fate.ts`; written down once in `cyclical/book.ts`, the same for everyone). It is born in a glowing clump with a ring of dust that clears (`cradle.ts`), shines white-hot and finely grained with a spot or a loop now and then (`quiet.ts`; its colour by its true birth weight), swells and boils (`giant.ts`), and ends: a ring lit from inside, two lobes, a blast, or dark (`shellnear.ts`, `draw-ends.ts`). Its worlds are scorched or swallowed. THE SPARKLE is the same lives seen from far off (`cyclical/sparkle.ts`; the old layer and its `SPARKLE.on` are gone), and a galaxy's gas is what they have left (`purse.ts`). Chosen, not true: great suns, births and last acts are shown longer than they are. Not yet: the new clouds carry a ring on (`HANDED`, with NEBULAE), seas and ice under an ageing sun, a red mark before a blast. Checks: `check-omega-suns-live`, `check-omega-sparkle`, `check-omega-book`, `check-omega-purse` (each `--plants`).
  A DEAD SUN'S LIGHT ON THE CLOUDS NEAR IT (Luke's yes: 2026-12-25): the bare heart of a sun that ended in a ring shines on dark clouds and on those where suns are born, as long as its shell is there, by how heavy the ember is (`cyclical/dead-lamps.ts`, `DEAD_LAMPS.on`; `nebula/volume.ts` guests). Along each line of sight a cloud's own light and what is lent it are told apart, so its far side stays dark (`march.ts` `told.own`, `kept.ts` `paledBy`). It is in time however slow the helper: one look tells of the light at two hours, up to eight ticks apart (`helper.ts` `Part.later`, `march.ts` `relit`), and the page turns the one into the other as the lamp goes (`kept.ts` `turnSlowly`, `live.ts` `partLent`): a fine picture in short runs of dots, a coarse one dot by dot (`dotByDot`; live since 2026-12-25 23:33Z, ea4572a32), or the red gas by the star stood in level bands. TIMED, six pairs, one in twenty, before and after: Luke's window in 17.0 / 17.7, at rest 16.9 / 16.6, out 13.4 / 13.4 ms; the laptop 14.6 / 14.3, 12.6 / 13.2, 13.3 / 12.4 (at rest 0.005 over what we allow: landed as the coordinator's own exception). Left: a fine grain and now and then a small reddish blotch the second time in. Memory with the gas and this light: level after five minutes (82.0 MB heap, 82.2 before either, 69edbb6ce, one run a side). A dark cloud that ends while you stand in it goes with the sky round you. Two skies are made ahead for such a cloud, one from its star and one from a little before it (`live.ts` `BEFORE_STAR`): made from the star alone, the glow went out in one turn of the wheel. Check: `check-omega-dead-lamp` (seventeen claims, a plant to each); its clock `Temp/SHELL-LIGHT/helper-time.cjs` lets the helper rest as the page does.
  WHAT A DEAD SUN LETS GO OF, FROM EVERY DISTANCE (Luke's yes: 2026-12-24): one drawing of it from its own worlds to the far side of its galaxy, smaller by its true share with every roll, and where it is truly smaller than a cell, one cell: a star among the others, no brighter than one is at that distance. From outside it goes with the galaxy's own grains as HEARTH's light takes their place, and in GASES and HEAT it has their inks at every size (`GLIDE`, `lightLeft`, `inksSeen`, `sparksTo` in `starfieldplus/draw-ends.ts`; till 2026-12-25 a spark of nine cells stayed at full strength, and lay on a galaxy seen whole like a sticker). A blast is mostly holes: thin threads in skins that cross, a broken bright rim, a dark middle, wisps to one side (`TORN`, `shellnear.ts`); no two alike, some fuller in the middle. The same law holds since 2026-12-25 for the ring a sun is born in (never wider than its worlds' ways, `cradle.ts` leastOf), for a blast's flash (by how much of the picture its worlds take) and for suns not yet born (nothing till their clump falls together, then one cell). Check: check-omega-one-shell (22 plants); its clock: `Temp/SUNS-LIVES/ends-time.cjs`. Not yet: a shell's light on dust and on a neighbour's cloud.
- OMEGA, LOOSE ENDS and FLIGHT SPEED (on `main` 2026-12-23, 7df33684; `docs/lanes/loose-ends/`, `docs/lanes/flight-speed/`): rolling off a world and landing at one no longer spin the view (`road.ts` `turnCamera`, `Visit.carry`); a galaxy's sky has a far galaxy only while it is alight on the map (`nightmap.ts` `skyLit`); flying between stars costs the laptop 1 to 1.5 ms a picture less, the pictures cell for cell the same. A world's sky no longer flashes as its sun sets, and the laws' list of known faults is down to one line, the old ground's pattern.
- AUTO EVERYWHERE (OMEGA, on `main` 2026-12-22, 9d1eeef8): DETAIL on AUTO also steps down inside a galaxy, in three small steps, and takes it back when the machine can; a DETAIL picked by hand stays as it was. Pictures: `docs/lanes/auto-everywhere/`.
- ONE WORLD CLOCK (built 2026-12-22, on `main` 2026-12-23; the corner says REPLAY while time runs back, Luke's yes of 2026-12-23, and the F bar is grey while it is of a moment gone by: `BACK_WORDS` in `cyclical/readout.ts`): in OMEGA everybody sees the same day, the same lit side and the same clouds on the same world at the same moment, and TIME BACKWARDS runs the days and clouds back, no further than the cycle's start. World time is seconds since the cycle's start (`cyclical/world-clock.ts`); the weather is worked out in fixed runs of 1,000 steps that everybody shares (`climate.ts` `stepSharedWeather`). The gas of the sky and round the great hole goes by world time too (`state.ts` `gasTime`): paused it stands, run back it goes back. Not the same: the near wisps' and streamers' places; near a planet's ground, where time runs slow for whoever is there; with TIME off 1, or SANDBOX. STORMS LAND's own way back (`climate.ts` `Past`, `unwind`) is not used by OMEGA any more: its clouds could not be the same for two people. Check: `check-omega-world-clock` (`--plants`); drive: `scripts/drive-omega-world-clock.cjs`.
- OMEGA TRUE DISTANCES ARE ON (live 2026-12-19 04:25Z, train one f3dbc642; `RATIOS.STARS`): stars stand at their true distances from each other in the turn-on, and THE FOLLOW is on (on the web, the galaxy you rolled in on stays under a still pointer). Planets at true distance from their star are NOT yet on (train three, `claude/true-sizes-on`).
- TRAIN FOUR (live 2026-12-19 09:08Z, main bfad5bba; verify:clean 08:49Z): TERRAIN's planet ground is ON for everyone and steps itself down on a slow machine (R8; `terrain/finish.ts`, `skydial.ts`), gas giants' belts, jets and storms, the siblings' fixes (stream detach, sound graph place, visualiser refused, live lines), MEDIA pictures, and the room's queue says what it holds (drive-room-queue-says: all lines but HISTORY + QUEUE, a known red of that lane's own). Left out because red on its own: HOME's LIFE/ENTROPY keys (`swarm/home-keys`, check-cyclical-home-show 7 failed).
- TRAIN FIVE (collecting 2026-12-19, `claude/see-it-train-5`; goes live with its push; each piece's own STATE line says what it does): the dwarf galaxies' sparkle (dwarfs-2), the ground steps down only on its own share of the time (2219199b), your room's playlist shelf PLAY and YOUR ROOM'S QUEUE (own-room-shelf), the WATCH LATER page (watch-later-2).
- ROOM KEEPS ITS PLACE (ae49f0c4, train six): after a reload your room's video waits, paused, where you left it (YouTube and files alike; it could read and save 0:00 when YouTube answered after the page took the room), and a room left paused never starts by itself. Proof: `scripts/drive-room-keeps-place.cjs` (11 visits, 8 planted bugs; old code 17 of 42 red; 62 things passed on the train), `Temp/check-youtube-early.cjs` with 24 planted bugs. Not covered: Vimeo, Twitch, Luke's server's player.
- HTTPS ONLY (R1219-01, train six; `next.config.ts`, `Temp/check-https-only.cjs`): plain http://debaser.site/<page> moves (307, no HSTS) to https://debaser.site/<page>, path and query kept, only when Cloudflare's own `cf-visitor` header says exactly {"scheme":"http"} and the host is debaser.site; no header (local servers, checks, machines), https, other hosts, /api and /_next never redirect, so it cannot loop. Undo: delete the one rule in `redirects()`.
- ROOM TITLE LINE (R1206-04, built on branch `l2-room-title`; goes live with its push): in a room window on a desktop, VIS, CANVAS, REMOTE, DEVICES and a new CHAT key sit on the title line right of the room's name, with no ruled lines; FIT and the window keys stay at the right. CHAT folds the chat column away (kept in this browser) and counts what others say meanwhile ([ CHAT 2 ]); the room's cog moves to the title line while it is folded. A window too narrow for one row gives the room keys a second row. Full screen, a floating picture and the phone keep the keys where they were. Proof: `scripts/drive-roomui.cjs` steps 8-11.
- WINDOW KEYS (2e52f6e6, 2026-12-17): HIDE, FILL and FULLSCREEN in the DEBASER OS window are three small marks in the title bar's right corner, as on every other window (`WindowKey`, marks in `pixel-marks.ts`). With the window filled they move to the end of the menu line. A new mark must also be listed in `next.config.ts`.
- CURATE (l2-curate-1, 2026-12-20): `/admin/curate`, Luke's account only: MEDIA's default feed 50 results at a time, each marked GOOD, INVESTIGATE (with a note) or HIDE by key or by 1, 2, 3; a second press takes a mark back; NEXT 50; marked ones are not shown again. Kept in `I:\DEBASER\media-curation\marks.json` on SERVER, no database. HIDE takes the result out of everybody's default feed (not a search): his own at once, a new visitor's at once, a returning one's from the visit after their browser has read the new list; [ HIDDEN: n ] at the foot puts one back; GOOD and INVESTIGATE change nothing by themselves: they are for tuning the ranker. Proof: `Temp/check-media-curation.cjs`, `scripts/drive-media-curate.cjs` (its own mock server, a feed of 160 more rows). Not proved: his own feed on the live site, signed in.
- THE FOOT HIDES (2026-12-22; Luke: "make the whole module bar come up like that setting in windows", "Bar goes too"): an arrow at the end of the dock (▼ hide, ▲ stay) and DOCK AND PLAYER BAR: STAYS / HIDES in PREFERENCES, kept in this browser. Hiding, the dock and the player bar are unseen and take no room; resting the pointer on the bottom edge half a second brings both up over the page, and they go when it leaves; Tab reaches them; nothing rises in fullscreen (`app/lib/ui/foot-hide.ts`, `dock/FootHideEdge.tsx`; mock drive `scripts/drive-foot-hide.cjs` 10/0). Known edges: UP NEXT's card and the notification balloon sit on the bottom edge while it hides, so a risen bar can cover them. KEYS IN THE PICTURE no longer stay up (a key pressed by mouse then any keyboard key held them for good; typing in chat woke them: `use-fullscreen-bar.ts`, drive-roombars part 3, red first) and its switch is in PREFERENCES too. Not looked at: Jellyfin's widescreen fit in fullscreen (waits for Luke's screenshot).
- ONE TAB STOP PER BAR (pushed 2026-12-23; Luke: "One Tab stop per bar"): TAB comes to a player bar once (PLAY the first time, then the last key used) and the next TAB leaves it; the arrows walk its keys; a slider keeps LEFT and RIGHT, UP or DOWN walk on; SHIFT + LEFT/RIGHT on a docked bar's name swaps; a floating bar's name and edges are their own stops (`app/lib/ui/bar-roving.ts`, `scripts/drive-keyboard-order.cjs`). Arrows walk only after TAB; after a click they stay the page's. THE DOCK is one stop the same way (built 2026-12-23, "Dock as one stop too"; NOT live until pushed): OS first, then the last key used. Open windows are still one stop per key.
- THUMBNAILS part 1 (899d5234, 2026-12-17): MEDIA reading rows keep the pictures the outlets send (Guardian, Aeon, Nautilus, Our World in Data, MAKE:, Hackaday, Wikipedia; NPR not yet): rows without a picture 258 -> 178 of 337; PeerTube search accepts Sepia's own picture. Parts 2 on: `I:\DEBASER\sessions\thinkers\THUMBNAILS\DESIGN.md`. Part 3 (l2-thumbs-3, 2026-12-22, on the picture helper `app/lib/web/pictures/`): a card with no picture (or a broken one) for a PeerTube video, a TVmaze show, a Wikidata film (TMDB poster, needs `TMDB_READ_TOKEN` on SERVER) or an Open Library book is asked of the helper by its id, never an address (`pictures/sources.ts`); catalogue PeerTube rows go to Sepia 20 at a time, then the video's own server; TAG STATION and the FOR YOU lane ask too (`ItemThumb`). Openverse sounds' wave was part 2's. Switch a method off by name in `off.txt` (`peertube`, `tvmaze`, `tmdb`, `book`). Proof: `scripts/check-web-pictures.cjs` (76 assertions, plants `batch`, `unlisted`, `looseid`, `order`).
- CARD WORDS POLISH (l2-polish-3, 2026-12-19): the page's card and the dock window's card now take the creator and the source from ONE rule (`cardNames` in `app/lib/web/card-words.ts`: a blank creator says nothing, a source that is only the kind word or the creator again is left out); a date more than a minute ahead has no age (`ageWords`); what keeps its whole width at a narrow size (the kind word, the age, LIVE) is decided in `card-words.ts`. Proof: `scripts/check-card-words.cjs` (65 assertions, plants red) and `scripts/drive-media-window-words.cjs`.
- MEDIA WINDOW CARD WORDS (MEDIA redesign phase 6, l2-mediawindow-1, 2026-12-19): the dock window's cards say what they are as the page's do: one words line `[KIND ·] who · from · age` (BOOK, PAPER, NEWS, LONG READ, TECH, ARTICLE lead where the picture does not say it; age "2 yr" or LIVE; long parts truncate, the kind and age stay whole), from one shared rule `app/lib/web/card-words.ts` (the page card takes its kind word from it too). Proof: `scripts/check-card-words.cjs` (49 assertions, the page's words fixed per kind) and `scripts/drive-media-window-words.cjs` (normal and dragged narrow). Not done: the page's per-kind picture shapes in the window.
- MEDIA WINDOW (R1205-10, `SPEC-media-window.md`, six stages). Stage 1 is live (2026-12-05, a3eed334): the dock's MEDIA
  key opens a 760x620 MEDIA window in place of the small one: one search box (its searches write no address), OPEN IN OS,
  a grid of big 16:9 pictures 2/3/4 across by width, UP NEXT and DOWNLOAD on the picture at 60% on a paper plate, one menu
  key (DETAILS is the page's pop-up). A 0.6 s rest grows the whole card in two steps to 8% and plays one muted preview in
  the platform's own player (none under reduced motion; no preview under save-data or touch); a press plays it (a video in
  your room's window); more cards load by themselves, LOAD MORE kept; once the pointer is over the grid, late answers wait
  behind MORE RESULTS so nothing shown moves. Luke kept 8% and 60% on a plate (decisions.md). Proof: drive-media-window
  60/0 on mock (red 2/20 on the old window; step 12 red 9 of 10 moved, then 0), verify:clean, `npm run read` of the dock
  words. Not checked: a real account's DOWNLOAD and UP NEXT live. Playlists are in YOURS since stage 4 (below).
  Stage 2 is live (2026-12-06, d926cb95 + 39d700e9; Luke: "Your room + WATCHING (Recommended)"): a pressed video plays in
  your room's window as before and the MEDIA window becomes its WATCHING page (BACK, PLAYING IN YOUR ROOM, SHOW YOUR ROOM,
  title, DETAILS, ALSO ON, COMMENTS AT <source>, UP NEXT IN YOUR ROOM from your room's queue, RELATED and MORE FROM as big
  cards, no preview while a video plays); once the room has opened, the two are set side by side and MEDIA comes forward;
  BACK or Esc returns to the grid's scroll and the pressed card. Proof: drive step 13 27/0 (red 8 FAILs on the old window),
  steps 6/7/13 41/0 after review fixes, verify:clean, WATCHING's words in the live script files.
  Stage 3 (filters) is live (2026-12-06): one FILTERS key in the search row (FILTERS · 2 says how many are on) folds open
  the page's rows under it, every row whole: WHERE FROM, WHAT KIND (with [ ● LIVE ]), SORT, LANGUAGE; each key writes its
  filter word into the box and searches (a key already on changes nothing). Typing a filter's value offers its values (in:you offers YOUTUBE), DID
  YOU MEAN sits in the heading's row (so a late one moves no card), the site's own files come first (DEBASER.SITE), and the
  heading says the search as the page does, even when nothing is found. The page's own list and DID YOU MEAN are now the
  same shared pieces (useFilterSuggestions, FilterSuggestions, DidYouMean); the page behaves as before, except that
  Esc in the box (page and window) now shuts the list and keeps the words (coordinator-1206). WATCHING's scroll
  carries the dock's strip class too (not measured). Proof: drive-media-window steps 14+15 33/0 (red first: no FILTERS key; rows cut; Esc emptied the box),
  checks:changed 77/77, verify:clean.
  MORE RESULTS says its number only once nothing more can come (R1205-24, live 6af1d361, 2026-12-06; Luke: "Yes, small
  fix (Recommended)"): on the MEDIA page, the phone and the MEDIA window, else just MORE RESULTS.
  Stage 4 (YOURS) is live (2026-12-06, 1acd1896 + 8ad70c4f): a YOURS key after FILTERS opens five keys, UP NEXT (lit
  first), PLAYLISTS, KEPT, HISTORY, YOUR YOUTUBE, as cards in the grid's place (the feed waits underneath); Esc or the key
  again shuts it; FILTERS and YOURS take turns. UP NEXT is your room's queue (WATCHING's card); PLAYLISTS is a card per
  playlist, a press opens its songs through QUEUE's own list (QueuePlaylists gained `only`, three lines, drawing as before
  without it); KEPT is your own kept pages (a press opens BROWSER); HISTORY replays from where you left it (a video sets
  the room and MEDIA side by side); YOUR YOUTUBE is the page's own. Signed out or a room guest: UP NEXT and HISTORY still
  show (both kept in the browser); PLAYLISTS, KEPT and YOUR YOUTUBE say "<LIST> NEEDS AN ACCOUNT" with the ACCOUNT words
  and [ LOG IN ] (coordinator-1206's defaults, in the SPEC's "Settled by default"). Proof: drive step 16 red first (no
  key; then 8 signed-out asserts on the old build), steps 13+16 62/0, checks:changed 53/53, verify:clean, YOURS's words
  in the live script files. Not checked: a playlist's YouTube cover in the test browser (blank there), a real account live.
  Stage 5 (LIVE AND MORE) is live (2026-12-06, 7f2ea087 + b9dcdba6, served from 241cd3b5): a search (or LIVE ONLY) shows
  this site's live rooms first, picture cards marked ● LIVE with [ ALL n ROOMS ] after the first row (joining a music room
  plays it in the bar, a video room opens it); a show or film opens its TITLE view in the window (the page's own row whole:
  every way to watch, seasons, episodes; fits at 520 wide); the tagged catalogue's finds follow the results as the grid's
  cards (WebCatalogueFinds gained an optional `listClass`; the page passes none); SERIES :: n EPISODES on a series' picture
  (none on a single video), SHOW / FILM and the year under a title; [ STREAM ART ] ends FILTERS (after ALSO: in the last
  row) and shows the room drawings shelf in the grid's place. In TITLE and STREAM ART the first Esc goes back to the grid at
  the same scroll spot, the next shuts the window. The MEDIA page no longer warns "same key" (its live rooms and finds keyed
  apart). Proof: drive step 17 red first (20 FAILs), 46/0 on the real code after the Esc fix 49d69068 (rooms and a drawing
  seeded on mock), the same-key assert caught red with the old keys, full drive once, verify:clean, the words in the live
  script files. Not checked: a real account's live rooms live.
  Stage 6 (FINISH) is live (2026-12-06, fdfc2dc9 + a432303f, served from a432303f): no card previews while a video plays
  (on the floating player unless its player says paused, or in the room the stream window shows while it plays a video;
  `app/lib/web/use-video-playing.ts`); a DEBASER.SITE answer that comes after the cards waits in the heading's row as
  [ DEBASER.SITE :: n ] and moves no card, pressed it shows the files first (window only; the page is coordinator-1206's
  card). Every view at 390 wide (feed, FILTERS, live rooms, the 5 YOURS lists, both TITLEs, STREAM ART, WATCHING) has no
  sideways scroll and no cut-off key, and each view's last line clears the dock in a filled window (drive steps 18-19).
  Proof: step 18 red first (5 FAILs), steps 14+18+19 102/0, full drive 263/1 (the known pasted-address flake), verify:clean,
  the key's words in the live script files. Not checked: a real YouTube player pausing your room (the test browser refuses
  its script: the drive pauses the room's record as another device would). Seen: the SERIES label runs under the length
  badge on a series card (stage 5's); at 390 the search box squeezes (R1206-15, phone backlog).
- DOWNLOADS + PLAYLISTS (R1201-41/42/43/44, `SPEC-downloads-playlists.md`, seven pushes): the PLAYLISTS shelf on a
  profile, under LETTERS, is live (cc5e8265, then 8d88d769, 2026-12-02). Each playlist has a [ PRIVATE ] / [ PUBLIC ] switch
  for its owner (all start private; `music_playlists.is_public`, migration applied). Anyone else sees only the owner's
  public ones, read-only; signed out, they show with [ LOG IN ] TO PLAY THESE. Guest accounts see no playlists, even public
  ones ("guests stay out"). af81ba88 (the shelf keeps whose lists it read) is a defensive guard, not proved red: Next
  remounts the page per profile address, so the stale list can't show through the site.
  DOWNLOAD (push 2a) is live (dfa22cb3, 2026-12-04). Signed in, a MEDIA row's opened area has [ DOWNLOAD ] beside
  LETTER│PLAYLIST. Archive, Commons, Openverse, podcast, LibriVox, PeerTube and book files pass through the server
  (`/api/web/download`, kept nowhere) to the browser's own download. An audiobook in chapters comes down as its Archive zip.
  YouTube, Vimeo and Twitch are made on SERVER first (push 3, below). A press gets a one-use ticket (2 minutes, only with the
  short claim cookie its press left; on /privacy). Limits: 2 at a time per account, 6 on the server, 4 GB and 60 minutes
  each. Every hop is held to the platform's hosts, and every socket to public addresses as it is dialled (no SSRF into
  SERVER's network). Proof: `check-web-download` (169), 22 mutants red, `drive-web-download`.
  DOWNLOADS (push 2b) is live (c1b6c55c, 2026-12-04). Signed in, [ ⤓ DOWNLOADS ] sits under HISTORY on the side panel,
  and Ctrl+J opens and shuts it from anywhere (taken from the browser; signed out it is left to the browser). The window
  lists what came down through the site in this browser, newest first (500 kept, KEPT per account, cleared on sign-out):
  the title (opens it on MEDIA), where from, as what, when, SENT or FAILED with the reason, and FETCH AGAIN, ×, CLEAR ALL
  (asks first; only the list, never the files). Like MUSIC, QUEUE and HISTORY it opens to the left of the side panel with
  its key in sight (R1204-04, live 3427828f, 2026-12-04: `app/lib/ui/beside-panel.ts`, the DESK's pattern; a window
  dragged by hand stays put; `drive-shelf-windows` 24/0, red on the old code). Proof: `drive-downloads` 13/13 (Chromium and Firefox 161), `check-downloads-log` (28, 11
  mutants red), `check-downloads-render` (3 mutants red), b5 red with `--mutant noaddress`. A sign-out without a reload
  emptying the list is reasoned from the code, not driven.
  YouTube, Vimeo and Twitch (push 3) are live (1d72c21a, 2026-12-04). yt-dlp and FFmpeg sit on SERVER in
  `C:\DEBASER-TOOLS` (Luke: "Yes, install both (Recommended)"; `npm run tools:update`, checksum-checked, run by hand,
  never on a schedule). Such a row offers VIDEO (up to 1080p MP4), AUDIO and MP3. SERVER makes the file first: the key
  and the DOWNLOADS line say ASKING / FETCHING FROM YOUTUBE 41% (with a bar) / PUTTING IT TOGETHER / MAKING THE MP3, then
  the browser saves it through the same one-use ticket. Limits: 2 jobs per account, 3 on the server, the folder capped
  at 20 GB, a finished file kept 30 minutes and deleted once fetched; another tab hears it was handed over. Proof:
  `check-download-jobs` (89, 13 mutants red), `drive-downloads` a-j with the real tools on a CC BY film (tmp empty
  after); live, `/api/web/download/jobs` answers 401 signed out. The side panel's [ ⤓ DOWNLOADS ] key shows how far
  it has got with the window shut (R1204-14, live f2e9f681, 2026-12-04): "42%", "…" before the server knows, "2 · 30%"
  for two (the slowest); gone when the job ends (`check-download-badge`, 5 mutants red; `drive-download-badge` 13/0).
  LUKE'S SERVER (Jellyfin) waits on its hidden user ("Later, not now").
  IMPORT 1 (R1201-43, build 4) is live (f724a0d1, 2026-12-04). The owner's PLAYLISTS shelf has [ IMPORT A PLAYLIST ]:
  paste a YouTube playlist link, "Artist - Title" lines or an Exportify CSV, READ, and each song becomes a numbered
  section with the best 3 YouTube versions (spotDL-style matcher, `app/lib/playlists/match.ts`; through the keyless
  InnerTube search MEDIA uses), each with PLAY (floating player, in the window) and PICK; MORE, SEARCH BY HAND, ▲▼,
  INCLUDE/SKIP, a name; SAVE PLAYLIST puts it on the shelf PRIVATE, with [ RE-PICK ]. The draft is kept in this browser
  until saved. A failed ask says so with MATCH AGAIN; one the site never answers is given up on after 30 s. No database
  change (`from` rides in the playlist's items). Proof: `check-playlist-import` (110, 23 planted bugs red),
  `drive-playlist-import` 12/12 on mock data; live, `/api/playlists/match` answers 401 signed out.
  IMPORT 2 (build 5) is live (bdfb2c93, 2026-12-04): each song's versions now come from YOUTUBE MUSIC (official audio,
  with the album: SAME ALBUM), YOUTUBE, the INTERNET ARCHIVE (a sound file, played from the site's own address) and
  DEBASER (the site's own songs, matched in the browser), each line naming its source; asked at once, each held to its
  own deadline; a song with nothing while a source failed says FAILED with MATCH AGAIN. An Archive or site pick saves by
  its track id. No database change. Real answers proved on a local dev server as TEST ACCOUNT A: 3 songs, the right
  top match each, 1.4 s a batch, 0.2 s asked again (`Temp/ip2-real-proof.cjs`); `check-playlist-import` 167 (12
  planted bugs red), drive 14/14. The archive.org load (about 4 requests a song, held by the route's limits and its
  half-hour memory) is a risk named, not changed. Jellyfin left out ("Later, not now").
  Build 6 LINKS is live (aae6550e, 2026-12-04): a public Spotify or Apple Music playlist or album link pasted into IMPORT
  is read by SERVER from the platform's own page (`app/lib/playlists/read-pages.ts`, Spotify's embed ported from
  spotify-url-info, MIT, not installed; `/api/playlists/read`, signed in only, kept 10 minutes) and matched as any list.
  The risk is named once on the FROM screen (their pages can change; pasting lines or a CSV always works) and every
  refusal ends with that way. Spotify's page shows 100 songs at most (a note says so); Apple's tells its full count.
  No database change. Real answers on local :3374 as TEST ACCOUNT A: 50 songs in 0.26 s (Spotify) and 1.3 s (Apple),
  100 of 150 marked partial, 0.15 s asked again; `check-playlist-import` 226 (14 planted bugs red), drive 16/16; live,
  `/api/playlists/read` answers 401 signed out. The extension half (private lists) is a brief held for BROWSER after
  Luke's store steps, with 2 questions for him.
  Build 7 PLAYLIST DOWNLOAD is live (0a10c7ab, 2026-12-05): [ DOWNLOAD ] on a playlist gives the playlist file (.m3u8)
  or a plain list, made in the page, or a zip of the songs made on SERVER one at a time (ZIPPING SONG n OF m; the songs
  numbered, the playlist's own .m3u8, MISSING.txt naming each song left out and why; stored, no package). 50 songs a
  zip (longer lists in parts of 50), one zip at a time an account inside the 2-a-account / 3-on-the-server limits, 300 MB
  a song. Site songs are held to the one configured storage host and bucket, and the download still dials only public
  addresses. The pressing page stops its zip as it closes (keepalive), a zip no page asks about stops after 90 s, and a
  stop kills yt-dlp's process tree and deletes its part-files. No database change. Real proof on local :3374 as TEST
  ACCOUNT A: 5 songs in 22.8 s, 43.2 MB, one in MISSING.txt, SERVER's CPU 61% average; a stop mid-song left nothing.
  `check-playlist-download` 93 (19 planted bugs red), drive 20/20; live, `/api/playlists/zip` answers 401 signed out.
  Not checked: a signed-in zip on the live site.
  HEAL A PLAYLIST (R1205-22; Luke, 2026-12-05: "Build it (Recommended)") is live: an imported playlist on the owner's
  shelf has [ CHECK SONGS ] beside RE-PICK. Only on the press, the site asks YouTube's public oEmbed once a video (only
  the ids leave, at most 50 an ask, signed in, the match route's limits; no redirect followed off YouTube) and says
  "N GONE", "ALL THERE" or "N NOT CHECKED: TRY AGAIN LATER" (an answer other than 401/404 is never called gone).
  [ FIND ANOTHER ] opens it in IMPORT with each gone song marked GONE FROM YOUTUBE and looked for again by the best-3
  matcher, the gone video never offered; the order stays; SAVE writes the fix in place. Nothing stored, no database
  change. Proof: `check-playlist-heal` 56 (6 planted bugs red), `drive-playlist-import` 21/21 on mock.
  Not checked: a real oEmbed answer for a removed video on the live site.
  KEEP THE VERSIONS (R1206-06 push 1, SPEC-playlist-versions.md) is live: SAVE in IMPORT now keeps each song's match
  score and reasons and up to 4 other versions, best first, inside the playlist's items (no database change), and
  RE-PICK brings them back with the pick on its real score. One guard checks them on every read, for both data
  sources. Nothing new on the shelf yet: MATCH %, VERSIONS, TRY and the fallback are push 2. Proof:
  `check-playlist-versions` 64 (14 planted bugs red), `drive-playlist-import` 22/22 on mock (new step j2: an import saved
  before keeps FIND OTHER VERSIONS). 500 songs with their versions: 628 KB a row.
  SEE THEM, USE THIS, FALLBACK (R1206-06 push 2) is live: an imported song on a playlist shows MATCH 92% and a folded
  [ VERSIONS (3) ] (each version's own % in a fixed column, then source, channel, length, reasons; TRY for anyone who can play, USE THIS for the owner, saved at
  once). When the version playing in your room won't play, the room plays the next best at once with "<TITLE>: THE PICKED
  VERSION WON'T PLAY, PLAYING THE NEXT BEST" (4 tries, never one twice a visit, nothing saved); the owner's row says
  WON'T PLAY with FIND ANOTHER. No database change. Proof: `check-playlist-versions` 101 (10 more planted bugs red),
  `drive-playlist-import` step n (red with the fallback off; also the MEDIA window's YOURS > PLAYLISTS), `drive-roomui` 2
  and 4 (4's two dock-key lines red on main too). Not covered: a song the bar plays
  with no room; on the mock profile the shelf's PLAY reached the room empty (older behaviour, as drive-profile-playlists notes).
  KEEP OFFLINE (R1205-23 LISTEN OFFLINE push 1, SPEC-listen-offline.md) is live: [ KEEP OFFLINE ] beside DOWNLOAD on every
  playlist row, in a MEDIA row's opened area (a video: SONG ONLY or VIDEO, each "ABOUT 40 MB" from its length) and in a song's
  menu keeps it in this browser (OPFS, per account, 2 GB for songs and videos together), one thing at a time through
  DOWNLOAD's own paths. DOWNLOADS (Ctrl+J) has a KEPT OFFLINE part: by playlist, sizes, "1.2 GB OF 2 GB", [ × ], [ FREE
  SPACE ], MADE ROOM and NOT KEPT lines. A kept playlist follows its playlist on each visit. Push 2 (PLAYS EVERYWHERE): kept
  things play from the browser, online or not (the bar; a kept video in the floating player with no connection), marked KEPT on
  playlist, MEDIA and QUEUE window rows (R1206-22); offline the bar passes over what is not kept and says "OFFLINE: PLAYING WHAT IS KEPT (12 OF 30)";
  signing out stops whatever plays the keep and lets its addresses go; on a MEDIA window card KEEP OFFLINE is in DETAILS, off
  the picture (R1206-18); `drive-listen-offline` 13/13 (your room's queue offline too), `drive-card-keys` 3/3 (each red
  planted). Push 3 (KEEP ON THIS PC): in DOWNLOADS the person picks a folder of their own (Chrome, Edge, Opera); every kept
  thing is a plain file there with each playlist's .m3u8, read back if the browser loses its copies; nothing in it is ever
  deleted or written over. Push 4 (OPENS WITH NO CONNECTION): once something is kept, any address opened with no connection
  shows the OFFLINE page (`app/offline/`), which lists what is kept and plays it (tried once on the live site). Push 5: with
  SERVER off, the asleep page there has [ PLAY WHAT YOU KEPT ]; `drive-listen-offline` 19/19, `check-listen-offline` 94. No database change. Proof of push 1:
  `check-listen-offline` 43 (18 planted bugs red), `drive-listen-offline` 6/6 on mock
  (red with made-room files left behind). Not covered: a real yt-dlp job, a real Archive host's answer to a page reading it.
- STARFIELDPLUS-4 (R1201-14, `SPEC-backgrounds.md` "STARFIELDPLUS-4"): step 1 NEVER LOST is live (9f999a98, 2026-12-02), with
  R1201-11 push (b): rolling out on a followed sun backs away to a disc of the whole cloud with a small dotted bracket on that
  sun, and never drops it by itself (ESC or a click on empty sky leaves); RUSH draws its repeats as far stars out to 1800.
  Step 2 A STAR TO CLICK is live (61041c75, 2026-12-02): a far coloured star clicked flies to that system; in a visit another
  star clicked is flown to; the star followed, clicked out in the PULL-BACK, flies back down to it; the wheel jumps to a far
  star only from the open sky or the PULL-BACK. Speed: judged on the gaming PC (check-starfieldplus, green); the SERVER
  figures in the SPEC were taken under load and are for reference only. R1201-40 push 3 is live (c73d2a9f, 2026-12-02; Luke's
  "Skyline (Recommended)" and "Thin, thicker on giants (Recommended)"): following a planet the wheel goes on past 0.2 to 1.1
  radii out, the view tipping up so its edge lies a third of the way down; close up it is drawn at its true size and lit as the
  cap truly seen (day under you: lit ground, glowing skyline; night: dark); air by size (giants 3-5% of the radius, middling
  1.7%, small 0.8% or none) as a sunny-side rim in three shades, a haze and a thin twilight band, only once 3/4 of a cell thick.
  Speed on SERVER (machine alone, same planets): SKYLINE 8.7-9.2 ms a frame against live's 11 ms at 0.2; every view is over
  8 ms on SERVER, old code too; a small planet at 0.2 costs about +1.4 ms (now drawn at its true, bigger size). R1201-40 push 4 is live
  (c9d0b184, read on debaser.site 2026-12-04; Luke's "Gentle (Recommended)"): the zoom follows the wheel on a spring (4%
  overshoot at most); each body's detail changes as a ripple from its middle out over 0.4 s; the far systems ripple from the
  screen's middle out; zoomed onto a system the eye adjusts (dims on a sudden bright change, at most one step per 0.2 s, back
  in 1.2-1.5 s). Speed judged on the gaming PC (check-starfieldplus green; full rush 5.4 ms at 1920). R1201-40's close-zoom
  rest and the night-side texture (R1202-08) are folded into STARFIELD DESCENT (R1204-02, `SPEC-starfield-descent.md`, Luke
  2026-12-04 "Plan is right"). DESCENT push 1 is live (8435ddeb, nothing on screen changes): every planet and moon has its
  kind, parent, orbit layer, air, rings, day, axis and distance from its sun (`app/lib/backdrops/starfieldplus/bodies.ts`, a
  seed of its own), and five odd systems are set by hand: 0 a ringed giant with 9 moons, 7 a bare metal world, 14 an anomaly,
  29 a twin star, 3 a double planet. The sky doesn't read it yet; `node scripts/starfield-bodies.cjs <n>` prints system n.
  DESCENT push 2 is live (bef9a742, read on debaser.site 2026-12-04; nothing on screen changes): STARFIELDPLUS runs on its
  own background thread, as FLUID does (the page keeps the clock, pointer, keys and MUSIC's loudness; the still frame stays on
  the page; a browser that can't hand a canvas over draws on the page as before). PHOTO's picture is made on the thread and
  saved by the page through the app's own save; the 800 ms guard stays on the page. The page's main thread, measured ALONE
  on SERVER (i5-8500, heavy-step claim alone:true, nothing beside it): 1920x1080 663 -> 31 ms of work a second; 1366x768
  430 -> 29 (60 frames a second both ways, thread and page). drive-starfieldplus reads the screen now (a handed-over canvas
  can't be read): `--nothread`, `--skip music,galaxy,warp,rush,pan,powers` (its counts drift since push 4, and PAN's "a
  click on a sun" and POWERS' "a press makes a sun" are red: all on R1204-08).
  DESCENT's frame budget (SPEC "Budget", alone on SERVER, 1366x768): OPEN 5.30, RUSH 6.45, SYSTEM 3.05, SKYLINE 5.39 ms;
  every later push stays within 4 ms of it. DESCENT push 3 is live (0c995ad8, the first visible push): on a visit each moon's
  path is a faint dotted ring (about a sixth of its planet's colour, fading in by size; at size 5 most cross the planet's
  face), and a MAN-MADE switch (UNIVERSE tab, off by default, Luke's "One MAN-MADE switch (Recommended)") gives rocky and
  metal worlds with air 2-5 satellite rings and sometimes a station ring, each with one moving light (lights and trails
  only). `app/lib/backdrops/starfieldplus/layers.ts`; no measurable frame cost (SYSTEM 3.07, SKYLINE 5.28 ms).
  DESCENT push 4 is live (4b3a9dbd, "Into the air"): at a planet followed, the wheel goes on past SKYLINE about 7 notches,
  down to 1.03 radii; the view tips to look across the planet, and over the horizon come a haze band and up to 3 dithered
  bands in its colours (thinner by night and for thin air, none on an airless world), rippling in. ESC down in the air climbs
  back to SKYLINE first; the next leaves. `app/lib/backdrops/starfieldplus/air.ts` (AIR.on gate). Also fixed there: close up
  beside a window the planet's face filled the screen (live since SKYLINE); the camera is now aimed exactly, close up only.
  Alone on SERVER, same 1366x768 window (456x256 cells): OPEN 5.16, RUSH 6.38, SYSTEM 2.97, SKYLINE 5.47; in the air 5.10 by
  day, 4.04 by night, 6.59 with the wheel moving. The drive's `--skip air` leaves out its section.
  DESCENT push 5 is live (16abc2a5 + 7a1de8a5, "Climate and weather"): every planet with air in the system visited keeps
  its own weather (a 16 x 32 grid of heat, wind, water, cloud and storm, `app/lib/backdrops/starfieldplus/climate.ts`,
  WEATHER.on gate), stepped on the sky's steady clock from the planet's own air, sun, season and spin, held to what those
  conditions alone give (Luke's "Combination of 1 and 3"); cloud banks and storms drawn on the disc and in the air, none on
  an airless world. TIME and BACKWARDS don't move the weather (a known limit). The clouds read their grid once per 2x2 dots
  (under 1% of dots differ from per-dot, all on edges). Alone on SERVER, 1366x768, weather on/off: SKYLINE 7.62/5.46, in the
  air 6.87/5.39 at the bottom, 8.31/6.68 with the wheel moving; at most +2.56 ms on any view (budget 4).
  DESCENT push 6 is live (75e4e389, "The sky"; Luke's "Same + lightning", "Lights and trails only"): below SKYLINE the
  planet's sky has lights of its own (`app/lib/backdrops/starfieldplus/sky.ts`, SKY.on gate): lightning flickering inside
  its own storms (none in calm), meteor streaks (about six times as many by night), and with MAN-MADE on single-cell
  satellite glints, blinking crossing lights with dotted contrails that drift with the local wind, and now and then a
  missile seen only as a dotted smoke arc with one warm cell while it burns. It fades in from SKYLINE. Nothing is drawn as a
  shape: the check measures it from what is drawn (no cluster over 6 cells in an hour of sky). Costs nothing measurable
  (alone on SERVER: bottom of the air by night with MAN-MADE on, 5.34 ms with the sky on against 5.25 with it off).
  R1204-08 is done (0c1cd538, 2026-12-05): `scripts/drive-starfieldplus.cjs` passes whole with no --skip on a busy SERVER,
  every assertion as strict as before (the warp read at full speed off the browser's frame stream; drags read once drawn; a
  drag and a rest weighed over the same exact 400 ms; a warp press that flew to a far star caught by the window's meter; the
  brightest patch taken for a sun; NOVA from a CLEAR). Later STARFIELD pushes get the full drive.
  DESCENT push 7a is live (6719f9ab, read on debaser.site 2026-12-06, "THE GROUND", with R1202-08): at the bottom of the
  descent onto a rocky or metal world with air, its own map seen low across (`starfieldplus/ground.ts`, GROUND gate): seas,
  coasts with a dotted surf line, hills shaded by the sun, haze toward the horizon, rippling in from the middle out. Its night
  side is dim; with MAN-MADE on, single-dot city lights on low land (thicker along coasts, a scatter far off) and boat lights
  with dotted wakes near coasts. Close up, a planet's night side keeps its patches or bands very dim (R1202-08); the open sky
  is unchanged cell for cell. Alone on SERVER, ground on/off on the same sky: +2.2 to +3.6 ms (budget 4). Drive 33 passed.
  `check-starfieldplus`'s speed rules are judged on a worker (red on SERVER, as before; green alone on the LAPTOP).
  The 7a sweep (2026-12-06, from Luke's shots of the ground): low over the ground the horizon stays on screen (B3); the
  ground's ripple shows under the night side (B5); moons behind the followed world's horizon are hidden by it (B9); a sun
  bigger than the screen is drawn whole, with no straight vertical cut and no staircase edges (B11, `closeup.ts`). Held by
  `check-starfieldplus-descent` (each fix's mutant red) and the drive's sweep step. B10 (three dark pink dashes in the air)
  is not reproduced and stays open (lead: AFTERGLOW over bare cells). The same smoothing for big neighbour planets: not now.
  Next: DESCENT push 7b (gas giants' cloud tops, anomaly patterns, rings); R1204-26 (the drive's --shots ORBITS flake; one
  MUSIC "paused, the sky rests" miss on 2026-12-06 to look at too). R1201-14
  steps 3-6 go to a second STARFIELDPLUS-4 lane (coordinator, 2026-12-05; engine hooks are requests to STARFIELD).
  Step 3 THE DEFAULT has been live since R1201-34. Step 4 THE LOADING SCREEN is live (2026-12-06, Luke: "Yes, as pictured"):
  the first page of a visit on STARFIELDPLUS opens on the sky alone, DEBASER, [ ENTER ] and OR PRESS ANY KEY low on a black
  plate, the sky flown in to a system (A BIG ONE, until STARFIELD's `arrive`); a click, tap or key enters and reaches nothing
  under it; the windows fade in over 0.6 s. Never in a frame, on /m, on a sign-in's return, for the same visit, over a profile
  in its owner's other background, or in a test browser unless it sets `debaser.gate.drive`. `app/lib/ui/gate.ts`; drive
  `scripts/drive-starfield-default.cjs` (A-C, red under four planted faults). Step 5a PRESENTABLE is live (2026-12-06): a
  machine that can't keep STARFIELDPLUS at 50 steps a second steps down once, quietly (fewer systems, then a dot one bigger),
  for that page only, never saved, never for a reader who moved its knobs or while a profile's look is worn
  (`app/lib/ui/sky-ease.ts`, the store's EASED layer). Step 5b dropped (an idea kept for STARFIELD). Step 6 IDLE TOUR is live
  (2026-12-06): after 3 minutes untouched the sky pulls back and travels on to another system, then the next every 60 s; any
  touch, key, wheel or mouse move stops it; never while hidden, behind the loading screen, for reduced motion, on another
  background or while anything plays (`app/lib/ui/idle-tour.ts`). Drive parts D and E (E on a browser slowed 12 times, since
  the software renderer keeps the sky near 60 on SERVER). Left: swap 'big' for STARFIELD's `arrive` when it is live.
- ANDROID APP, the master brief (R1201-21, `SPEC-android-master.md`, `docs/android/`): the discovery report is written
  (2026-12-01) and nothing else: no app code, no download, no database change. It recommends a small real Android app
  around the site (the `/m` phone layout inside it, native parts added one at a time: sound with the screen off, a
  DEBASER entry in the share menu, its own BROWSER, kept books, pings, a REMOTE pad) beside site work that needs no app
  (devices that show what the others are doing, the phone as a remote). Luke answered the first four questions on
  2026-12-01 ("1A 2A 3A 4A": a real app grown in steps, build tools on the gaming PC, Google sign-in through the
  phone's account sheet), then chose no emulator ("Use my phone over Wi-Fi"), the id `site.debaser.os` and his key in
  a new folder on SERVER. The stage 1 plan is `docs/android/STAGE-1.md`. Steps 1 and 2 are done: the build tools in
  `G:\debaser-android\` on the gaming PC (every download checked against its publisher; Google's licence accepted on
  his yes), and the app in `android-app/` **builds** there (a test copy and an unsigned real copy). Step 3: the
  coordinator accepted the plan; the app's rules are checked on the PC (96 checks, `gradle checkRules`), the test copy
  has a SEND LOG key, and two test installs (A, the self-test; B, the live site) are built and waiting with a 12-line
  list for him (`docs/android/PHONE-CHECKLIST.md`). The site's half of the bridge (`app/lib/shell/`) is built and checked
  but not on `main`: the structure check refuses an unused module, so it lands with the first of the two hook-ups
  (music bar, phone layout) as a patch (`docs/android/HOOKUP.md` section 7). On his yes both test installs are in his phone's Downloads (2026-12-01, copied by the
  coordinator, checksums read back), for his own tap; the SEND LOG catcher is in Termux's own folder on his phone,
  and the signing tools are in `C:\debaser-sign\` on SERVER (no PATH change). **The app has not run anywhere yet.**
  2026-12-02: Luke skipped the phone test ("continue until i have an app i can just use and freely test"). The one
  real gap was Google sign-in (Google's page left the app). Now built and checked (119 rule checks, red-first proved):
  the phone's own Google account sheet, both halves. The site half (`signInWithGoogle` and `linkGoogle` in
  `supabase-auth.ts`, routed to this card by the coordinator; reviewed) changes nothing in a browser. On his yes (A)
  the sheet's libraries were downloaded to the PC (9.2 MB, checksums in `android-app/gradle/verification-metadata.xml`)
  and **test-C** (the live site plus the sheet, 8,398,558 B) is in his phone's Downloads (D), not installed. Google
  refuses the sheet until he adds the app's Google Cloud entry (B, "Later"); until then the page tells him in plain
  words to sign in with his email address and password. His key and the real signed app (C) are "Later". The first
  frame uses the site's theme colour instead of black. check-privacy-defaults and check-private-streams were not
  judged for this push (no `.env.test` in the android worktree); they test stream privacy, not sign-in, and the
  coordinator accepted them as not affected (2026-12-02). Later on 2026-12-02 (Luke: "save all of my steps for later
  and do as many as humanely possible ... so once i do my steps i can also test it in on burst"): the app picks files
  for the page, plays video full screen and saves downloads (no new library; 144 rule checks); the music bar tells the
  app what plays and takes its lock-screen keys (proved against a pretend app, 20 checks, red first); sign-out makes
  the phone's Google sheet forget. The real app is built unsigned and waits in `I:\DEBASER\android\` with the signing
  script; his whole sitting (key, sign, Google entry, install, 17 test lines, 2 of them optional) is one sheet:
  `I:\DEBASER\sessions\handovers\android-burst-sheet.md`. Then the app learned to wear the person's theme (the
  screen behind the page, ASLEEP and the clock strip follow the theme picked on the site; only the theme's name
  crosses; the very first moment of a start stays the default colour). R1202-13: the site's own page-made saves
  (BEATBOX song files, ANIMATE's SAVE FILE, the sky's PHOTO) go to the phone's Downloads in the app (up to 32 MiB,
  Android 10 and later; a browser downloads as before). Luke signs and installs with one double-click,
  `C:\DEBASER-SETUP\RUN-ME-android-sign.cmd`. The record: `docs/android/RECORD.md`.
- THE APPROACH (`/omega/approach`, 2027-01-01): CYCLICAL OMEGA's first step of the live web, at an address of its own that no other page links to: a great rope of the web, the wheel goes in and out, a drag
  (or the arrow keys) goes round it, `[ BACK ]` goes to the front page. Drawn on a thread of its own by WebGPU, else WebGL, else plain sums (`?by=compute|card|kernel` forces one): `cloth-*.ts` and `cloth.worker.ts`
  in `app/lib/backdrops/cyclical`. The woven cloth lies on SERVER in `I:\DEBASER\web-cloths\90-1` (4,734 files, 112 MB; never delete it) and comes through `/api/omega/cloth`: 3,000 files a minute and 15,000 a day
  for one address. Sixty a second where the computer holds it, else an even thirty; where not even that, larger dots (up to 6 px), once, kept for 30 days. Measured on Luke's laptop in a window: 5 px, sixty, 2 late of 3,608.
  It takes some 390 MB more than the site. `check-omega-approach` with its plants, `scripts/drive-omega-approach.cjs` (needs the cloth in `OMEGA_CLOTH_DIR`).
- THE DISC (`/m/disc`, 2027-01-01, `docs/disc.md`): a phone version of the site that one plays like a record; what a phone gets by default (AUTOMATIC; one line puts `/m` back: `AUTOMATIC_OPENS`, `check-disc-default`), `/m` stays with OLDER PHONE VIEW;
  `/m` is unchanged. Two sides of eight places, turned by a thumb; a place opens by coming nearer to the
  record, which then is gone: the place has the screen, its parts and HOME in its head, and the head pulled down brings the record back. The screens on it are the phone's own (`app/m/**`), so it has no data of its
  own: no database change. Proof: `check-disc`, `check-disc-inside`, `check-disc-render`,
  `scripts/drive-disc.cjs`, `scripts/drive-disc-inside.cjs` (each part a run, side by side).
  On trial behind `?sky=1`: THE SKY, the site's light backgrounds and OMEGA's hole round the record (`check-disc-sky`, `scripts/drive-disc-sky.cjs`).
- ROOM on THE DISC is the seat (2027-01; `docs/phone.md`, "ROOM, the seat"): the film large, a flick down and it is small with the chat under it, the newest on top; COMMENT AT 3:12 beside SEND leaves the words at that
  moment, kept as a plain line that begins with it (`remarks.ts`), no database change. The older layout is one line away (`FOR_ALL`). Sketch A at `?try=a` until about 9 January, then `rooms/try/` goes.
- FORUM on THE DISC is one page (live 84bfef7e4 and 45eccc583, read 2027-01-01; `docs/phone.md`, "FORUM, one page"): what is new on top, every post whole with its answers and a
  line to answer on, a foot line with New post, HOME and FIND. `/m/forum` (OLDER PHONE VIEW) is the list it was; one line puts that back on the record (`ONE_PAGE`, `ForumPlace.tsx`).
- PHONE LAYOUT and the Android app (R1130-71, `SPEC-android-app.md`, `docs/phone.md`): steps 1-2 live (2026-12-01):
  `debaser.site/m` is the phone's own layout: an OS home of tiles (every desktop module has one; long press pins it),
  a thumb bar (HOME + MEDIA, STREAM, MY MUSIC, FORUM by default, EDIT BAR changes it), a mini-player, sign-in, the
  PRIVACY first look and SETTINGS (themes). Step 3 and R1201-18 (2026-12-01, live 2f8b8ffb): the phone view is the
  default on phones (`proxy.ts` reads the browser's own phone report, never the width): `/`, `/account` and `/media`
  forward to `/m`; `/forum` forwards to `/m/forum` since a4e4ef65 and every other address stays the desktop page; Chrome's "Desktop site" box gets the
  desktop. A DESKTOP key on every phone screen's top line, LAYOUT (AUTOMATIC / OLDER PHONE VIEW / DESKTOP VIEW) in the
  phone's SETTINGS, [ PHONE VIEW ] in the desktop's title bar; a sign-in that does not finish shows a screen with ways
  on, never a dead end. The LAYOUT row in the desktop PREFERENCES (R1201-18 commit 3, live 0807315b, 2026-12-02): one
  line under BACKGROUND, [ AUTO ] [ PHONE ] [ DESKTOP ], kept in this browser only. A shared link that opens a desktop window
  (R1201-18's last piece, live f71e3787, read 2026-12-06: a phone asking for `/forum?search=moon&utm_source=x` is served
  `/m/search?q=moon`) takes a phone to that window's own screen: a letter, REPORTS, YOUR DESK, the ARCADE and its
  invitations and challenges, a room, MY MUSIC, the QUEUES, SEARCH; only the window's own words go with it. A private
  room's link, a room not on yet and VANITY keep the desktop page; link previews (WhatsApp, Discord, Slack, Telegram,
  Facebook) always get the desktop page (`app/lib/phone/window-words.ts`). The layout
  presses forwarded to https://localhost:3000 on the live site until 4764bc7b (live and read 2026-12-01; the cookie was
  written, the press landed on an error page). Tiles for places not built yet (DESKTOP tag) open the desktop
  page in one tap. Step 4a (2026-12-01): MEDIA on the
  phone, `/m/media`: a pinned search box, chips, the feed as cards with PLAY, QUEUE and the desktop's NOT FOR ME / MORE
  LIKE THIS presses; a video plays in its card and moves to a small tile above the music bar when scrolled away; a phone
  opening `/media` (or a search) lands there, any other `/media?...` link stays the desktop page. Its ranked feed, search
  rules, search state and live merge are the desktop's own code, not a copy (R1201-12 30f064f5, R1204-10 f2582264 and
  2dda68f5), so both draw the same rows in the same order. Step 4b (live
  29a07e59): KINO and media server titles are cards with their facts and WATCH ON THE DESKTOP PAGE, and a YOUR YOUTUBE
  chip shows the channels and likes (LINK / IMPORT / REFRESH / UNLINK). The phone screens don't wear the constitution
  yet (readable in all eight). Step 5 (live 9128864d, read 2026-12-02): MY MUSIC on the phone, `/m/music`, seven
  tabs (NOW PLAYING, QUEUE with move up/down and take out, FILES AUDIO with PLAY and QUEUE, and the rest); `/m/queue`
  forwards to its QUEUE tab; the phone's art slots are watched. Live 822bf6b5 (read 2026-12-02): the phone feed folds
  FROM YOUR BROWSING (6th and 13th of each 12) and KEPT IN BROWSER (10th) in the desktop's places; step 6, STREAM on
  the phone (`/m/stream`, the live rooms as cards, GO LIVE) and a room full screen (`/m/room/<id>`, the desktop's own
  room inside, LEAVE), and a phone opening `/stream` lands there. Live a4e4ef65 (read 2026-12-02): HISTORY's PLAY on a video opens the room full screen, its video playing; step 8a, FORUM on the phone (`/m/forum`, the board's posts as closed rows, 20 at a time with MORE, the sort and tag chips; a row opens `/m/thread/<id>` with the post open and REPLY; + NEW POST as a sheet; REPORT as a sheet), and a phone opening `/forum` (or a shared `#thread-`/`#comment-`/`#tag-` link) lands there, `?music=1` and the other window links stay the desktop board. The desktop's + NEW POST still opens its own window. Live 961cc41d (read 2026-12-02): the phone half of the app hook-ups (`docs/android/HOOKUP.md` section 4): inside DEBASER's Android app a debaser.site link opens its phone screen, something shared into DEBASER opens the SHARED sheet (plain text, OPEN, FIND IN MEDIA), and MEDIA's links to other sites open in the phone's browser; on a browser nothing changes. Live 30e9f45b (read 2026-12-04): step 8b, SEARCH on the phone (`/m/search`, the desktop's own search groups, opened by the top line's search key and HOME's SEARCH tile; a post found opens its phone screen) and NOTIFICATIONS (`/m/notifications`, the bell's list; the top line's N NEW opens it); the phone FORUM's sort, time, tag and MORE keys say what they do on hover (check-explain green for them). Live 4a94bad5 (read 2026-12-04): step 8c, COMMS on the phone (`/m/comms`, the desktop's own console; a phone asking for /comms lands there) and the comms line: a message from somebody else arriving while the reader is elsewhere on /m shows one line under the top line (who, the first words), a press opens COMMS on that conversation, it goes after 8 s. Live b5f40c1a (read 2026-12-04): step 8c LETTERS, one letter on the phone (`/m/letters/<id>`, the desktop letter window's own insides; a `?letter=` link on a desktop page opens it), and step 8d, REPORT in a phone sheet with the desktop's own form and REPORTS for moderators on `/m/reports` (a `?reports=1` link lands there). Live 3a4ce02 (read 2026-12-04): step 9a, USERS on the phone (`/m/users`, the desktop's own directory) and a person's profile (`/m/profile/<id>`, the desktop profile stacked in one column: letters with + NEW LETTER, comments, the pop-ups inside the screen); a phone asking for `/users` or `/profile/<id>` lands there, a computer and any address with a word on it keep the desktop page; REPORTS says READING... until it knows whether the reader is a moderator (R1204-07). Live de10adb (read 2026-12-04): step 9b, SETTINGS on the phone gains NOTIFICATIONS when signed in (the desktop's own switches, with a line that they decide what reaches NOTIFICATIONS and nothing pings the phone; Q9 open), OUTSIDE PICTURES and ON THE DESKTOP (what is desktop-only, with OPEN THE DESKTOP SITE); ACCOUNT gains YOUR PROFILE and PRIVACY (the desktop's own switches); EDIT PROFILE on the phone profile fits 390/360 and asks before unsaved work is lost. Live 2fe0608 (read 2026-12-04): step 9c, the first-visit welcome: the first time a browser opens `/m`, a sheet of three short screens (WELCOME TO DEBASER_OS, GETTING AROUND, YOUR ACCOUNT; NEXT, BACK, SKIP; SIGN IN or LOOK AROUND, DONE when signed in), once per browser, never for a browser that had the desktop tour, in front of the PRIVACY first look; scripted test browsers are not shown it unless they ask (the desktop tour's rule). Live f0e2a28 (read 2026-12-04): the phone's EDIT PROFILE has PROFILE and PRIVACY only; a line says your character (CHAR) is built on the desktop site, DESKTOP on the top line being the way there (Luke, Q10: "Full sideways editor, later", carded as backlog); the desktop window unchanged (0 differing pixels). R1204-21 closed as not reproduced. Step 10a live aab2f379 (served in ffa682c, read 2026-12-05): PROJECTS, the DEBASER project, CONCEPTS, NOTES, LINKS and RECOMMENDATIONS are phone screens (`/m/projects`, `/m/projects/debaser`, `/m/concepts`, `/m/notes`, `/m/links`, `/m/recommendations`; a phone asking for the desktop address goes there, `?open=` kept), each the desktop page's own body; HOME's PROJECTS and RECOMMENDATIONS tiles open them; the desktop pages' HTML byte for byte unchanged. Step 10b live d2aa2592 (read 2026-12-05): DOCS and lore are phone screens (`/m/docs` with `?folder=`, `/m/docs/<id>`, `/m/lore`, `/m/lore/<slug>`; a phone asking for the desktop address is sent there, a computer gets the desktop page, 200), the desktop's own file browser, documents and live editor; no desktop file changed but the proxy's address list. Step 10b2 live 90c60301 (read 2026-12-05): DISCOVER is a phone screen (`/m/discover`, every recipe word kept; a phone asking for /discover is sent there, a computer gets the desktop page, 200), the desktop's own map of words; no desktop component changed. Step 10c live 13356785 (read 2026-12-05): FILES is a phone screen (`/m/files`, `?kind=`, `?cat=` and `?tag=` kept; a phone asking for /files is sent there, a computer gets the desktop page, 200; a file's own page is never forwarded), the desktop's own catalogue with + UPLOAD; no desktop component changed. R1205-02 live 0fe6e91c (read 2026-12-05): DISCOVER's COPY LINK on the phone copies the desktop address with the same words (a computer opens the desktop page, a phone is forwarded back); on the desktop it copies the address as it is. Step 10d live bffd1d92 (read 2026-12-05): READ (/m/read, your shelf and your own files; /m/read/<ref> keeping ?at= and ?h=) and COMIC (/m/comic, /m/comic/<c>, /m/comic/<c>/<p> keeping ?panel=) on the phone, the desktop reader and comic as they are; /comic/studio stays desktop; no desktop or MEDIA component changed. Step 10d2 live a8e6e274 (read 2026-12-05): a book's page on the phone (/m/media/book/<ref>, ?show= and ?at= kept), where the reader's BACK and the shelf's BOOK PAGE now land; BookPage as it is. R1205-04 live ead66dc6 (read 2026-12-05): the top line's DESKTOP opens the same thing on the desktop, not only its area (a book, a book's page, a profile, a document, a lore or comic page, with their words; a post, letter, room or REPORTS on the board). Step 11a live 2c2a2f86 (read 2026-12-05): YOUR DESK on the phone (/m/desk: replies, books you started, people on now; the bell's DESK and the HOME tile open it; signed out, a LOG IN line). Step 11b live bf0e664f (read 2026-12-05): the ARCADE on the phone (/m/arcade: the desktop arcade's own screen full width, PLAY SOLO with a finger on the paddle; the bell's invitation, USERS' CHALLENGE and outside ?arcade/?invite/?challenge links land there with the invitation or challenge open). Step 11c live 07614a4c (read 2026-12-05): LEAGUEBOT on the phone (/m/leaguebot: the desktop page's own LeagueBot full width, the RIOT ID box on its own line, its six tabs pressed, not swiped; a phone asking for /leaguebot, plain or with ?id=&server=, lands there with them). Step 12 live a2c2cc54 (read 2026-12-05): desktop only, said honestly (BEATBOX, ANIMATE and BROWSER, the only places with no phone screen, are kept on the desktop: their card says the place is made for a computer and promises nothing; an /m address no place owns says NOTHING HERE with GO HOME). FOR YOU on the phone proved f52f536a (live 2026-12-06; no screen changed): signed in, the top of /m/discover shows the MEDIA, SONGS and BOOKS picks with a reason under each, NOT FOR ME takes one out, and a pick plays or opens on the phone. The forum tabs on the phone live 9dd5b31a (read 2026-12-06): /m/forum has FEED, GALLERY, STREAMS and ACTIVITY above the sorts, and all six sorts; a phone asking for /forum?view=gallery (or any tab or sort) lands there with it. A computer on a phone address goes to the desktop page live bff25b59 (read 2026-12-06, R1205-28 push 1): /m/forum to /forum, /m/forum?view=gallery to /forum?view=gallery, a post to /forum#thread-<id>; a phone, a phone whose hint says ?0, the ANDROID app's web view and a saved PHONE stay on /m, and the LAYOUT switch still answers a computer. Swipe back on the phone live 453dbdfa (2026-12-06, R1205-28 push 2): a thumb from the left edge of any /m screen slides it along and, let go past a third (or flicked), goes back like the back key; never on a sideways row, a text field or an open sheet, no slide under reduced motion (scripts/drive-phone-swipe.cjs, 11 checks). The feel on a real phone waits on Luke; in the ANDROID app Android's own edge gesture may take the outermost strip. PING THIS PHONE live ca5b0317 (2026-12-05; Luke's Q9 "Site's own web pings" and his database OK): on the phone's SETTINGS, signed in, a reply, tag, message, letter or invite pops up on the phone like a text; any sign-out stops that browser's pings; inside the Android app a line says pings come later. Two migrations in the live database (push_subscriptions, two triggers; its "guests stay out" rule). WAITS ON LUKE: RUN-ME-pings-key.cmd (until then the switch says PINGS ARE NOT READY ON THE SITE YET).
  Then steps 8-11 (Luke 2026-12-02: "continue until i have an app i can just use and freely test"); the install file
  (step 7) is ANDROID APP's.
- DEBASER_OS IS ASLEEP on the phone (R1205-27; Luke's Q14, 2026-12-05: "Yes, with the pings (Recommended)"), live 7c227925
  (read 2026-12-06: /asleep and /sw.js served): a phone that has opened a phone page once gets the asleep page in its own
  theme, with IT LAST ANSWERED and TRY AGAIN, when the site can't be reached; a phone with no signal is told THIS PHONE
  IS OFFLINE instead. Never inside the Android app. The worker covers the whole site, so desktop pages in that browser
  pass through it too (harmless: it acts only when the site is down). Cloudflare's own asleep page (cloudflare/asleep)
  still answers everyone else. In a browser that keeps music offline, no connection shows the OFFLINE page instead
  (`keptPageFor` in public/sw.js; SPEC-listen-offline push 4). No database. Waiting on Luke: one look with SERVER really off (docs/phone.md).
- A PHONE ROOM'S HOST CAN'T WALK AWAY UNASKED (R1202-03), live 3abc7a3b (read 2026-12-06): a phone hosting a live stream
  that leaves any way but LEAVE (a thumb-bar or top-line key, a link, ◀, the edge swipe, Android's back, the COMMS
  banner) gets NOBODY ELSE IS HERE. END THE STREAM? (or who hosts next) first; STAY stays, END STREAM goes where they were
  going. `app/lib/phone/leave-guard.ts`; proof `scripts/drive-phone-room-leave.cjs` (23 of 23). Not covered: closing the
  tab or the app. The desktop is unchanged.
- CONSTITUTION (R1130-30, `SPEC-constitution.md`): all 5 steps live (2026-12-01). PREFERENCES
  has a CONSTITUTION row above THEME with eight materials (ORIGINAL, pixel-for-pixel the old look; LIQUID GLASS, the starting
  one since R1201-34, each theme as clear as keeps its words 4.5:1, 70% NIGROSINE to 96% SHERBET PINK, the focus ring with a paper
  halo on glass alone, R1201-13 live a3139bff, not on a document being edited (the lore editor), R1201-09 live 158f4d05; DITHERED; BEVEL; PHOSPHOR; BLUEPRINT; RISOGRAPH; SOFT PLASTIC), every theme and
  background on each, read for contrast across all 8 x 19 (`npm run contrast -- --constitution all`); `/specimen` has a
  CONSTITUTIONS section to try one on. The eight are keys in two columns with one small live preview under them, in the
  theme and background that are on: the key pointed at, else the one the keyboard is on, else the one on (R1201-09, live
  aaed6605; THEME whole at 1366x768, BACKGROUND too at 1920x1080);
  with Windows high-contrast colours on, or a browser that can't mix colours, the site wears ORIGINAL and keeps the
  choice (`docs/theming.md`). BEVEL, RISOGRAPH and SOFT PLASTIC were made to read as their own look at a glance
  (R1201-06, live ed5357c0). LIQUID GLASS's clearness is Luke's "Clear per theme" (2026-12-01); the halo is the
  coordinator's reversible default (one rule in `constitution.css`).
- THE STARTING LOOK (R1201-34, live 71264160, 2026-12-02; `docs/theming.md` "The starting look"): Luke's "default them for all
  users", "The look only", "Everyone once". A visitor with nothing chosen sees TIGERBREAD CRUMB, LIQUID GLASS and STARFIELDPLUS
  (ORIGINAL where a browser can't wear glass); the theme, material and background keys and their account names moved, so every
  browser and account lands on it once and can choose again. Top-bar words under glass: Luke's "(a) Words adjust" (2026-12-02),
  each module's colour worked out against the glass at its worst (`app/lib/ui/glass.ts`), 4.5:1 in all 19 themes at first paint
  and live (check-topbar-word). STARFIELD's half, Luke's "(A) Bigger dots", live d5c8d5ce (2026-12-02): STARFIELDPLUS comes
  as POP on GRID 3 (the old start is frozen as its UNIVERSE look, so picking UNIVERSE brings the old sky back; a locked knob
  keeps its own). A browser copy or account that had moved a STARFIELDPLUS knob keeps those numbers (stamped when saved
  again); everyone else moves to POP, Luke's account too (no account row held STARFIELDPLUS numbers on 2026-12-02).
- THE INSTALLED APP OPENS FULLSCREEN (R1202-10, live f1d0d5ee, 2026-12-02; Luke: "Installed app opens fullscreen";
  `app/lib/ui/installed-fullscreen.ts`, mounted by `SiteFullscreenKey.tsx`; scout `I:\DEBASER\sessions\scouts\R1202-10.md`):
  desktop Chrome and Edge give an installed site a title bar whatever the manifest says, so the manifest stays standalone. An
  installed DESKTOP window (not a tab, not a touch screen, not /m) grows to the screen when it opens, and its first click or key
  (not Esc, not F11, not a fullscreen key) puts the whole site fullscreen while the press still does its job; Esc, F11 or
  [ LEAVE FULLSCREEN ] keeps it a window until the app is reopened. `Temp/check-installed-fullscreen.cjs` (rules, 4 planted
  faults caught) and `scripts/drive-installed-fullscreen.cjs` (13 checks; the drive answers display-mode "standalone" itself,
  so a real installed window on Windows is Luke's to see).
- THE KEYBOARD'S RING (R1130-59, live 6c64c034, 2026-12-02; `docs/theming.md` "The keyboard's ring"): every key and typing box
  shows the house dotted ring under Tab, in two new tokens (`focus-ring`, `focus-ring-accent`) that read 3:1 against paper and
  sun-pale in all 19 themes (the accent ink on the nine light ones, where bubble faded; CRUMB was 1.80:1); bracket keys,
  PREFERENCES' THEME and BACKGROUND rows and the module keys lost the browser's own ring; an open key keeps the glass halo; the
  reply box and six more typing boxes turn sun-pale with the ring (check-focus-ring). VISITOR 35's "buttons with no name":
  `scripts/drive-spoken-names.cjs` reads Chromium's own tree on 19 pages and windows, reader and visitor, and finds none
  locally; a live guest read of /forum is left as a card note. NewPostForm's title box has the same focus too (D, live 62f5ff65).
- FORUM ACTIVITY (R1130-62, live 4b551846 + e8fe04d, 2026-12-01; `SPEC-forum-v3.md` M-answers): a fourth board tab
  `[ ACTIVITY ]` holds the MADE rows and every item's own COMMENTS ON thread; FEED is only posts people wrote (a post
  FILED UNDER an item stays), its NEW count posts only; HIDE MADE is gone (a saved value is carried, ignored). GALLERY and
  the newswire unchanged; opening their ACTIVITY rows or an old link lands on ACTIVITY. Live at the push: FEED 12, ACTIVITY 11.
  Open: Luke on whether ACTIVITY lines should leave the newswire too (7 of its 12 newest).
- THE BOARD OPENS AT ONCE (R1130-65, live c083ec07, 2026-12-01; Luke: "Yes, per account (Recommended)"): the board seen
  last time is kept per account in that browser (`app/lib/kept/kept.ts`, IndexedDB `debaser-kept` through idb-keyval, his
  "Yes, add it"), shown at once with UPDATING... until the fresh one comes; cleared on sign-out (also from another tab);
  a browser that refuses the store loads as before. MEDIA's history (R1130-64) reuses the same store. Drive
  `scripts/drive-kept-board.cjs`, check `Temp/check-kept.cjs`.
- A COMMS MESSAGE SHOWS AT ONCE (R1130-52, live a179dd46, 2026-12-01; VISITOR TEST item 17: about 3.5 s on SENDING...): the line is drawn the moment Enter is pressed, with a dashed edge while it travels, and the stored row replaces it by the id the browser made (`CommsProvider` pending lines). A send not confirmed in 15 s says NOT SENT with [ TRY AGAIN ] and [ REMOVE ]; a duplicate id is answered by one read of the inbox; double Enter sends once. The id decides nothing about who may write (the insert policy still checks the author). Live check: one send TEST ACCOUNT A to B stored in 166 ms (message df390583, 17:36Z). Drive `scripts/drive-comms-send.cjs`, check `Temp/check-comms-send.cjs`.
- MEDIA OPENS FAST (R1130-64 steps 1-3, live e9c4db2e, e21daf8a, 77ca3422, 2026-12-04; Luke, 2026-11-30: "Store history
  locally and have it cached ready for quick results before someone clicks media"): MEDIA's first-screen reads (the
  member's history, the whole saved stream, people's signals, the lives for 2 minutes) are kept per account in this browser
  (the same store as the board, cleared on sign-out) and the first screen opens from them, then reads fresh behind for next
  time; PRIVACY and ERASE MY HISTORY show only the fresh read. On any desktop page but MEDIA, once FORUM's own board has
  landed and the browser is idle, `app/components/MediaWarm.tsx` makes and keeps those reads, so even a first press of MEDIA
  opens from them. Alone on the gaming PC at 300 ms a trip: repeat visits ~2.5 s (was ~8 s), first press after FORUM ~2 s
  (was ~7.5 s); a fresh open of /media itself is unchanged (~9 s). Trade-off: a newly saved site joins the feed one visit
  later. Drives `scripts/drive-media-fast.cjs` (timings), `drive-media-warm.cjs` (after FORUM; red with `--mutant noready`),
  `drive-kept-history.cjs`. Steps A-C (2026-12-06): the whole saved stream is ONE read instead of page after page
  (`app/lib/web/pool-read.ts`, `listPool` in both repositories; past 1000 rows, a cut answer or a refusal it reads the pages
  as before; live, signed out: 7 pages 10.0 s, one read 0.6 s, the same 344 rows); a first visit waits 1 s for outside
  lives, not 3 (Luke, 2026-12-05: "1 second (Recommended)"); the warm-up also fetches the pictures of the first screen MEDIA
  last drew (`media.first`, `app/lib/web/first-pictures.ts`; Luke: "Yes (Recommended)"). Gaming PC, time to the first row:
  a fresh visitor 9.0 s -> 2.3 s, a fresh member 8.1 s -> 2.3 s, a repeat visit 2.6 s -> 1.9 s. Check
  `scripts/check-media-pool.cjs`; drive-media-warm W3 (red with `--mutant nopictures`).
- LEAGUEBOT 20 (R1201-20, `SPEC-leaguebot-20.md`): twenty features in small pushes. Pushes 0, 1 and 2 are live
  (2026-12-01 19:29Z, 6451b7f1). Push 0: every stat word carries Riot's own small icon, loaded from Community Dragon
  (a stat Riot has no icon for keeps its word alone; a failed icon leaves its space empty). Push 1: REVIEW has THE
  WHOLE GAME (all ten players by minute on a scale, every death with where and who, wards, fights), read from U.GG once
  and kept in the visitor's browser. Push 2: a fifth tab `[ BUILD ]`: a planner (champion, level, six fixed item
  places, the stat panel and gold following every change, START FROM your usual or top players' build, 12 named builds
  kept in this browser), SPIKES BY MINUTE, TWO BUILDS SIDE BY SIDE, WHAT AN ITEM IS WORTH. Proved on a local mock
  server by keyboard (`scripts/drive-leaguebot-20.cjs`), checks `Temp/check-leaguebot-20-*.cjs`. Known: Riot's file
  for patch 16.23.1 gives every champion 0 attack damage a level, so ATTACK DAMAGE does not grow with level on TIME's
  and BUILD's panels. Push 3a is live (2026-12-01, 733f0a70; keyboard not driven yet: its drive waits in SERVER's
  queue): REVIEW has LANE RACE (you against your lane opponent minute by minute, who led and when), STATS has WINS
  AGAINST LOSSES and YOU AGAINST YOURSELF (any two parts of your games side by side). With it R1201-28: a visitor's
  look-ups 20 -> 60 a minute, a refresh of one player once a minute (was two), top players' builds 18 champions an hour
  (was 6), and LEAGUEBOT now waits 2, 4, 8, 16, 30 minutes on a source that says slow down (`backoff.ts`,
  `Temp/check-leaguebot-backoff.cjs`). Push 5 is live (2026-12-01 21:16Z, 7095b2ff; keyboard not driven yet, with
  3a's): a sixth tab `[ IMPROVE ]`: ONE THING FOR THE NEXT GAME (one sentence and one key, answered after the next
  game), GOALS (up to three, kept in this browser for each player apart), TODAY AND PERSONAL BESTS, HABITS (from the
  games opened in REVIEW, five or more). The panels are the gaming PC session's, the tab SERVER's. Push 4a is live
  (2026-12-01 21:38Z, 120b204c): STATS ends with MATCHUP NOTEBOOK (your own notes against a champion, kept in this
  browser only), the same note sits under the lane opponent on LIVE and in an opened REVIEW game, and both have MET
  BEFORE (from your own last games: your record against this game's enemy champions, and the players you have met;
  nobody is asked). The keyboard drive came back green (2026-12-01 22:26Z, SERVER, 197 passed; TIME's 108 passed) for
  9, 10, 11, 13, 14, 16 and 17 to 20, and SERVER's checks have run green since. Feature 16 is live (2026-12-01,
  b41332ab): STATS has COMPARE WITH ANOTHER PLAYER (you beside another player you look up, on a press, shown only to
  you and kept in this browser). Said plainly: the notebook's list holding still has no drive step, only the static
  check; and what 16 shows at the moment of the press (the state it holds then) is checked by the drive only, not by
  a static check. Known, left as is (the coordinator's word): COMPARE's own status line and LeagueTwoPlayers' status
  headline both show beside each other. R1201-35, -36 and -37 are live (2026-12-02, a8315aa0; drive 253 passed on
  mock data, keyboard only): BUILD has RUNE PAGES (made, named, saved, copied and removed like the game's, up to 20 in
  this browser) and ITEM SETS (the game's blocks or six items; applied to the planner from BUILD, and from LIVE to the
  champion in the game); IMPROVE has no typing or lists left, ONE THING first, three numbered steps and a step card
  always directly under ONE THING. R1202-02 is live (2026-12-02, b0e06629; Luke: "Yes, shorten it (Recommended)"):
  the shared header on every LEAGUEBOT tab is packed tighter with nothing taken away, so at 1366x768 IMPROVE's step
  card is whole inside the window on first open (593-633 px, the window's 656; it was 792-874); the drive checks it.
  R1202-01 is live (2026-12-02, 681b415c; Luke: "c for leaguebot", "Each sets the other"): BUILD has GAME MINUTE
  (0-60) under LEVEL; once your games are read, moving one snaps the other once to your usual (fewer than 3 games
  holds it and says so), and YOUR USUAL fills what you usually held at that minute, inside your usual gold then. Not
  driven: the fewer-than-3 hold in a browser (its check covers it). R1201-38 part A is live (2026-12-04, 1dd9f4b2):
  BUILD's RUNES IN THE STATS counts a saved rune page as a marked layer (each moved stat *, each amount named by its
  rune), stack runes set by hand from NONE, Gathering Storm by GAME MINUTE, OFF gives the panel back exactly; one
  hand-kept table of all 62 runes of 16.23.1 (`Temp/leaguebot-20-rune-patch-live.cjs` fails when Riot moves past
  it). The shards' numbers are on 16.23.1 too (2026-12-04, b94ccb64), read by hand from Riot's patch notes 14.11 to
  26.23: only 25.22 moved them (Movement Speed 2.5%, Tenacity 15%), and the patch script now covers them. Light mode
  made calmer (R1204-01, 2026-12-04, ce7cf8d1): each tab's sections sit under a few named areas with a full ink rule
  (STATS: RIGHT NOW, YOUR CLIMB, WHAT YOU PLAY, DIG DEEPER, WHO YOU FACE; REVIEW, LIVE and BUILD likewise), pairs
  side by side, small print in quiet ink, the fold line on open sections, the top a line shorter once a player is
  looked up; `scripts/drive-leaguebot-light.cjs` takes every tab in both light looks. R1201-38 part B is live
  (2026-12-04, cf0bc1ee): TIME's RUNES IN THE STATS offers your own pages really taken in the games read (REAL, the
  most taken first with how often, none counted until pressed), the same marked layer and ON/OFF as BUILD, Gathering
  Storm by the timeline's minute; the shards come in the light ask TIME already makes (`statShards`). Other players'
  pages in a past game are not whole on U.GG (keystone and second path only), so TIME offers only your own. R1201-38 part C is live
  (2026-12-04, ad991c94): picking a player on LIVE shows THEIR RUNES (YOUR RUNES for you): the keystone and both paths
  REAL from the game, the rest ASSUMED and each line saying from where: OP.GG's most-played page for that champion and
  lane against its lane opponent (the matchup guide the panel already asks for: no new ask), used only where it fits
  the real keystone and second path, else the usual choice kept by hand (17 keystones, 5 paths, checked against Riot's
  rows by `Temp/leaguebot-20-rune-patch-live.cjs`); a rune not on Riot's rows says NOT KNOWN. Capture cannot reach
  LIVE's champion panel: the drive's picture (step 4a2) stands in. Feature 15 is live (2026-12-05,
  a756845e): on LIVE, an enemy's champion panel has HOW THEY PLAY THE FIRST 15, read only on a press, shown to the
  asker alone: from their last 4 games on that champion (U.GG), when they usually first go back, their gold and CS at
  10:00, and where their kills and deaths before 15:00 most often happen, in words. Route `/api/leaguebot/first-fifteen`:
  the server takes the enemy from the started live game (never a name the browser sends), 30 fresh enemies an hour
  site-wide, nothing stored. Capture cannot reach LIVE's panel: the drive's step 4a3 picture stands in. Feature 12 is live
  (2026-12-05, 36bba29d), the last of the 20: THE CHAMPION'S USUAL, what players of a champion in that lane and rank
  usually have each minute (U.GG, champion-wide, nobody named): on TIME a CHAMPION'S USUAL line in each big number, on
  REVIEW's lane section VS USUAL at 10, 15 and 20 and the damage split, on BUILD's SPIKES THE USUAL GOLD. One COMPARE
  WITH rank list shared by the three, kept in the browser, EMERALD AND ABOVE first. Route
  `/api/leaguebot/champion-minutes`: the server's patch from Data Dragon (never the browser's), champion, lane and rank
  checked before any ask, 300 fresh asks an hour site-wide. All 20 features are live, and 12b too (R1205-14,
  2026-12-05, 6dd8a5bd): REVIEW's FIGHTS & DAMAGE ends in a closed fold, DAMAGE SPLIT (OP.GG); opened, the visitor's
  browser reads OP.GG's site (on the press only, at most 2 reads, no route of ours) and shows your and your lane
  opponent's physical, magic and true damage to champions as a headline, a bar with words and numbers, a line against
  the champion's usual split, and damage to towers, objectives, taken and mitigated; a game OP.GG hasn't got says so in
  one plain line, asked again on the next open. Matched by champion, start within 5 minutes and length within 30 s
  (U.GG's and OP.GG's start times not yet compared on a real game). Unofficial source (OP.GG's site API, not a public
  one). R1205-08 LEAGUEBOT BUILDS (`SPEC-leaguebot-builds.md`): push 1 FIND A
  BUILD is live (2026-12-05, fbb67c7a): on the first screen and at the top of BUILD, a champion, a lane and a rank give
  U.GG's most played build this patch in phases (START, CORE, BOOTS, SITUATIONAL, RUNES, SPELLS, SKILLS), item cards
  with gold and stats in words, last patch with a note when this one has under 1,000 games, USE IN THE PLANNER and COPY
  AS ITEM SET. Files outside the repo in `I:\DEBASER\leaguebot-builds` (`scripts/leaguebot-builds.mjs fetch`, run by
  hand for now: 173 champions x 2 patches); latest.json moves to a patch only at 90% of champions, so a failed run
  leaves the last good patch showing. Unofficial source. Open for later: OTHER BUILDS (4.2 MB a champion), an OP.GG
  fallback. Push 2 is live (2026-12-05, 91249ca6): every build card has WHAT CHANGED (folded, open by itself when the
  champion or an item or rune of the build it shows changed): Riot's own change lines (old → new, ▲ BUFF / ▼ NERF /
  ◆ CHANGED, a number read only from an item's text is always CHANGED), what Riot's files changed that the notes
  didn't, and THE BUILD SHIFTED against last patch's build; PATCH NOTES at the foot of FIND A BUILD lists the patch by
  champions, items, runes and other, a champion key opening that champion's build. Notes read from Riot's patch page
  (www.leagueoflegends.com, structured lines only, with a link to Riot's page, never its prose) by
  `scripts/leaguebot-builds.mjs` into `I:\DEBASER\leaguebot-builds\<patch>\notes.json`; `Temp/check-leaguebot-notes.cjs`,
  `scripts/drive-leaguebot-builds.cjs`. Push 3a is live (2026-12-06, f0a631c6): every build card has TAGS (the first
  eight, `[ +N MORE ]`, each saying what it means); pressing one lists BUILDS TAGGED <WORD> (most played first, a row
  opens that build); IN SHORT heads RIOT CHANGED for a champion on Riot's own page, marked as worded by an AI model.
  Tags from the numbers on all 549 builds of 26.23; the model's tags (Haiku 5.5 batches, a reviewed 121-tag list) on
  every champion and build since 3b (2026-12-06, Luke's yes with the deep cuts): real $0.1011 (dry $0.3818), December
  $0.1132; 13 champions with IN SHORT; the second look (P8) judges only the deep cuts (it kept 89 of 929); Luke's
  corrections in `overrides.json` (by build "86:TOP" or champion "86"). Files in `I:\DEBASER\leaguebot-builds`
  (`vocabulary.json`, `overrides.json`, `<patch>\index.json`, `tags.json`; `scripts/leaguebot-builds.mjs
  vocab|submit|collect|index|daily`), route `?tag=`; `Temp/check-leaguebot-tags.cjs`. Push 4 (ASK FOR A BUILD, live
  3dce880d, 2026-12-06): a plain-word question box at the head of FIND A BUILD, read on the server by a word matcher
  (no AI, no library) into READ AS keys you can take off, then the builds that fit; 20 questions an hour and 60 a day per
  visitor, kept in the server's memory only, said in words with when it lifts; route `/api/leaguebot/ask`;
  `Temp/check-leaguebot-ask.cjs`, drive step 1b. Push 5 (THE FREE RUNGS, live 994bcf7e, 2026-12-06): a question the
  matcher isn't sure of goes, as words only, to the saved answers (`asks.json`, 20,000 at most), then Groq
  (`openai/gpt-oss-20b`, 200 calls a day), then Cloudflare (`@cf/openai/gpt-oss-20b`, 65 a day), 120 calls an hour
  site-wide (`free-rungs.ts`, `free-day.json`); ANSWERED BY names who answered. The keys are PLACED
  (coordinator, 2026-12-06 15:08:12Z, `site-free-keys.cjs` after Luke's Cloudflare double-click; backup
  `site.env.before-free-keys-20261206T150812Z`) and loaded by the rebuild live at 15:10:50Z (daf3660). Both models hit
  the 400-token answer cap while reasoning, so live answers were A QUICK GUESS until push 5b (live 2b891cc6,
  2026-12-06: reasoning low on Cloudflare, cap 1,000 on both). The one live ask after it, "how to survive early game as
  nasus", was ANSWERED BY Groq (542 tokens) and saved to `asks.json`. At the new cap Groq takes 5 unplaced asks a minute
  at worst (8,000 tokens a minute) before Cloudflare carries the rest; measured locally Groq 24, Cloudflare 1, guess 0 of
  the 25 unplaced (SPEC-leaguebot-builds, "Measured with the real keys"). WAITING ON LUKE: double-click
  `scripts/host/register-leaguebot-builds-task.cmd` on SERVER for the daily refresh (05:30; it never spends; remove with
  `schtasks /delete /tn DebaserLeaguebotBuilds /f`).
- LEAGUEBOT's FIRST LINE from the patch brain is live (2027-01-01, 1a258a68): under LIVE's headline, how often your
  champion wins against your lane opponent, from every counted patch, with how sure. SERVER remakes its file each day
  (`scripts/leaguebot-brain.mjs`, the last step of the 05:30 task) from THE HARVEST's counts; a count over 3 days old
  says "NOT SINCE" and writes to `I:\DEBASER\sessions\FOR-COORDINATOR.md`. Hand-over `handovers\brain-first-line.md`.
- LEAGUEBOT RESTYLE (R1205-15, `SPEC-leaguebot-restyle.md`, the restyle rules of `SPEC-leaguebot-builds.md`): done, all
  three pushes live. 6a live 2026-12-06, a7fe2852 (Luke: "Yes, exactly as pictured"): STATS, REVIEW and IMPROVE in the
  stat display. A big number's change sits on its own line with ▲/▼ and a word (`-12% ▼ WORSE`); LATELY's CHANGE says
  `+0.22 ▲ BETTER`; each champion in CHAMPIONS has a thin edge in its family's colour (Riot's rating, LEANS TO MAGIC /
  ATTACK) with a line under the table saying so; an opened game's YOUR BUILD is in phases with item cards (minute, cost,
  stats in their colours); DAMAGE SPLIT's numbers in their family colours; damage compact with the full number on
  pointing. 6b + 6c live 2026-12-06, 4cee1286: TIME's top numbers keep their change and arrow on the value's line
  (`+3,800 ▲ SINCE 10`), its items held are item cards (`IN 4 OF 5 GAMES`), its stats and BUILD's panel in their family
  colours; BUILD's six places and FIND AN ITEM's results wear the item's family edge; SIDE BY SIDE, WORTH and SPIKES
  with hairlines and coloured amounts; LIVE's two teams wear family edges with a line saying what they mean, `55% WIN ·
  20 GAMES`, CORE as item cards; the champion panel's head says LEANS TO, THEIR BUILD and USUAL as item cards. Follow-up
  R1206-01 (Luke: "a for leaguebot damage split", "a for leaguebot magic / attack"): DAMAGE SPLIT's bar is one plain
  neutral fill with the colour only on the numbers beside it, and each champion in CHAMPIONS and LIVE's teams has a quiet
  MAGIC or ATTACK word after its name (live 2026-12-06).
  Proof: `Temp/check-leaguebot-restyle*.cjs` (each seen red first), `scripts/drive-leaguebot-restyle.cjs --serve
  --shots` 65/0.
- LEAGUEBOT TIME (R1130-31, `SPEC-leaguebot-timescale.md`): 3 steps, one push each. Step 1 is live (2026-11-30): a
  fourth tab `[ TIME ]` after a lookup: the player's last 10 ranked games on one champion, a slider and keys over game
  minutes (stops at 5/10/15/20/25, level 6, 1st and 2nd item), at each minute the average level, gold, CS and K/D against
  the lane opponent, items held (with + NEW), stats as in game worked out from level and items, skill order, timings
  (first back, item finishes); `[ PIN ]` one minute to compare; `[ COMPARE WITH TOP PLAYERS ]` reads OP.GG's leaderboard
  players' games on a press (labelled with the real count; a site-wide ceiling; OP.GG's usual build when refused). The
  coordinator's defaults, Luke not asked yet (SPEC "Defaults taken"). Proved on a local mock server (drive
  `scripts/drive-leaguebot-time.cjs`) and one real-source ask. Step 2 is live (2026-12-01, ca5406e2): LEAGUEBOT
  remembers the last player, server, tab and minute and lists LOOKED UP HERE (this browser only); not found offers
  `[ TRY EUNE ]`-style keys, no tag offers the server's usual tag, a failure or a source down offers `[ TRY AGAIN ]`; each
  tab says WHAT'S HERE; with nobody looked up, NO RIOT ID? A CHAMPION ON ITS OWN shows a server's top players on any
  champion and lane by the minute. Step 3 is live (2026-12-01, a67f4d88 + 90aa8656): STATS, REVIEW and LIVE lead with
  one sentence and up to four big numbers (each with its sample and a comparison as a sign and a word; under 5 games it
  says so in words), then sections that fold on a press, remembered in this browser (only the first starts open; LIVE:
  YOUR LANE and ADVICE; one OPEN ALL key per tab; a folded section that changed says NEW); a number shown twice keeps a
  key to its owner; TIME says one "> " suggestion only when 3 wins and 3 losses put the first item 90 s apart. All three
  steps are live; Luke not asked the SPEC's defaults yet.
- UP NEXT and YOUR YOUTUBE: `SPEC-up-next.md` (d152f610; Luke's 8 answers of 2026-11-28 in it). 9 steps, one push each. Step 1
  is live (2026-11-28): a `[ YOUR YOUTUBE ]` source in a room's queue search lists likes, followed channels' new videos and
  playlists' videos from the YouTube link; typing narrows; no database. Proved on a local mock server only: not yet tried with
  Luke's own link (his press). Step 2 is live (2026-11-29), nothing visible: the rules underneath
  (`app/lib/watch/up-next-format.ts`, `up-next-series.ts`; nothing on the site calls them yet) and the podcast type, Archive
  collections and TMDB show type and keywords they read. Step 3 is live (2026-11-29): when a stream room's queue ends, the
  black screen shows UP NEXT with up to three cards of the same format (CARRY ON, LIKE THIS, SOMETHING ELSE); nothing
  plays until pressed; each viewer's are their own; the QUEUE window's UP NEXT tab reads QUEUE (drive:
  `scripts/drive-up-next.cjs`; proved on a local mock server, not yet seen by Luke with a real account). Step 4 is live
  (2026-11-29): the player bar no longer walks on down the shelf; with nothing queued it stops and shows the three cards
  above the bar (your own room's screen instead, while its window is in sight and showing it; opening your room afterwards
  does not play the finished song again). A list pressed as one (a web audiobook, a tag's songs) and PLAY FOR YOU still carry on; the NEXT key still goes down the shelf; the bar's key reads LOOPING as it
  comes, and a looping song never ends. Same proof, same limit. Fixed with it: a song card pressed on your own room's
  screen (step 3) blacked the room again at once and left the bar flickering between play and pause. AUTOPLAY is live
  (2026-11-30, replaces "wait for a press"): `[ AUTOPLAY: ON ]` on the UP NEXT box (starts on, follows the account); the
  first card counts down ten seconds and plays; any press or key stops it; only where a press would play, on the device
  playing the room (drive step `auto`, local mock). THUMBS are live (2026-11-30; Luke: "Yes, add it"): `[ UP ] [ DOWN ]`
  on every card, a thumbed-down thing never offered again, the list with TAKE BACK on the account's PRIVACY tab, cleared by
  ERASE MY HISTORY (table `up_next_ratings`, owner only, checked live with TEST ACCOUNT A and B; drive step `thumbs`).
  THE BIGGER ALGORITHM (step 7) is live (2026-11-30; Luke: "Yes, add it"): what you finish, leave within 30 seconds,
  play again or play one after another, your song likes and BARRs, thumbs and (while a switch on the PRIVACY tab is on,
  starting on) BROWSER's video and music pages lean UP NEXT, FOR YOU and MEDIA's feed, taste kept per format (column
  `user_history_settings.browser_media_suggests`; `up-next-taste.ts`, `up-next-learned.ts`; drive step `learnt`); rooms now
  tell a finish when the screen reaches the end. THE READER (step 5) is live (2026-11-30): finishing a book while the page
  is open puts up to three free books (Gutenberg, free Archive scans, Standard Ebooks; CARRY ON = same author) under the page with the same
  cards, thumbs and taste, and AUTOPLAY's ten seconds only opens the first card's book (`up-next-books.ts`,
  `ReaderUpNext.tsx`; drive step `reader` on a local mock server with a made-up book). STANDARD EBOOKS (R1130-01,
  2026-11-30) is BOOKS' third source: its own rows beside the Open Library row for the same book (a default Luke hasn't
  answered: `STANDARD_EBOOKS_DUPLICATES` in `search/providers/books.ts`), read in the reader from standardebooks.org by
  the browser, the epub route as fallback; the list is `app/lib/books/standard-ebooks-data.ts`, re-made by
  `node scripts/standard-ebooks-list.cjs` (by hand; new books only appear after a re-run). MEDIA IN ORDINARY TABS (step 8) is live (2026-12-01, extension 0.9.5, dff56ef4): OFF until switched on in two presses on the extension's own page; then a video or song played 30 s or more in an ordinary tab of a media site is noted (title and address, nothing after a ?, never a page's words or anything typed) into table `tab_watches` (owner only) and leans UP NEXT like BROWSER's pages (drive `scripts/drive-see-tabwatch.cjs`). Step 9 is live (2026-12-01, extension 0.9.6, 44a0618a): YOUR YOUTUBE's READ key asks the extension, which, once it is let read youtube.com by its own press on its SITES page (LET IT READ YOUTUBE.COM), reads Watch Later and history as you are signed in there and keeps nothing; a page it can't read says so, never an empty list (drive `scripts/drive-see-youtube.cjs`; not yet tried against the real youtube.com). None of AUTOPLAY, thumbs,
  the algorithm or the reader has been tried with Luke's own account.
- ROOMS COME BACK BY THEMSELVES (2026-12-02). R1202-07 (37fc06ca): a PLAY you press while your room comes back with the page
  (R1201-45 waits for presence before it plays) now plays; before, a FILES PLAY after a page load sat in the room paused at 0:00
  (drive-roomui step 4, local mock). R1201-29 (d7d6c9da): after the database has been away and comes back, an open room recovers
  without a reload: its live line and the WATCHING line join again (2 s, 4 s ... 30 s, signed in afresh) and read the room again; a
  lost go-black or next-file write is tried again while the window still hosts and nothing else moved the room, so AUTOPLAY returns;
  THE STREAM COULD NOT BE UPDATED. goes once a write lands (`app/lib/watch/rejoin.ts`, `write-again.ts`; Temp/check-watch-rejoin.cjs).
  Behaviour on a real outage untried live; based on realtime-js 2.116.0 source. Neither seen by Luke yet.
- THE PLAYER OPENS EMPTY (R1205-09, live 6f05e236, 2026-12-05; Luke: "Nothing at all"): opening the site, the music bar
  reads NOTHING PLAYING (no I PLAY COMPUTER, no LOVE BUZZ); PLAY starts your last track in that browser, else the newest. LOVE
  BUZZ on arrival is gone (files deleted); a private room's song is no longer put back on the bar after a reload, while a
  LIVE room you host still is (paused). Proof: drive-dock `--player-only` red 3/2 at the old main then 5/0, drive-sound-graph
  `buzz,graph` 11/0, drive-own-room 63/0 (local mock); live: the served scripts carry NOTHING PLAYING and no arrival key.
  Not seen by Luke yet.
- THE DOCK (R1202-12, `SPEC-dock.md`, 7 steps): step 1 is live (2026-12-04, c0b23f53; Luke: "Centred dock", "Fixed +
  hideable", "modulos, to select more"). A centred plate on the bottom edge, above the music bar (on the edge when the bar is
  folded): OS (the old WINDOW key) · ROOM · PLAYER · MEDIA · FORUM · ACCOUNT · MODULES, then extras ticked on in MODULES' new
  DOCK part (saved in `user_modules.choices.dock`, no database change). It replaced the corner shelf (`CornerShelf.tsx`
  deleted), the folded room key and the player's folded tile; the old `data-*` hooks ride on its tiles. No jump on load: drawn
  unseen until woken, its reserves written before the first paint (`dock/DockMount.tsx`). MEDIA/FORUM/ACCOUNT go to their pages
  until their own windows (steps 4-6). Proof: drive-dock 29/29 (local mock), Temp/check-dock.cjs. Step 2 is live (2026-12-04,
  d33e7181; Luke: "Pixel-block marks, swappable", "Only when pointed at", "Tuck away (A)"): every window's keys are chunky
  pixel-block tiles that rise out of its top edge when pointed at (`WindowKey.tsx`, `PixelMark.tsx`, marks in
  `app/lib/ui/art/pixel-marks.ts`, swappable for Luke's drawings through slots); the dock's buttons wear pixel marks; on a
  short screen (800 tall or less) the dock tucks into a thin strip and takes no room from the windows. Proof: drive-dock
  (local mock), Temp/check-dock.cjs, read on debaser.site (data-pixel-mark, data-dock-key). Not seen by Luke yet beyond the
  pictures. Step 3 is live (2026-12-04, 4b83265c; Luke: "Your account"): every pop-up (NEW POST, the bell, MESSAGE, COVER
  CARD and ~40 more) resizes by any edge or corner and opens again where and as big as it was left, after a reload, and
  signed in on another device (kept in `window_layouts.layouts.popouts`, no database change; a guest's in their browser).
  Proof: drive-dock `--popouts-only` 11/0 (local mock), Temp/check-window-layout.cjs. Not checked: a second computer.
  Step 4 is live (2026-12-04, 3b78156b): the dock's FORUM key opens a FORUM window that shows more as it grows (small: newest
  posts and unread replies to you; wider: NEW POST and a post read beside the list; big: boards, sorts, search). OPEN IN OS
  opens the board onto the post it was reading; `?forum=1` opens it; filled, it stops above the music bar. Proof: drive-dock
  `--forum-only` 16/0 x3 in a clean copy (local mock). Not checked: a real account's unread replies.
  Step 5 is live (2026-12-04, 8ccb3e03; its window replaced 2026-12-05 by R1205-10's MEDIA WINDOW, above): the dock's MEDIA key opens a MEDIA window that shows more as it grows (small: what
  is playing, your playlists, a search line; wider: the newest finds with pictures; big: the stream searched in the window,
  the live rooms, MORE). OPEN IN OS goes to /media with its search; `?mediawin=1` opens it; filled, it stops above the music
  bar. The MEDIA page no longer keeps `?mediawin=1` as the address plain /media takes back (WebStream, pageAddress). Proof:
  drive-dock `--media-only` 15/0 in a clean copy (local mock). Not checked: the live stream in the window and a real
  account's playlists.
  Step 6 is live (2026-12-04, f7679f5f): the dock's ACCOUNT key opens an ACCOUNT window that shows more as it grows
  (small: your card, notifications, SIGN OUT; wider: the constitution and theme switches, RESET LAYOUT; big: EDIT PROFILE,
  VIEW PROFILE, the details, your board activity, PRIVACY). A guest gets one card whose LOG IN goes to /account. Never in
  it, at any size: a password field, the Google link, the danger zone, the lost account (`ACCOUNT_PAGE_ONLY`); they stay on
  /account (OPEN IN OS). `?accountwin=1` opens it. Proof: drive-dock 127/0 in a clean copy (local mock). Not checked: a
  real account's notifications and privacy in the window, Google sign-in.
  THE DOCK GAP is live (R1205-16, 2026-12-06; Luke: "Dock-high gap at foot (Recommended)"): FORUM, MEDIA or ACCOUNT filling
  the page, each scroll column ends in an empty strip as tall as the dock (`--dock-gap` from DockWindow, `.dock-gap-foot`),
  so the last lines scroll up clear of it; the dock stays where it is; at a window's own size, with the dock tucked away or
  the bar folded, no strip. Proof: drive-dock step 16 (`--gap-only`) red 19 failed, then 22/0; drive-dock whole 151/0
  (local mock). WATCHING's scroll carries the same class since MEDIA WINDOW stage 3 (not measured: drive-dock step 16 measures the grid).
  FOLD AND FILL (2026-12-25, Luke: "a collapse button, which saves your place"; built on branch `l2-window-fold`, NOT live
  until pushed): every window with a dock button folds away keeping size, spot, search, open item and scroll, and its dock
  button brings it back (`app/lib/ui/folded-windows.ts`); the fill key always gives the old size and spot back (a filled
  window has no resize edges; dragging its title line frees it). Proof: `scripts/drive-window-fold.cjs`,
  `drive-window-fill.cjs` (local mock), Temp/check-window-layout.cjs. Not checked: the live site, a real account.
  GUEST ACCOUNT is live (R1205-17, 2026-12-06; Luke: "a for visitor account words", no drawing slots): a visitor's ACCOUNT
  window fills with what an account gives, five parts (YOUR MUSIC, POST, MESSAGES, YOUR ROOM, A PROFILE) under one lead
  line and the [ LOG IN ] key (still to /account; no form in the window), three across when big, two when wider, one when
  small. Proof: drive-dock `--account-only` 32/32 with a picture of each size (local mock).
  Next: step 7 polish with Luke.
- BROWSER HOOKED IN (R1130-35, `SPEC-browser-hooked-in.md`): 5 stages. Stage 1 is live (8c919a9c, 2026-11-30): the MEDIA key
  first after the address box with the top find's picture (`[ MEDIA (n) ]` / `[ NO MEDIA ]`), and its tray with pictures: a place
  line (+ QUEUE or PLAY IN ROOM, remembered, INSTEAD swaps it), the top find big, six rows, MORE, a picture press doing what the
  line says. Through the house's eye the pictures are signed by the house, never hotlinked. Proved on a local mock server
  (`scripts/drive-see.cjs` lenses phase); not seen by Luke yet. Stage 2 is live (25687a32, 2026-12-01; nothing to see): the doors
  in `app/lib/seeing/doors.ts`, `mediaOnPage()` (what BROWSER's open page holds) and `openInside(address, go)`, for stages 3-4.
  Stage 3, the house's half, is live (da572f60, 2026-12-01): in a page seen FROM THE HOUSE, a YouTube or other video player is a box at its
  size with its picture, and every big player or video wears a `+ ROOM` key on its top right corner; one press sends it where the
  tray's line says and the key says what happened ("IN YOUR QUEUE ✓"). Only a find the tray holds is sent, only after a press in
  the page, and only so often (one a second, six in 20 s: a page's scripts can say "pressed" too). The tray says the keys are on, with NONE ON THIS SITE / PUT THEM BACK (remembered per site, on this device). Proved
  on a local mock server (`drive-see.cjs` roomkeys phase); not seen by Luke yet. OWN EYE's half: the site's side is built (it asks
  the extension for the keys and answers a press through the same limit and tray), drawn by extension 0.9.6 (live 2026-12-01,
  44a0618a; drive `scripts/drive-see-roomkey.cjs`): in the frame BROWSER made only, a press by the reader only; OWN EYE shows them once Luke's copy is 0.9.6.
  Proved end to end against the real 0.9.6 on a local mock server (`scripts/drive-see-owneye-room.cjs`, 7 passed). Stage 4 is live
  (2026-12-01): FROM YOUR BROWSING, a lane on MEDIA's plain front feed and in FOR YOU on DISCOVER, for you only while BROWSER's
  suggestions switch is on: the videos and songs you watched in BROWSER (on the sites the room plays) and your kept pages, newest
  first, each with its picture, why it is there ("YOU WATCHED THIS ON 1 DEC"), a title that opens it in BROWSER, a room key (+ QUEUE
  or PLAY, as the tray remembers) and NOT FOR ME. No database change. Proved on a local mock server (`drive-see.cjs` browsing
  phase); not seen by Luke yet. Since R1201-19 (i) (b4159b80, 2026-12-01) MEDIA's row is gone: up to 2 browsed cards
  sit among each screen of 12 feed cards (6 in all) and kept pages 1 a screen, marked KEPT IN BROWSER, so at 1366x768 the first
  whole row of feed cards is on the first screen (289-558 px; it started at 899 under the row). FOR YOU keeps the row. R1201-19 (ii) is live (c2119545 + review fix 4bca9275, read 2026-12-04): a new
  person's first two screens hold steadier from day to day, picture-less near-empty cards wait until screen 3 (a card sent
  to you never waits), a video shows once however it came (its own id, else its page address), at most 2 DISCOVER in the
  NEW places. Stage 5, the ADHD pass, is live (e4f57376, 2026-12-01): the strip and MORE are gone; after
  [ MEDIA (n) ] come three ways in, [ PAGE (n) ▾ ] [ MARK (n) ▾ ] [ GO (n) ▾ ], each laying its tools out under the row with their words
  beside them (one at a time, never with the MEDIA tray; Tab, Enter, arrows, Escape). What is left on is one chip: [ ✕ GRAFFITI ] turns
  it off in one press, [ ✕ 3 ON ▾ ] lists just those first. [ ALL ] is now [ ALL THREE ] at the top of the engine list, and the lens key
  reads [ STANDARD ▾ ]. The address row stays one line at 1366 wide: the address box gives way (334 px with nothing on, 183 in the worst
  case, 120 with a +40 NEW mark too; the drive holds 150 and 110). The coordinator's default, Luke can reverse it. Proved on a local mock
  server (`drive-see.cjs` toolways phase, 59 + 471 passed); not seen by Luke yet. All five stages are live.
  A ROOM KEY CAN'T SEND TWICE (R1201-25, live 4b8eeea3 + 3682d5bc, 2026-12-01): a room key whose send is still going after 15 s
  says NO ANSWER YET: STILL SENDING., a second press says STILL SENDING THAT ONE. and sends nothing, the real answer is written on
  the key when it lands, and after 2 minutes with none it says to look in the queue before pressing again. All three keys: + ROOM
  in the house's frame, in OWN EYE, and FROM YOUR BROWSING's (MEDIA's feed cards, FOR YOU's row). Proved red first on a local mock
  server with adding to a room slowed to 20 s (`drive-see.cjs --only slowroom` and `--only slowmedia`: the old keys put the find in
  somebody else's live room twice, the fix once); not proved live or against Supabase's real timing; not seen by Luke yet.
- BROWSER: the easy install (`browser-easy-install-brief.md` in the 69ad notes folder). Live: Luke's text icon (extension 0.8.0), the
  Edge Add-ons pack (`docs/extension-store/README.md`, his steps; hidden; waits on him), [ CHOOSE AN EMPTY FOLDER ] (the site writes the
  extension into a new folder) and the copy key for the extensions page. Also live: sign-in
  groups, IMPORT, the store pack (90d3d69), OWN WEB (8827218), lenses on pages OWN EYE shows inside BROWSER (7b85214), the address box
  following them (95a39db), EXPLAIN words on every BROWSER key and the first agent review's fixes (e71c71c, extension 0.7.1), every key
  named OWN EYE showing the page inside BROWSER (fa1c1b7), and the site's half of the morning's gaps (84517f1): one switch with both
  eyes named, hover words on the tray, a lens that can't be worn says why, a line on what works on an OWN EYE page, OWN EYE's pages in
  HISTORY. Extension 0.8.1 (2026-11-28; Luke updates his copy from the EXTENSION window): a clicked YouTube video followed, no ADD
  key that leads nowhere, hover words on the extension's own pages, and `[ ALLOW EVERY SITE ]` on its SITES page (Luke: "One optional
  key (Recommended)", decision 60; off until pressed). Every site allowed never switches a site's script-safety rules off; a site
  added by name is shown with them off, and ADD says so ("Keep your default", decision 67: DuckDuckGo and GitHub need ADD by name).
  OWN EYE's pages in HISTORY now go on the account too ("On the account too", decision 64). The extension's lines in a framed page
  now speak only for the one frame BROWSER made for OWN EYE, never the floating player or another embed on the site. Extension 0.8.2 (2026-11-28, a14ec2d; Luke updates his copy
  again): OWN WEB keeps the pages OWN EYE shows inside BROWSER (his "Keep every page", decision 61; never-keep list "none", decision
  66) behind a switch that is the extension's own, off for everybody and per browser: on only by two presses on its SITES page
  (`[ KEEP OWN EYE'S PAGES ]`, `[ YES, KEEP THEM ]`), off from either side; visible words only, never a box, password or hidden field;
  no database change (proved live with TEST ACCOUNT A and B). MEDIA, SEARCH THIS, WATCHERS and ERASE work on a page OWN EYE shows
  (decision 65). The bookmarks-bar key (DEBASER LENSES, no install) is in the EXTENSION window for a browser without the extension:
  the Firefox trial (2026-11-28, SPEC decision 76) found it works in Firefox, Chrome and Edge on every page that allows scripts, and
  that Firefox can run the extension once its header rule names the page's host (into 0.9.0; the Firefox port after it, signing on
  Luke's own Mozilla account, asked then). New pages open in YOUR THEME (e980005, decisions 68-69; openfront.io and built-in pages
  STANDARD; a lens you pick for a site still wins), with a `[ NEW PAGES: YOUR THEME / STANDARD ]` switch in the lens list. A page that
  belongs in a tab (sign-in, bank and payment pages, Discord, Amazon, a site's are-you-a-person check) opens in OWN EYE as one big
  `OPEN <site> IN A TAB ↗` key with the reason (adf761e, decision 77; the list is `app/lib/seeing/known-tab.ts`). The lenses are
  one key, `[ LENS: <name> ▾ ]`, at the end of the address row, with a list over the page (db433ff, decision 78; the page 32 px
  taller at 1440x900); its magnifying glass waits on Luke's drawing (slot `mark-lens`, `assets/icons/lens.png`). The ways of
  seeing are one choice at the top of LENS ▾ (5516c1d, decision 79): AUTOMATIC / REAL PAGE / INSIDE DEBASER / PLAIN TAB / FROM THE
  HOUSE, with a NOW: line saying which and why; the eye switch is gone. The page gets the room
  (decision 80): the title in the tabs row, the tools on the address row with `[ MORE ▾ ]`, the GO notice over the page, and
  `[ FULL PAGE ]` (everything but the address row put away; Escape, the dotted strip or the key brings it back): at 1440x900 the page
  is 662 px tall (587 before), 749 with FULL PAGE. AUTOMATIC opens pages INSIDE DEBASER first (decision 83, Luke: "by defauly it
  needs to open "inside debaser""). SIGN-IN COPY (extension 0.9.2, decision 84, Luke: "the sign in copy but mass automated by
  default"): as BROWSER shows a site you allowed inside, the extension copies its sign-in into a cookie kept for debaser.site alone (on
  by default, STOP COPYING on its SITES page; never sign-in, bank or payment pages; never a value to anyone); the first time, the frame
  says so once. Proved on pretend sites (`scripts/drive-see-signin.cjs`); a site renewing a rotating Lax pass inside the frame signs
  out in its own tab too. 0.9.5: no time limit (Luke, 2026-11-30: "No time limit"; 0.9.4's day is gone): each copy ends when its
  original does and goes on sign-out there; a site's leave taken away in the browser's own settings leaves its copies (the browser
  refuses the extension that site's cookies, measured) until their originals' own end, or until it may act there again.
  YouTube's copies made YouTube's loader answer a sign-in page on SERVER (R1130-34, 2026-11-30): UP NEXT's fix is live in 0.9.5
  (NEVER MAKE IT WORSE: a site that goes silent on copies within 12 s keeps its own sign-in from then on), and copying has been back on in SERVER's Edge since about 10:56Z on 2026-12-01 (Luke: "Yes, switch it on (Recommended)"), with no THIS LINK WON'T PLAY HERE reported since (the coordinator switches it off if it returns); 0.9.6 (2026-12-01) adds the one host leave for debaser.site itself (Luke: "go ahead"), so the rule keeping debaser.site's own requests free of copies works without EVERY SITE (store copies ask again on that update); 0.9.7 (R1201-26, live 2026-12-01, e734f3c5; Luke: "Every site from the start", "Yes, everywhere") holds every site from install, so nothing ever asks: a first-run page opens once on install (never on update), [ TAKE IT BACK ] on the SITES page turns it off and on with no box, REMOVE sets a site aside (never shown, framed, copied or noted), and a browser whose site access setting withholds every site keeps the per-site path, said in words (drive `scripts/drive-see-everysite.cjs`, red on 0.9.6 and 8 mutants; `drive-see-owneye-room.cjs` NOT re-run for 0.9.7: it needs a dev server, and its leave is pinned as 0.9.6's); the room no longer depends on that loader (9d0664d4, R1130-74: when it fails, the player
  script is loaded by the file `/api/watch/youtube-widget` names; drive `scripts/drive-yt-fallback.cjs`, red then green; b6e0f61d, the review's three points: a player file that makes no
  player gives up in 3 s, a dropped file falls back to the known one, the route remembers a failure a minute). HEAR through the extension (0.9.3, decision 85, Luke: "Yes, build it now"): the sound graph's [ HEAR ]
  asks the extension first; the key says [ NOW PRESS THE D ICON ], one press of the extension's toolbar key on that tab (the first
  time the browser asks) and the graph moves with the tab's sound, no "sharing this tab" strip; only 128 loudness numbers reach the
  page. Without 0.9.3 the browser's own share, as before. The coordinator's look at 0.9.7 in SERVER's Edge was clean (2026-12-02; the one 403 there is the owner-only REMOTE hello refusing a mock account; since 1f3982e only the owner's tabs send it). 0.9.8 (R1201-39, live 2026-12-02, 5c363d7f; no new permission) brings forward the one machine tab at every press of SEEING MACHINE or SITES, the first-run page included, instead of opening another (checks:changed skipped on the coordinator's ruling: extension-only push; check-see-extension and the three see drives with their mutants green, verify:clean on the commit). 0.9.9 (R1202-11, live 2026-12-02, 5e673f55; no new permission; Luke: "close them for me i tried and i cant") also closes every other machine or first-run tab of the extension at that press, and once after an update, never another tab (everysite T10, red first by mutant keepall); the browser's own update reload was measured closing all of them already; a page of an older install or a dead page can't be reached without the `tabs` permission, so it is closed by hand (right-click a tab, Close other tabs). Waiting: Luke's copy updates to 0.9.9 (unpublished; no store upload) and he takes one look at
  openfront.io; Luke uploads the Edge store zip himself (docs/extension-store/README.md); Firefox submit when the coordinator relays
  that the Mozilla key is in .env.local. REAL PAGE (extension 0.9.0, decision 81):
  a pick under LENS ▾, and AUTOMATIC's way only where INSIDE DEBASER can't (sign-in pages, sites that refuse frames); the tab goes to the site itself, signed in, with BROWSER's bar along the top (never on sign-in, bank or payment
  pages, never in another tab), and back on BROWSER its pages are in HISTORY (addresses and titles only). Luke updates his Edge copy
  to 0.9.1 from the EXTENSION window. FIREFOX (extension 0.9.1, decision 82; Luke: "On Mozilla's store too"): built and proved in
  Firefox 161 (`scripts/drive-see-firefox.cjs`), the same files with a bridge on debaser.site so the two can talk; it goes on Mozilla's
  store, listed, once Luke makes his Mozilla account and key and pastes the key into `.env.local` himself
  (`docs/extension-store/firefox.md`; `scripts/sign-firefox.cjs` refuses without it). Waits on him; then Mozilla's review (can be days).
  openfront.io (Luke: "find a way
  at all costs and persist in making openfront.io work and be user friednly within debaser.site browser") waits on his look.
- The shelf: BROWSER and REMOTE are marked WIP (f648c04).
- REMOTE through the site, the third way: HIDDEN, half built (2026-11-28). Its GATE came first (b52c814): a
  measurement with made-up frames (`scripts/host/screens-site-gateway.cjs --gate`, started and stopped by
  `engine/bench/site-way-gate.cjs`; one line in `next.config.ts` passes `debaser.site/api/screens/site-socket` to
  it, so no tunnel rule). Measured once, ten minutes, 3.5 Mbit/s, 60 frames a second, from a hidden browser on
  SERVER through Cloudflare and the tunnel: there and back 52 ms in the middle (99%: 70 ms), no frame lost or
  skipped, no pause over a quarter second; about 1 frame in 22 arrives paired with the one before; a build on
  SERVER at the same time made frames up to 268 ms late for a few seconds (`engine/BENCH.md`). On those numbers the
  coordinator gave the go. SERVER's half is on `main`: the owner's pass (`/api/screens/site-way`), the gateway
  carrying real frames, sound and control between a browser and the PC's engine without ever queueing, and the
  20 GB month counted in `G:\DEBASER-HOST\screens-site-usage.json` (no database; a lost file restarts that month's
  count), proved against a pretend engine. The PC's half (50 of 50 tests, 2026-11-28) RUNS ON THE GAMING PC since
  2026-11-28 19:07Z (file SHA256 9E7E38A5...1D96, swapped in on Luke's word "swap, and add the gateway now"; the
  engine before it kept as `debaser-engine.before-site-way-2026-11-28.exe`; its router port opened again), and the
  gateway is on SERVER's kept-running list since 19:07Z (`site-way-gateway` in services.json, a copy in
  `G:\DEBASER-HOST\site-way-gateway`, listening on 127.0.0.1:8481 only). One look through it from SERVER, no browser
  (19:08Z): the PC's own picture came through, 168 pictures in 3 s at 1720x720, about 3.3 Mbit/s, the engine saying
  `THROUGH THE SITE` while it was watched and letting go after. The page's side is LIVE for THE PC's owner since
  push 6 (2026-11-28, Luke: "always automatically using the best option with it still being selectable in every
  case"): SETTINGS, ROUTE has a WAY choice, AUTOMATIC (the default: straight to the PC, and through the site by itself
  when no straight line connects in 10 s) / DIRECT / ROUTER PORT / THROUGH THE SITE, remembered in that browser; a
  line under the route says which way and why, and through the site the month's use of 20 GB. Proved locally by
  `scripts/drive-screens-site.cjs` (13 of 13). NOT proved: Luke's own try away from home (the hotspot steps went to
  the coordinator), hard NAT, hotel or campus networks.
- REMOTE's list (59dadbbe, 2026-11-29, Luke: "Yes, fix it (Recommended)"): opening it asks both machines again at once
  (a room opening is still held to one ask in 10 s); the site waits 5 s for an engine's "is it there?" (hellos and
  settings keep 2 s); for the owner, a silent PC shows `[ THE PC :: NOT ANSWERING RIGHT NOW: TRY AGAIN ]` in its place,
  which asks again (`ASKING IT AGAIN`) and gives way to THE PC when it answers; strangers still see nothing. Proved by
  `Temp/check-screens-host-list.cjs` and `scripts/drive-remote-list.cjs` (pretend engines, local mock server, 4 of 4).
- REMOTE's "here I am" from the owner's tabs only (live 2026-12-02, 1f3982e; coordinator's GO): every page's head carries
  `<meta name="debaser-remote">`, the SHA-256 of the owner's account, and only a tab whose account hashes to it asks, so
  no other member's console shows the 403 any more; the route's own owner check is unchanged. Read live on /forum and
  /users: the meta equals the owner's hash, the plain id is in neither page. Proof: `Temp/check-remote-hint.cjs` (18).
- REMOTE from any Wi-Fi (REMOTE-ANYWHERE; plan `remote-anywhere-plan.md` in the 69ad notes folder): three ways, tried in
  order: the direct line as today; a port on his router opened by the PC's engine itself (his "Yes, automatically"; the
  Virgin Hub 5 answers and has a public address, seen 2026-11-28); and through the site as the slow fallback (Luke,
  2026-11-28: "Build, capped, 20 GB (Recommended)", after being told Cloudflare's free-plan video rule covers the tunnel, no
  bill, at worst the free account cut off; his Cloudflare billing lists "Only the domain"). The first two ways are on
  `main` (0d7275df, 2026-11-28; SPEC-screens.md "Away from home with no setup"): the engine's `--router-port` asks the
  router for the picture's one port, an hour at a time, and gives it back when it stops; the view says `OVER THE
  INTERNET (DIRECT, ROUTER PORT OPENED BY THE ENGINE)` and `[ SETTINGS ]` gets a ROUTE part. Proved on the gaming PC by
  the engine's own tests (41 of 41, against a pretend router; a broken copy fails 10). RUNNING ON THE GAMING PC since
  2026-11-28 14:29Z (file SHA256 B2CE8AF3...3ED9, swapped in on Luke's word; the earlier engine is kept beside it as
  `debaser-engine.before-router-port-2026-11-28.exe`). The real Virgin Hub 5 gave the port: the engine's log says
  `router port: OPEN: outside port 54321 ... for an hour at a time, asked for again every 20 minutes`, and the Hub,
  asked one read-only question, said UDP outside port 54321 leads to 192.168.0.30:54321, named "DEBASER engine video",
  3540 s left (so it does give a timed port). The port number is a new one at each engine start. One watch-only viewer
  from SERVER (home network) got the picture, and `[ SETTINGS ]` showed ROUTE `ROUTER PORT: OPEN (54321)`. NOT PROVED,
  and not provable from inside the house: a connection from outside (his own try from a phone hotspot, owed). The site
  way: half built (the bullet above), hidden until picture, control and sound all work.
- THE HEADLESS LOOK-AND-CONTROL TOOL (R1201-16 part B; SPEC-screens.md "The headless tool"): on `main` since 3b30a3ce
  (2026-12-01 23:41Z), LIVE since 2026-12-02 06:55:51Z (54ba779). `scripts/remote-eye.cjs` lets a session on SERVER look
  at and, with leave, control a screen through the PC's engine; `/api/screens/host` answers it only for a request made on
  SERVER itself that carries the key, and reads the address headers through `app/lib/net/visitor-address.ts`. The key
  (`SCREENS_HEADLESS_KEY`, made on Luke's "Now walk me through") is in SERVER's main `.env.local` (his "Yes, copy it")
  and TOOLING's worktree, never printed; a worktree takes it with `node I:/DEBASER/sessions/tools/remote-key-copy.cjs`.
  Luke added the `SCREENS_HEADLESS_KEY_SHA256` line to `G:\DEBASER-HOST\site.env` himself (06:51Z). First live try,
  Luke watching: the League check said no match; (a) a look at the gaming PC worked (06:56Z); (b) the pointer moved once to
  the middle (06:58Z), no click, no typing. Proved by his eyes: "Yes, it jumped". Off at once: the file
  `I:\DEBASER\sessions\remote\off`; for good: delete that site.env line. Proved locally by `Temp/check-remote-eye.cjs` and
  `Temp/check-screens-headless.cjs` (both SERVER-only in the lane's list) and the local proof (GATE, c1/c2) on the
  moved code. The four robustness fixes from a second opinion (pointer channel awaited, watcher re-entry, lock
  stealing, CRLF mid-text) are on `main` since 9c31d21f.

## Waiting on Luke
- BOARD CARDS (Luke's yes; live 2026-12-23 04:10Z, dc25babc): an open post about a book, a recommendation, a document or
  a MEDIA item shows it on a card, and a highlight is a quote. Pictures: `docs/lanes/forum-media-cards/`.
- CARDBOT's log setup (2026-12-06): with Hearthstone closed, double-click `C:\DEBASER-SETUP\RUN-ME-hearthstone-logs.cmd`
  (one administrator OK) on the computer you play on. It turns on the game's match log and puts it in
  `C:\Users\lukek\Hearthstone-Logs`, the folder to pick in CONNECT LOGS FOLDER when LIVE arrives (push 2).
- Minecraft (Bedrock Horizons, step B), 2026-12-05. playit is claimed and both tunnels exist; the rest waits on Luke:
  1. Done 2026-12-06: token in, Geyser registered, and Bedrock joined through playit (.Sweden1971, 12:45). The far
     view showed black and too close; the mod session (R1205-13) is fixing it.
  2. Join from Java (`dismissed-bam.tun.ply.gg`) and from Bedrock (`dismissed-reimburse.tun.ply.gg`, port 19132). Op yourself through `MC-command.cmd`, then break a block and roll it back with
     `co rollback`.
  3. Far terrain (steps C and D): join from Bedrock and look past render distance for the far land: hills, lakes and
     coast in the real world's colours, east and west the right way round. Try `/bh view low`, `medium` and `high`,
     noting the frame rate for each. The next join downloads the four new packs, 70 MB in all (the fix of 2026-12-06:
     the far land should be lit, with nothing laid over the ground near you; look for a gap or an overlap where the
     real world ends).
- Tailscale: the laptop, phone and gaming PC join his tailnet so sessions and the heavy lane can reach them (his choice,
  2026-11-27; `docs/sessions.md`, "Which machine does what"). On each: get Tailscale (tailscale.com/download on the laptop
  and PC, the app store on the phone), open it, sign in with the same account SERVER (`debaser-server`) uses; nothing else
  to set. Then tell the coordinator: a session writes the exact clicks for the laptop app's SSH connection to SERVER.
  Cloud sessions for reading work need the cloud set up for the repo (his click).
- Edge on SERVER (asked by the PC setup session, 2026-11-27; it needs admin rights a session doesn't have): Settings,
  System and performance, switch off "Startup boost" and "Continue running background extensions and apps", to free memory.
  Optional, never answered: moving the database tools off the connection pooler (about 210 MB freed, a minute of database
  downtime).
- REMOTE to the gaming PC was off for about ten minutes (2026-11-28, 14:19Z to 14:29Z) and is back. Its graphics card
  had failed at 13:36Z while the game Deadlock was open (Windows: NVIDIA GeForce RTX 3060 "status Error, device problem
  code 43"; dwm.exe crashed seven times), so no engine, old or new, could start: `NOT SERVING. Could not open the
  graphics card (0x887a0004)`. The first run of the router-port swap met that and put everything back. Luke restarted
  the PC himself ("I'll restart it (Recommended)"), the card read well again, and the second run went through. If REMOTE
  to the PC ever gives no picture again and the engine's log says that line: look at the card first; a restart cured it.
- REMOTE to the gaming PC (2026-11-28): the lasting fix is in. It had stopped connecting because the PC's engine, started
  at sign-in, came up before the Wi-Fi had its address; the engine now reads the PC's addresses at every viewer's hello,
  and the PC runs that engine (swapped on his "Yes, swap it"; old file kept beside it). A test viewer from SERVER got the
  picture over the home network. Owed: his own try from the laptop on the home Wi-Fi. A real PC restart happened
  2026-11-28 14:26Z: the engine came up by itself at his sign-in and answered.
  REMOTE-ANYWHERE is still working (his "get it working from any wifi, remotely, no setup": a way through the site itself,
  "okay but make sure it doesnt cost and look into it"; the engine opening a router port by itself, "Yes, automatically";
  "Wait until sound works too"). Briefs and research: `remote-*.md` in the 69ad notes folder.
- REMOTE from any Wi-Fi (2026-11-28): the engine that asks the router for a port is on the gaming PC and the port is
  open (above). Owed: his own try from his phone's hotspot, the only proof that it works away from home (the clicks
  went to the coordinator with the swap's result). Both of the later steps are done (2026-11-28 19:07Z, on his "swap,
  and add the gateway now"): the engine with the way through the site, and its gateway kept running on SERVER.
- SCREENS relay: activate Cloudflare Realtime/TURN on his account (he ticks the terms and pays himself), then paste the
  key into the RELAY KEY form.
- Off-site backup (Proton Drive, task `DebaserOffsite`) is built but off until he runs
  `C:\DEBASER-SETUP\proton-backup-setup.ps1`; then the first upload and a restore test are owed.
- BROWSER: the `see.debaser.site` DNS record, whether the machine puts away consent boxes; the Edge Add-ons listing (his eight steps in
  `docs/extension-store/README.md`, then the id; every new extension version is his upload again); updating his Edge copy to 0.8.2
  and, if he wants them, one press on `[ ALLOW EVERY SITE ]` (the browser's own box is his first real press: not driven) and the two
  presses that switch OWN WEB on for OWN EYE's pages; Firefox
  signing (his Mozilla account), if the trial says go. Decided 2026-11-27: the server's eye stays his alone ("Only me (Recommended)", decision 62), the
  icon is the yellow square, no Chrome Web Store for now (decision 63).
- PLAYER-TV, done and live 2026-11-28 (SPEC-player-tv.md; he said "Yes, push it" to local screenshots; not yet seen by
  him on the live site): while a video plays, a small voxel TV sits at the right of the player bar's black and the
  character crawls down to watch it at half size. A file of the site's own plays on the screen; YouTube shows stills;
  Vimeo, Twitch and his server films a dark screen ("Not now" to the bridge change that would show them). Proved on a
  local mock server only; the floating player's TV too (2026-11-30, `scripts/drive-player-tv.cjs --float`: a site file
  moving on the screen, YouTube stills, the character at the seat, gone when the float is closed; no fault found).
- Google sign-in check on debaser.site from his own browser.
- Two drawings for the keys above the player (R1201-33, 2026-12-01): `assets/icons/tv.png` (the room key, and the same TV
  as the stream key at the bar's left, slot `mark-tv`) and `assets/icons/globe.png` (brings the hidden site window back,
  slot `mark-globe`), each 48x48 shown at 24 (`assets/icons/README.txt`). Until each lands its key reads ROOM or WINDOW.
- The gaming PC's security (Defender off, dead startup entries, old encrypted files in `C:\tmp`): his to change.
- POPOUT on hold. Test-account rooms left after the R1130-29 delete (2026-11-30: 18 CANVAS rooms and 3 test lines gone): B's music room dcc13d48 and 13 companion-drive rooms of 2026-11-14 with board threads, not in his OK; the coordinator asks him.
- Optional private GitHub backup of the game repo (needs his clear yes).
- Asked by the PC setup session: whether SUNSHINE's engine can hold its frame buffers only while someone watches
  (about 1.5 GB held while idle).

## Known red checks
The list the runner reads is `scripts/known-red-checks.cjs` (with each one's date and reason; adding to it is Luke's
call): a full run failing only these no longer makes `checks:changed` say FULL RUN DUE.
- `check-hidden-accounts` (the house account, Luke's choice).
- `scripts/drive-settings-sheet.cjs` (a drive, not in the runner's list): since R1201-10 (live 5f93f83, 2026-12-01) [ THEME ]
  and the meters sit on each settings window's title line (STARFIELDPLUS as numbers only, THEME atop its first column), every
  window is three columns, and the KNOWN SHORT list is empty: 21/0 in NIGROSINE, and every window's title line whole (31-33px)
  under MARMALADE NECTARINE and TIGERBREAD CRUMB. PREFERENCES in those two themes (the worn theme's family rows open: was 751
  of 654 at 1366 in CRUMB) fits since R1201-34 (live 71264160): frame 81-656, bar at 674, Tab 45/45. Re-measured on 888bb3e
  (2026-12-04, R1201-10's close): as a guest 15/0, and signed in (`--signed-in`, a made-up account in the mock store) 12/0;
  every settings window whole at 1366 x 768 both ways (AQUARIUM 554 tall, STARFIELDPLUS 546, STARFIELD 376), nothing short.
  Since push 2a of SPEC-starfield-3 (2026-12-07, coordinator-1206's ruling A): CYCLICAL OMEGA's sheet, with every STARFIELDPLUS
  knob, is 678.5 tall (its meters numbers on the title line since 2026-12-11) and on SHORT_ON_SMALL (cap 679): on 1366 x 768 it opens at 575 and scrolls inside; whole at 1920 x 1080.
  Whoever picks up R1201-10 (the shared-head redesign) takes it off the list when it fits.
- The whole suite, split (f348c9a7, 2026-12-02 08:13-08:44Z, lane 3748407): 337/340. The gaming PC took its 340 at once;
  SERVER ran its 14 (the 10 listed, check-free-models-agy and check-seeing flagged, check-build-trace and check-not-judged
  needing a build) after building first (no build of HEAD on record). Red: `check-hidden-accounts` (on purpose);
  `check-modules` ("its word reads on the bar", line 73, on a build of HEAD: real, likely R1201-34's glass bar);
  `check-structure` (`app/m/room/[id]/page.tsx` not through PhoneScreen, PhoneRoom with no scratch check: real, R1130-71
  step 6). `check-build-trace` judged and green on SERVER. check-topbar-word's red at 06:43Z was a stale build: 1/1 on a
  fresh build of d1b21f50 (08:13Z).
- The whole suite on the gaming PC, 2026-12-02 (61041c75): 335/337, only `check-hidden-accounts` red; `check-build-trace` not
  judged there (green in verify:clean's fresh build). The PC ignored server-only.json in a full run (until TOOLING's split is
  in), so five server-only checks (app-install, auth-at-once, modules, signup-confirm, topbar-word) passed against its old
  build of 2026-12-01 19:54Z: those passes do not count (TOOLING re-runs them on SERVER against a fresh build).
  Re-run on SERVER against a fresh build of d4c792ae (61041c75 and its STATE line), 2026-12-02 03:41-03:43Z: 5/5 passed,
  so they count (65dbf6e8 too: 5/5 at 03:37Z).
- The whole suite on the gaming PC, 2026-12-02 (9f999a98): 334/337. Red: `check-hidden-accounts` (on purpose) and
  `check-remote-eye` (ENOENT making `I:\DEBASER\sessions\remote`: the PC has no I: drive; passes where I: exists); not
  judged: `check-build-trace` (stale build there; green in verify:clean's fresh build of the same commit).
- The whole suite, 2026-11-30 (27fd3eca, run on SERVER): 297/298, only `check-hidden-accounts`.
- The whole suite on SERVER, 2026-11-27 (475d48d): 268/269, only `check-hidden-accounts`. Earlier that day: 261/264, then the two that were the coordinator's own change fixed (check-backdrops,
  check-build-trace); the live-database checks that were red after the move pass since 2026-11-22 (vault locks re-made,
  Edge fallback, check-auth-at-once reads the site's own address).
- LIFE FOUR (on `main` 2026-12-23, b6cf0f09; nothing on the site calls it): the village's people eat less to make a store last, wild bushes feel the weather, shared stores can end, and
  strangers and children are let come by the bread people know of. Still on no page. `docs/lanes/life/REPORT-four.md`, `YEAR-STORE.md`, `FOOD-LAWS.md`; check `Temp/check-life-store.cjs`.
- LIFE FIVE (on `main` 2026-12-23; nothing on the site calls it): the lonely, leaving, a stranger weighed as two hands and a sack, what a winter teaches, a claim to the ground worked,
  a cold land's own calendar. The last one in a village is seldom left alone now, and nearly three times as many starve; one law does it. Still on no page. `docs/lanes/life/REPORT-five.md`, `YEAR-DOOR.md`; check `Temp/check-life-door.cjs`, count `scripts/life-count.cjs`.
- LIFE SIX (branch `claude/life-six`, not on `main` yet; 2026-12-26): a child's hunger is its carer's, and somebody opens their own ration or seed corn before robbing, if that looks the better. Children seldom starve beside a
  neighbour's store now; as many people starve as before, and fewer children are born. Still on no page. `docs/lanes/life/REPORT-six.md`, `YEAR-CHILD.md`; check `Temp/check-life-child.cjs`, replay `scripts/life-again.cjs`.
- ONE CARD (Luke's yes to both places; live 2026-12-23 04:10Z, dc25babc; pictures in `docs/lanes/forum-media-cards/`): FOR YOU's lanes MEDIA, FROM YOUR YOUTUBE, FROM YOUR BROWSING, LIVE NOW and BOOKS, and the finds in BROWSER's MEDIA tray, are MEDIA's own card (`CardHost` in `media-card/card-parts.tsx`; `PickCard` in `ForYouParts.tsx`; `TrayCard` in `seeing/SeeingTray.tsx`). A browsed thing or a find is handed to the card with no address and no platform's id, so the card asks nobody about it. Proof: `scripts/drive-one-card.cjs` (needs `NEXT_PUBLIC_GOOGLE_VIDEOS_LINK=on`).
