# BEDROCK HORIZONS: the mod, a crossplay server on SERVER, and its page on /projects (Luke, 2026-12-05)

Finish Luke's Bedrock Horizons mod (Distant Horizons-style far terrain for Bedrock players), run it on a Java + Bedrock
crossplay Minecraft server on SERVER, and give it its own project page on debaser.site with how to join, the address
and a live status line.

## What Luke asked for
2026-12-05, in a session he opened: "i want to finish up my bedrock infinite horizons mod i was working on with claude
on the home pc, i want it working and i want to test it on the server, i want to set up a server on my server that im
hosting with the mod and crossplay to allow bedrock users to experience certain features with me, i want to make the
link to the server and the explaination available on the website as a project."

## Where things stand (found 2026-12-05, read-only)
- **The mod** lives on the gaming PC at `G:\bedrock-horizons` (reached from SERVER with `ssh gaming-pc`). A local git repo,
  3 commits (newest `8828dbb` "Pixel pipeline ..."), **no remote**, and 8 files changed but not committed
  (+191/-27: `BakeCli`, `GreedyMesher`, `LodTile`, `Placement`, `RegionPacks`, `Tests`, `pack/GeometryWriter`,
  `pack/PackWriter`). Last touched 2026-11-20. Its `README.md` is the design document; the concept page is the artifact
  https://claude.ai/artifact/CVfgcABaAVLc7k5qKzYsxn ("Draft 7 · Pixel pipeline built").
- **Built:** `core/`, plain Java 17 with no dependencies: the LOD baker, greedy mesher, Bedrock geometry and pack writer,
  texture atlas with glow maps, placement maths (shrink-and-move from the eye), the per-device model budget
  (LOW/MEDIUM/HIGH from Floodgate's device type), village stand-ins from the seed, region packs with fixed UUIDs and
  content versions, dirty-tile tracking, and the "pixel pipeline" (baked pixel-art tile textures). Measured on a
  synthetic test world (`NoiseWorld`) only. A test pack and `/function bh_place` exist for a flat Bedrock world.
- **Still to confirm in game (from the README):** up-face UV orientation (`GeometryWriter.UP_FLIP_U/V`), the normal-map
  convention, whether far models load in unloaded chunks, east/west mirroring, Fancy vs Vibrant Visuals, frame rate.
- **Not built:** the Paper plugin (real world data, block-change events, region pack builds) and the Geyser extension
  (placing models per Bedrock player, live patches). Both need a JDK and Gradle. Paper 26.3 itself needs Java 25, so
  the build kit is Temurin JDK 25 (portable, in `I:\DEBASER\minecraft\build-tools\` on SERVER since step B).
- **SERVER:** 32 GB of memory (core.md still says 16), about 15 GB free beside Supabase and the site; `I:` has ~3.5 TB
  free, `C:` and `G:` ~21 GB each. No Java installed. The gaming PC has Java (Oracle's `javapath`) and Bedrock.
- **The site:** `/projects` lists `ARCHIVE_PROJECTS` from `app/lib/projects/debaser.ts`; its own note says "a second
  project is one more entry here plus its own page". Today it has one project (DEBASER).
- **Networking:** the Cloudflare tunnel carries the website only; it can't carry Minecraft. Geyser's own guide (checked
  2026-12-05 via Context7): the Bedrock port 19132 needs TCP and UDP since NetherNet; playit.gg is its suggested tunnel
  when ports can't or shouldn't be opened (ngrok won't work, no UDP). Consoles can't type in a server address: the
  guide's ways round it are MCXboxBroadcast, BedrockConnect and LAN emulation.

## Decisions (Luke, 2026-12-05, multiple-choice boxes)
1. **Editions:** "Java server + Geyser (Recommended)": one Paper server; Java joins directly, Bedrock (phone, console,
   Windows) joins through Geyser + Floodgate into the same world. Matches the mod's design; nothing rewritten.
2. **Connection:** "playit.gg tunnel (Recommended)": a playit.gg agent on SERVER, home IP hidden, no router changes.
   Risk said: a little extra lag, and a free outside service (paid tier exists).
3. **Who joins:** "Open to anyone" (not the recommended whitelist). So protection matters (decision 6).
4. **Site page:** "Explainer + address + live status (Recommended)": a second row on /projects opening its own page:
   what the mod does, how to join from each device, the address with copy buttons, and a live "ONLINE · n players" /
   "OFFLINE" line.
5. **Finished means:** "Everything before anyone joins": the full mod (Paper plugin, Geyser extension, live patches)
   works before the server opens to the public.
6. **Protection:** "Land claims + rollback + backups": GriefPrevention (claims with a golden shovel), CoreProtect
   (every block change logged, undo by command), and a nightly world backup to `I:` (30 kept).
7. **World:** Luke: "while testing use a new surival worlds, i will soon grab an old world to use, or perhaps a few to
   combine." Fresh survival worlds for testing; the launch world comes later from his old worlds (candidates on the
   gaming PC: `E:\minecraft server stuff\minecraft 2024`, `H:\games\minecraft server shit`, the 2018-2023 Bedrock
   backups in `E:\Backups\MinecraftUWP_bak`). Combining worlds is its own step (below), done when he hands them over.
8. **Uptime:** "Always, capped at 6 GB (Recommended)": starts with SERVER, restarts after a crash, Java heap capped at
   6 GB so the website never slows.
9. **While it's built:** "Private test server (Recommended)": runs on SERVER from the start with a whitelist of Luke (and
   test accounts) only; the site page is built but hidden until launch day, when the whitelist comes off and the row
   appears on /projects.
   **Changed 2026-12-05 (step B):** to "Bedrock Horizons server: the whitelist starts empty. How should your own Java
   name and Bedrock gamertag get on it?" Luke answered "everyone can join". The test server runs open, with no
   whitelist. Protection is the claims, the rollback and the backups (decision 6). The site page still stays hidden
   until launch.
10. **Luke plays on:** "Both": test every stage from Java and from Bedrock.
11. **Address:** "Free playit.gg address (Recommended)": the random free addresses (one for Java, one for Bedrock), shown
    with copy buttons; swappable later for a nicer name without touching the server.
12. **Consoles:** "Both": MCXboxBroadcast as the main way (the server shows in the console's Friends tab via a bot Xbox
    account Luke creates himself; Claude never sees its password), with BedrockConnect DNS steps on the page as backup.

## Firm lines for the build
- **The mod's code stays its own repo**, not inside debaser.site. First step pushes it to a new private GitHub repo
  (Luke's OK needed to create it) so it's backed up and both machines can reach it; until then, never lose the 8
  uncommitted files (commit them first, after reading them).
- **Mod work and in-game tests run on the gaming PC** (it has Bedrock and Java, and is the heavy lane); the server runs
  on SERVER. Gradle/JDK builds are heavy steps: through heavy-step.
- **Installs** (Java 25 runtime and JDK, Maven, Paper, Geyser, Floodgate, GriefPrevention, CoreProtect, MCXboxBroadcast, playit.gg agent) only
  from their official sources, under Luke's standing install OK (2026-12-04), each named in the report.
- **No secrets in the repo:** the playit.gg agent's secret key and the bot account's sign-in stay in the server folder
  on SERVER, outside every repo. Luke does the playit.gg and Microsoft sign-ins himself.
- **Database:** none needed. The status line reads the game server directly. A whitelist-request form would need a table
  and Luke's separate OK (offered, not chosen).
- **Art rules:** the project page uses no drawn art from code; any picture is a `SpriteSlot` placeholder for Luke's
  own art. In-game screenshots Luke takes himself are fine to show.
- **SERVER stays a web server first:** the 6 GB cap, and the Minecraft process at below-normal priority.

## Build steps (each a commit, each proved before the next)
**A. Secure the mod.** Read and commit the 8 uncommitted files on the gaming PC (run `Tests` first); create a private
GitHub repo (Luke's OK) and push. Install JDK 21 + Gradle on the gaming PC if missing. Reuse-first card for the plugin
and extension (`reuse-first` skill): Geyser's extension API, Geyser custom-geometry/resource-pack docs, existing far-view
projects for Bedrock, Paper's chunk APIs.

**B. Private test server on SERVER.** Folder `I:\DEBASER\minecraft\` (big drive). JDK 21, Paper (latest stable),
Geyser-Spigot + Floodgate, GriefPrevention, CoreProtect. `-Xmx6G`, whitelist on (Luke's Java and Bedrock names;
Floodgate names start with `.`), fresh survival world. A Windows scheduled task starts it at boot and restarts it on a
crash; a nightly backup task copies the world to `I:\DEBASER\backups\minecraft\` and keeps 30. playit.gg agent as a
service (Luke links it to his account). Double-click scripts in `C:\DEBASER-SETUP\` for Luke: start, stop, add to
whitelist, restore a backup. **Proof:** Luke joins from Java and from Bedrock through the playit addresses; a block
broken then rolled back with CoreProtect; a backup restored to a copy; the site still answers fast with the server busy.

*Step B as built (2026-12-05):*
- **Mod:** commit `a8a7caf` on the gaming PC (16/16 Tests pass), pushed to the private repo
  `github.com/SpookySweden/bedrock-horizons` (branch `master`). A clone is on SERVER at `C:\DRIVES\G\bedrock-horizons`.
  The gaming PC has no GitHub sign-in, so pushes go from SERVER.
- **Server software** (official downloads, checksums checked):
  - Paper 26.3 build 273, run on a portable Temurin 25 runtime (`I:\DEBASER\minecraft\jre`; nothing installed into
    Windows)
  - Geyser-Spigot 2.12.1 b1318 and Floodgate 2.2.5 b141, with Geyser's `auth-type: floodgate`. For playit's Bedrock
    tunnel Geyser uses `transport: nethernet` with `signaling.mode: nxs` (endpoint `https://nethernet.playit.gg`,
    advertised address 147.185.221.215:23440), set by `scripts\geyser-playit.ps1`. The nxs token is Luke's: he copies
    it from playit and double-clicks `MC-playit-token.cmd`, which writes it without printing it.
  - GriefPrevention 16.18.8
  - CoreProtect: release 24.1 refuses 26.3, so it is built from PlayPro/CoreProtect source at a pinned commit by
    `scripts\build-coreprotect.cmd` (JDK 25 + Maven 3.9.16 in `build-tools\`), commit caba570234, built with
    `-Dproject.branch=development` (without a branch name the jar refuses to start). It uses DuckDB storage and is
    enabled. Swap it for the release jar once 26.3 is supported.
  - playit.gg agent 2.1.0, the stand-alone signed exes in `I:\DEBASER\minecraft\playit` (nothing installed, no admin
    prompt). Claimed to Luke's account through his own signed-in Edge (`playit-claim.ps1`; agent `DEBASER-SERVER`); the
    key sits in `playit\secret.key`, never printed or committed. `scripts\playit-run.ps1` keeps it running beside the
    server.
  - Tunnels on the free "Automatic" location: Java `dismissed-bam.tun.ply.gg` (to 127.0.0.1:25565; answered a
    server-list ping from outside, 384 ms) and Bedrock `dismissed-reimburse.tun.ply.gg` port 19132, playit's "With
    Geyser" type (to 127.0.0.1:19132; playit calls it experimental and free while tested; it may become paid or go).
- **Settings:** `scripts\configure.ps1` (re-runnable):
  - no whitelist (changed decision 9)
  - RCON on localhost only, for the scripts; its password is generated once and never printed
  - the world pauses 60 s after the last player leaves
- **Running it:**
  - `scripts\run-server.ps1`: `-Xmx6G`, below-normal priority, restarts after a crash and backs off after 4 exits in
    10 minutes; `stop.flag` stops it for good.
  - Scheduled task `DebaserMinecraft`: at sign-in plus 1 minute, through `start-hidden.vbs` (starts the server runner
    and the playit runner).
  - Scheduled task `DebaserMinecraftBackup`: 04:30 nightly, runs `backup.ps1`. It pauses saving during the copy, zips
    `world` (one folder holds all dimensions in 26.x) plus claims, the rollback log and settings into
    `I:\DEBASER\backups\minecraft\`, and keeps 30. `restore.ps1 -To <folder>` restores to a test copy; `-Live` moves
    the current world aside and never deletes it.
- **Luke's double-clicks:** `C:\DEBASER-SETUP\MC-start / MC-stop / MC-command / MC-backup-now / MC-restore.cmd`, with
  `MC-README.txt` explaining each one, the addresses and the Bedrock token step. All of `server-ops` is copied into the
  mod repo (`server-ops/`, commit `0b2e855`).
- **Proven:** the server starts with all four plugins, the Java address answers from the internet, a backup restored
  to a test copy matched byte for byte, the site answered in 0.2-0.4 s with the server idle. **Not yet:** Bedrock
  (waits on the token), a join from either side, a CoreProtect rollback in game, site speed with a player on.

*Reuse card for C and D (2026-12-05, a quick read; check everything against the Geyser 2.12 and Paper 26.3 sources before building):*
- **Reuse**
  - **For C:** Querz NBT (MIT) to read region files without loading chunks. First confirm it reads the 26.x chunk
    format. Bukkit block events mark tiles dirty: break, place, explode, physics. Pistons, fluids, fire and WorldEdit
    are not checked yet.
  - **For D:** the Geyser API.
    - `SessionLoadResourcePacksEvent` gives per-player packs, sent at login.
    - Packs are made with `PackCodec.path`.
    - The device type comes from Floodgate.
  - **Write ourselves:** the baker, the manifest/geometry writer (plain JSON; no maintained library exists), the
    dirty-tile queue, the budget and the root-bone animation. These are already in `core/`.
- **Rejected**
  - Distant Horizons, Voxy, Bobby: Java-client mods only.
  - No Bedrock or Geyser far-view project exists to reuse.
- **Risks, ordered by when to test them**
  1. Geyser's custom-entity API (experimental since API 2.11) only re-skins entities the Java server spawns. It
     can't make client-only ones. Each far model may need a real carrier entity (a display entity or armor stand) per
     player, which Geyser re-skins. Prove this first in step D.
  2. Packs load only at login, so live patches can't ride on packs. They need entity properties or animation, or a
     re-join; GeyserPackSync does that with a transfer.
  3. The API is experimental: 32 properties per entity type, registered at startup only.

**C. The Paper plugin (real terrain).** Reads real chunks (replacing `NoiseWorld` with a `WorldSource` over the live
world), bakes region packs with `core/`, marks dirty tiles on block events, writes packs Geyser can serve. **Proof:**
packs baked from the test world; their previews match the world from above; Tests pass.

**D. The Geyser extension (what Bedrock players see).** Sends the region packs at join, places each player's far
models by their position and device budget (`Ladder`, `DevicePreset`), moves them as the player moves, swaps in live
patches after the quiet period. Settle the README's "still to confirm in game" list here. **Proof, on the gaming PC
first, then the SERVER test server:** far terrain visible from a Bedrock client, not mirrored, frame rate noted per
preset, a block change showing in the far view within the patch delay; and a Java client unaffected.

**E. Consoles.** MCXboxBroadcast extension with Luke's bot account; BedrockConnect steps written for the page.
**Proof:** the server shows as a joinable friend's world on a console or the Xbox app.

**F. The project page (hidden until launch).** `ARCHIVE_PROJECTS` gets a second entry and `app/projects/bedrock-horizons/`
its own page in the site's window style (`docs/design.md`): what it is, how to join (Java, Bedrock on phone/Windows,
console via friends or DNS), the two addresses with copy buttons, and the live status line. The status comes from a
small server route that pings the game server's status port on SERVER (Java server-list ping on localhost), cached
for ~30 s, saying OFFLINE when it gets no answer. Mock: a fixed "ONLINE · 2 players" for local dev, chosen by a
`NEXT_PUBLIC_*` switch like the other features. Hidden by a flag until launch (the row and the page both). **Proof:**
the usual loop (verify, checks:changed, capture + audit, deploy-status, `npm run read`), plus the status line flipping
between ONLINE and OFFLINE locally when the test server stops.

**G. The launch world.** When Luke hands over his old world(s): check each one's version and size, upgrade them on a
copy, and if combining, merge chosen regions into one world (a chunk tool such as MCA Selector or Amulet, picked by
reuse-first). Bedrock worlds convert to Java format first. Show Luke the merged map before it replaces the test world.

**H. Launch.** Whitelist off, the page and the row on, STATE.md updated. **Proof:** joins from Java, Bedrock and a
console through the public addresses; the page live on debaser.site with the right status.

## Risks said to Luke
- **Open to anyone on the machine that hosts the website.** Griefing is covered by claims, rollback and backups; load is
  covered by the cap; but a crowded server or an exploit in a plugin is still a risk to SERVER. Plugins stay updated; the
  server runs as a normal user, not an administrator.
- **The mod is the long pole.** The two missing parts are real engineering (Geyser's handling of many custom models per
  player is the big unknown); "everything before anyone joins" means the public launch waits on them.
- **Free services may change:** playit.gg's free tier, MCXboxBroadcast (unofficial; Microsoft can break it),
  BedrockConnect's DNS servers. Each has a fallback on the page.
- **Down whenever SERVER is off**, like the website.

## Out of scope (for now)
A whitelist-request form (needs a table), a custom address on debaser.site (paid playit tier), phone layout beyond "not
broken", Bedrock-only server software, any change to the website's hosting.
