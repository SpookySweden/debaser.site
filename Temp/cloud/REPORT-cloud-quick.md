# CLOUD QUICK: report (pilot lane, built in a cloud machine)

STATE: ready

Both cards are built and proved in this cloud machine and pushed on `claude/cloud-quick-pilot` (not on main: for the
coordinator to land). Push history, for the pilot's record: the first pushes (about 22:45Z) were refused with HTTP 403
("Claude doesn't have GitHub access to SpookySweden/debaser.site for your organization") while fetch worked; after this
session's worker was restarted (about 23:15Z) the same push went through, with nothing changed on my side. If a later cloud lane
gets that 403, the fix is GitHub access for the org (https://claude.ai/connect-github, Claude GitHub App with write access)
or a worker restart. Messaging coordinator-1206 from here failed (no session by that name that can take a message from this
one), so this file is the report.

Branch: `claude/cloud-quick-pilot` (from `main` at 93b80f1). Tip: see the last line of this file.

## Card R1206-19 PROFILE EDITOR: unsaved moves are guarded on in-site links

**What Luke will see.** In EDIT LAYOUT, after moving, sizing, adding or taking off a block without saving, pressing any
link inside the site (a module on the top bar like FORUM or MEDIA, a name, a row on the shelf) no longer leaves straight away.
The site's own UNSAVED CHANGES window comes up, the same one CANCEL already shows, and it says
"1 UNSAVED CHANGE. LEAVING LOSES THEM. NO UNDO." The page stays where it is underneath.
- [ KEEP EDITING ]: back to the editor, the move still there.
- [ DISCARD ]: the editor closes and the link goes where it was pressed to go; nothing is saved.
- [ SAVE ]: the layout is saved, then the link goes.
- With nothing moved, links just go, unasked. Links that open a new tab (ctrl/cmd/shift-click, middle button), downloads,
  and links to other sites are left alone (closing the tab or going to another site still gets the browser's own
  question, as before). The tab-close question no longer asks a second time on the way out once DISCARD or SAVE was chosen.

Picture: `Temp/cloud/pictures/r1206-19-leave-asks-1366.png` (the window over the editor after pressing FORUM).

**How.** `app/components/ProfileLayoutEditor.tsx`: while the layout has unsaved moves, a click listener (capture phase,
the same filter the phone's leave guard uses in `app/lib/phone/leave-guard.ts`) holds a same-site link and opens the existing
`UnsavedPrompt` with `intent="leave"`; DISCARD/SAVE close the editor and click the held link again so it does exactly what it
always does. The existing `beforeunload` guard is kept.

**Proof.** `node scripts/drive-profile-blocks.cjs --base http://localhost:3381 --only leave` (new section l), on a local
mock dev server: **6/6 green**:
```
  ok  l: an in-site link with an unsaved move asks first, in the site's own window, saying LEAVING
  ok  l: and the page has not moved: still the profile, the editor still open
  ok  l: KEEP EDITING goes back to the editor with the move still there
  ok  l: DISCARD follows the link, and nothing was stored
  ok  l: SAVE stores the move, then follows the link
  ok  l: with nothing moved, a link just goes, unasked
```
**Red first** (guard planted out: `if (true || gone.current ...) return;` in the click listener):
```
  FAIL l: an in-site link with an unsaved move asks first, in the site's own window, saying LEAVING
  FAIL l: and the page has not moved: still the profile, the editor still open
locator.click: Timeout 30000ms exceeded. (waiting for [ KEEP EDITING ]: the page had already left)
```
Restored, 6/6 again. The existing editor section still passes: `--only editor` 18/18.

**Not covered / not proved here.** The browser's BACK and FORWARD keys while editing still leave without asking (App Router
gives no way to ask before a history move; the phone's room guard does it with an extra history step, which is a bigger change
than this card: say if it's wanted). A key held while clicking (new tab) is deliberately not asked about. Not driven on the
live site (cloud rules: no live site).

## Card R1206-21 PROFILE: a reader who blocked the owner never sees the owner's look

**What Luke will see.** Opening the profile of somebody you blocked: the page shows YOU BLOCKED THIS PERSON. [ UNBLOCK ] in
your own theme, material and background from the very first frame. Before, the owner's theme and background were put on
before the page had loaded, their background simulation started, and then everything switched back. Pressing UNBLOCK brings
the profile back in its owner's look, as before. Nothing changes for anyone else: a profile you have not blocked still opens
in its owner's look from the first frame (push 3b), and moving to one inside the site still cross-fades.

Picture: `Temp/cloud/pictures/r1206-21-blocked-no-look-1366.png` (a fresh load of a blocked profile that has a look: the
reader's own sand background and theme; nothing of the owner's).

**Why it happened.** The first-paint script runs before the page knows who is reading (sign-in lives in the browser, not on
the server), so it put the owner's look on for everyone; and while the reader's block list was still being read, the page also
cross-faded the look in.

**How (both moderation stores, mock and Supabase, sit under the one provider, so both are covered; no database change).**
- `app/lib/moderation/blocked-memory.ts` (new): this browser remembers its signed-in reader's block list
  (`debaser.moderation.blocked-memory.v1`: `{ me, ids }`, account ids only, the reader's own list in the reader's own
  browser; forgotten when the sign-in has been read and nobody is signed in).
- `app/components/ModerationProvider.tsx`: keeps that memory each time it reads or changes the list, and says `blocksKnown`.
- `app/lib/profile/look-boot.ts` + `app/profile/[userId]/page.tsx`: the first-paint script now gets the owner's id and puts
  nothing on when the memory says the reader blocked them (an id that is not plainly an id gets no script at all).
- `app/lib/profile/borrowed-look.ts` + `app/components/PublicProfileWindow.tsx`: until the block list is known, a look not
  already on screen waits (a first-paint one stays). The profile's song also waits for the list before it may start by
  itself (same flash, by ear: a blocked profile's song must never start).

**Proof.**
1. Browser drive, `--only blockedlook` (new section m), fresh load watched from before the first paint: **6/6 green**:
```
  ok  m: a visit to the site leaves this browser remembering whom its reader blocked
       first paint at 308 ms; themes [[150,"tigerbread-crumb"],...]; backdrops [[150,"sand"],...]; marks []; scenes ["sand"]; fades 0
  ok  m: the page shows YOU BLOCKED THIS PERSON
  ok  m: the owner's theme never reaches <html>, not even before the first paint
  ok  m: nor their background, the first-paint mark, or a cross-fade
  ok  m: their background simulation never starts; the reader's own look is on screen
  ok  m: UNBLOCK brings the profile back in its owner's look, and the memory forgets the block
```
   **Red first, two plants, each alone:**
   - the page hands the script no id (= the bug as it was): 3 red, the owner's `fluid` simulation started:
     `FAIL m: the owner's theme never reaches <html> ...`, `FAIL m: nor their background, the first-paint mark, or a cross-fade`,
     `FAIL m: their background simulation never starts ...  scenes: ["fluid","sand"]`
   - the page does not wait for the block list (`blocksPending = false && ...`): 3 red, the look cross-faded in for ~45 ms:
     `themes [...,[1312,"default"],[1357,"tigerbread-crumb"]]; scenes ["sand","fluid","sand"]; fades 2`
   Both restored, 6/6 again.
2. Check `npm run checks -- --only check-profile-look-boot`: green, with a new step (a remembered block puts nothing on;
   another person blocked, no memory, a broken memory, a memory whose ids are not a list, storage blocked: the look goes on as
   before; an unsafe id gets no script). Red first: with the script's block test planted out it fails
   `AssertionError: the viewer's own theme stays`. Writing that step also caught a real weakness in my first version (a memory
   whose ids were a plain string still matched); fixed before commit.
3. No regressions in the parts the change touches: `--only boot` 9/9, `--only look` 20/20, `--only editor` 18/18,
   `--only autoplay` 39/39 (incl. the phone's 390 part). The boot drive caught one regression in my first version (most likely React's dev
   double-run of the effect, which left the take-off pending, so the viewer's own look came back on an ordinary first load); fixed (a look already
   worn stays worn while waiting), boot 9/9.

**Not covered / not proved here.**
- A block made on ANOTHER device since this browser last opened any page of the site: this browser's memory doesn't know it
  yet, so that one first load still shows the owner's look until the list arrives (then it goes). Fixing that needs the server
  to know the reader (sign-in in cookies), a much bigger change.
- The owner's page CONTENT (not their look) still comes with the server's HTML on a fresh load, so a blocked reader can glimpse
  the blocks for a moment before YOU BLOCKED THIS PERSON replaces them. That was already so and is not this card; say if it
  should be its own card.
- STATE.md's wording says "a viewer the owner blocked"; the site's block is one way (SPEC-moderation 4B: the person who
  blocks stops seeing the other), and the code only hides a profile from the reader who blocked its owner, so that is the case
  fixed. STATE.md not edited (the coordinator lands it).
- Not driven against Supabase (no keys here, cloud rules); the provider code is the same for both stores.

## The whole-site checks

- `npm run verify` (lint, tokens, typecheck, build): **green**, 3 m 15 s here. 14 lint warnings, none in files this lane touched.
- `npm run verify:clean` on 2876b78 in a clean copy: **CLEAN VERIFY PASSED** in 210 s (install 16 s, verify 192 s).
- `npm run checks:changed`: 101/117 ran green (11 m 21 s; it also said FULL RUN DUE, as on any new machine: not run, per the
  save-usage rule). The 16 that didn't: **15 need the live database or TEST ACCOUNT passwords** (`.env.test` / `.env.local`,
  which a cloud lane must not have): check-books, check-history-live, check-leaguebot-live, check-letters, check-lore-starters,
  check-media-visitors, check-own-device-line, check-privacy-defaults, check-private-streams, check-recommendations,
  check-storage-rules, check-user-history, check-visitor-limits, check-watch-summary, check-youtube-taste (plus
  check-hidden-accounts skipped). **1 was mine**: check-profile-look reads the exact window line I changed; updated on purpose
  (it now expects `, blocksPending`), green again (`--only check-profile-look`: 2/2 with check-profile-look-boot).
- 390 look: at 390 wide, a fresh load of a blocked profile with a look: YOU BLOCKED THIS PERSON in the reader's own
  theme, nothing scrolls sideways (`Temp/cloud/pictures/r1206-21-blocked-390.png`); the owner's own profile: nothing scrolls
  sideways, and no [ EDIT LAYOUT ] key (the editor is desktop-width only, as before) (`r1206-19-owner-390.png`).

## What this cloud machine could and couldn't run

- Machine: 4 cores, 15 GB memory, Linux. Node 22.23.5.
- `npm ci`: 16 s (554 packages). Network to the npm registry worked.
- `npm run verify` incl. the production build: 3 m 15 s.
- Mock dev server (`next dev`, every data source mock, Supabase empty): first page compiled in ~10 s.
- Browser drives: **yes**. The image's Chromium (`/opt/pw-browsers/chromium`) with the project's `playwright-core`; added as the
  last candidate in `scripts/browser.cjs` (`findChrome` only knew Windows paths). WebGL backgrounds ran (swiftshader).
- Checks needing `.env.local` / `.env.test` (the live database, TEST ACCOUNT passwords) skip or fail here by design.
- **GitHub push: refused.** `git push` answers 403 ("Claude doesn't have GitHub access to SpookySweden/debaser.site for your
  organization"); reading (fetch, ls-remote) works. So the branch exists only in this cloud machine until access is fixed (see
  STATE at the top).
- Not run (cloud rules): heavy-step, deploy-status, npm run read, db, web:fetch, live site.

Tip: 2876b78 is the last code/check commit (verify:clean passed on it); the REPORT commits sit on top. The pushed tip is the commit that carries this line: `git log -1 origin/claude/cloud-quick-pilot`.
