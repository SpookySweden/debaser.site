# SPEC: VISITOR / OPERATOR modes (R1130-67)

Draft written 2026-12-05 for the coordinator from Luke's interview. Status: answered, ready to plan pushes. Scout page:
`I:\DEBASER\sessions\scouts\R1130-67.md`. Reuse first: run the `reuse-first` skill at push 1 (REUSE CARD); the scout found
the site's own DOCK, MODULES, tour and synced settings cover nearly all of it.

## Luke's words
The card (board, R1130-67, 2026-11-30): "BIG IDEA for an interview: VISITOR / OPERATOR modes (a simple mode for newcomers,
the full desktop for regulars)". From the visitor test, item 30 (`I:\DEBASER\sessions\scouts\visitor-report.txt`): "One
mode: the full machine for everyone" -> "VISITOR mode with four places in plain words; OPERATOR mode is today's site; a key
switches". LUKE, 2026-11-30, put it on the interview list: "VISITOR / OPERATOR modes,Character everywhere,DOWNLOAD MY THINGS".

### Luke's answers (2026-12-05, in the coordinator's box; some labels shortened as shown to him)
- To "VISITOR / OPERATOR: who should land in the simple VISITOR mode first? (The tour from 2026-11-20 stays as it is.)":
  "New visitors + new accounts (Recommended)". The option read: "Someone signed out on their first visit, or a brand-new
  account, sees the simple mode. You and every existing member keep today's full desktop. Why: regulars are never moved by
  surprise."
- To "VISITOR / OPERATOR: what should VISITOR mode look like on the desktop?": "Same desktop, pared down (Recommended)". The
  option read: "Same theme, background and windows. The dock shows only the four places, in plain words, and the top bar and
  side panel hide everything else (hidden, not removed). Why: it reuses the live DOCK and MODULES, so it stays one site."
- To "VISITOR / OPERATOR: which places does VISITOR mode show?": "COMIC, BOARD, ROOMS, YOU (Recommended)". The option read:
  "The tester's four (visitor test item 30): the comic, the forum, the stream rooms, and your profile and account. MEDIA is
  reachable only in the full desktop."
- To "VISITOR / OPERATOR: how does someone move between the two modes?": "Those + a one-time offer". The option read: "The
  same keys, and after a newcomer's first post or fifth visit a single line offers the full desktop, once." ("The same
  keys" = a [ FULL DESKTOP ] key at the end of VISITOR's dock, and a MODE row (VISITOR / OPERATOR) in PREFERENCES under
  LAYOUT; the choice follows the account to any computer.)

## What Luke will see
- **As himself, or any existing member, or a signed-out browser that has visited before:** nothing changes. OPERATOR is
  today's site exactly.
- **A first-time signed-out visitor, or an account made after this ships:** the same theme, background and site window,
  but the dock holds four buttons in plain words, COMIC, BOARD, ROOMS, YOU, then [ FULL DESKTOP ] at its end. The top bar
  and the side panel show only those four places (plus sign-in, search, the clock and the bell, which every reader needs).
  Every other module is hidden, never removed: a link to /media from a post still opens MEDIA.
  - COMIC opens /comic. BOARD opens /forum (FORUM's window as today). ROOMS opens /stream (the live rooms). YOU opens your
    profile and ACCOUNT when signed in, the sign-in when not.
- **The tour** (2026-11-20) still plays once, but in VISITOR mode it leaves out steps whose thing is hidden (its own rule:
  "a step whose thing is not on screen is left out").
- **Switching:** [ FULL DESKTOP ] on the dock, or PREFERENCES -> MODE [ VISITOR ] [ OPERATOR ] under LAYOUT. Signed in, the
  choice follows the account; signed out, it is kept in this browser. Back from OPERATOR to VISITOR: the same row.
- **The one-time offer:** after a newcomer's first post (account) or their fifth visit (a day counted once, in this browser),
  one line under the top bar: "READY FOR THE FULL DESKTOP? [ YES, SHOW ME EVERYTHING ] [ NOT NOW ]". Either press, or 20
  seconds, ends it for good.
- Phone: `/m` is not changed (desktop first, 2026-11-14). At 390 wide nothing breaks.

## How "new" is decided (no database change)
- Signed out: VISITOR when this browser has no tour mark (`debaser.tour.v2`) and no site setting keys yet; otherwise
  OPERATOR. A returning regular who never signed in keeps the full desktop.
- Signed in: VISITOR only when the account was created on or after the ship date (the signed-in user's own `created_at`,
  which the session already carries) and has no MODE saved. A signed-out VISITOR who signs in to an older account becomes
  OPERATOR.
- A MODE once chosen (by key or offer) always wins.

## Pushes (one lane-day each)
1. **The rule, nothing on screen.** `app/lib/ui/visitor-mode.ts` (pure: who is new, the four places as module keys, the
   offer's trigger), a synced key `mode` in `app/lib/settings/settings-bus.ts` (`SYNCED_KEYS`; stored in the existing
   `user_settings.settings`), the mock settings path updated beside the Supabase one. Proof: `Temp/check-visitor-mode.cjs`
   (each case: old browser, fresh browser, old account, new account, chosen MODE, sign-in from VISITOR to an old account),
   red first with the rule reversed.
2. **The pared-down desktop.** The dock's button list, the top bar and the side panel read the mode; [ FULL DESKTOP ] on the
   dock; MODE row in PREFERENCES. Files: the dock's row (`SPEC-dock.md`'s files, `app/lib/ui/modules.ts`,
   `modules-slot.ts`), the top bar and side panel, `PreferencesWindow.tsx`, `first-visit-tour.ts` (only its filter). Proof:
   a mock-server drive (`scripts/drive-visitor-mode.cjs`): a fresh browser sees four buttons and no MEDIA; FULL DESKTOP brings
   the whole row and survives a reload; a browser with the tour mark sees the full row; PREFERENCES switches both ways; a
   render check that OPERATOR's HTML is byte for byte unchanged; capture + audit; one look at 390 wide.
3. **The one-time offer.** The line under the top bar, its triggers (first post through the forum repository's own "posted"
   event, both mock and Supabase; the visit count in browser storage), gone for good after a press or 20 s. Proof: the
   drive's second half (post as TEST ACCOUNT A on mock data; five faked visit days), red first with the "once" rule removed.

## Database changes
None. MODE rides in `user_settings.settings`, an existing JSON column; an account's age comes from the sign-in session.
If the build finds otherwise, stop and ask Luke first.

## Overlap with live lanes
- THE DOCK (live): push 2 edits its button list. Coordinate the file with whoever holds the dock.
- MEDIA WINDOW (R1205-10, in review): VISITOR hides the MEDIA button; MEDIA WINDOW changes what that button opens. Push 2
  goes after R1205-10 lands, or touches only the list, never the window.
- PROFILE PAGES (R1205-11, building): YOU opens the profile it is building. No file shared; YOU is only a link.

## Risks
- Every new module from now on must say whether VISITOR shows it (default: hidden). One line in `modules.ts`, named in
  `docs/design.md`.
- A newcomer told about something by a friend ("try LEAGUEBOT") will not find it on the dock: links still work, and the
  offer and the key are one press away.
- Two modes double the screens a visual check must cover: capture both once per visual push.

## Not in scope
- The phone layout. Any change to what OPERATOR shows. New places or new windows (VISITOR only filters). Counting visits on
  the server. A separate VISITOR tour.

## Follow-up for Luke (only if the coordinator wants it asked; safe defaults are written above)
- None needed. Defaults taken and reversible: the offer's words and its 20 s; the clock, bell, search and sign-in stay in
  VISITOR; YOU signed out opens the sign-in.

## Luke's OK (2026-12-05, in the coordinator's box)
- "SPEC OK for the 3 big ideas, as you answered them? ... VISITOR/OPERATOR: 3 pushes, after MEDIA WINDOW lands ...": "OK all three (Recommended)"
