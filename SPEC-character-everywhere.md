# SPEC: your character everywhere (R1130-68)

Draft written 2026-12-05 for the coordinator from Luke's interview. Status: answered; one question open (below). Scout
page: `I:\DEBASER\sessions\scouts\R1130-68.md`. This is the "later piece" that `SPEC-profile-characters.md` left out of
scope ("Characters beside forum posts or as profile pictures").

## Luke's words
The card (board, R1130-68, 2026-11-30): "BIG IDEA for an interview: your character everywhere (beside your name across the
site, something that changes daily)". From the visitor test, item 31: "Your character is 30 pixels tall at the bottom of
the page; the profile picture says 'WHO??'" -> "The character beside your posts, in rooms, as your picture, with one small
daily change". LUKE, 2026-11-30, put it on the interview list: "VISITOR / OPERATOR modes,Character everywhere,DOWNLOAD MY
THINGS".

### Luke's answers (2026-12-05, in the coordinator's box; some labels shortened as shown to him)
- To "CHARACTER EVERYWHERE: where should your shown character appear beside your name? (SPEC-profile-characters.md left
  this 'a later piece'.)": "Board, replies, USERS (Recommended)". The option read: "A small still frame of your character
  beside your name on forum posts, replies and the people list. It waves when pointed at. Why: it reaches most people for
  the least extra loading on /forum."
- To "CHARACTER EVERYWHERE: you ruled 'just one of each character on the screen at a time' (2026-11-22). Beside names, ten
  posts by one person would show ten copies. How should that work?": "Still portrait (Recommended)". The option read:
  "Beside names it's a frozen picture of their character, like a profile photo. The living one that walks and climbs
  (companion, ROOM) stays the only moving copy. Why: it keeps your rule's spirit."
- To "CHARACTER EVERYWHERE: what should change daily? (Code may move joints but never draws props: art.md, 2026-11-13.)":
  "Mood + greeting (Recommended)". The option read: "Each day every character greets with a different motion it already
  has (wave, hop, dance, sit, sleep) and a mood. It's fresh per person per day, needs no new art and stores nothing."
- To "CHARACTER EVERYWHERE: what shows beside the name of someone with no shown character?": "A nudge to the owner only".
  The option read: "On their own posts only, they see a small dotted space with MAKE YOURS that opens the workbench. Others
  see nothing."

## The rules it keeps
- Art (`.claude/rules/art.md`): every picture is a frame already baked from the person's own hand-built character
  (code-made motion, 2026-11-13). Nothing is drawn: no frame, badge, prop or stand-in figure. The nudge's dotted outline is
  a dotted line (allowed).
- One of each (Luke, 2026-11-22): the portrait is a picture, like a profile photo, not the character. The companion and the
  ROOM keep the only living copy (Luke's "Still portrait").
- Motion stops under reduced motion and MOTION OFF: the portrait never moves then.

## What Luke will see
- **On the board, in replies and in USERS:** beside each author's name, a small still picture of their shown character
  (its idle frame, facing right, whole pixels, about two text lines tall). Pointing at it plays that character's greeting
  of the day once, then it is still again (Q1's "It waves when pointed at", made the day's greeting by Q3; see the open
  question). Pressing it opens their profile, as the name does.
- **People with no shown character:** the name alone, as today. **Your own** posts, when you have none, show a small dotted
  space with MAKE YOURS; it opens the character workbench (whose starter picker already opens for someone with nothing,
  R1130-55). Nobody else sees it.
- **The day's mood and greeting:** every day (Stockholm midnight) each character has a greeting (one of WAVE, HOP, TURN,
  DANCE, SIT, SLEEP, from the motions its strip already has) and a mood word (for example SLEEPY, CHEERFUL, RESTLESS). It is
  worked out from the date and the person, so everyone sees the same one that day and nothing is stored. Where it shows:
  the portrait's greeting on pointing; your companion plays it on your first page of the day; a profile's ROOM character
  starts with it when the page opens; the profile's NAME CARD reads "TODAY: CHEERFUL" in small type.
- Phone: the phone forum and USERS reuse the desktop rows where they do; at 390 wide nothing breaks or scrolls sideways.

## Pushes (one lane-day each)
1. **Reading portraits, nothing on screen.** A batched "shown characters for these people" read in the profile-character
   repository (`app/lib/character/profile-character-repository.ts`, its Supabase half and its mock half), one request per
   page as VISITOR 16's batched profiles read does, held briefly; a pure picker of the still frame from a sheet
   (`app/lib/character/sheet.ts`'s `readSheet`; stale sheets still give an idle frame). Proof:
   `Temp/check-character-portrait.cjs` (frame chosen, stale sheet, missing sheet, batch of 20 ids = one read), red first.
2. **Beside names.** `app/components/CharacterPortrait.tsx` (one frame of the strip through `CharacterSprite.tsx`, loaded
   lazily, no layout jump: the space is reserved), placed in forum post and reply author lines and the USERS directory rows;
   the owner's MAKE YOURS nudge. Proof: mock-server drive (`scripts/drive-character-portrait.cjs`): TEST ACCOUNT A with a
   shown character sees it beside their posts; B without one sees only their name on A's screen and MAKE YOURS on their own;
   pressing opens the profile; a render check (server HTML holds the reserved space, no picture inline); /forum request count
   read once against VISITOR 16's (one extra read, pictures lazy); capture + audit; 390 wide.
3. **The day's mood and greeting.** Pure `app/lib/character/daily.ts` (date in Stockholm + person id -> greeting from the
   strip's own motions, falling back with `MOTION_FALLBACK`; mood word); the portrait plays it on pointing; the companion on
   the first page of the day (`app/lib/companion/`); the ROOM starts with it; NAME CARD's TODAY line. Proof:
   `Temp/check-character-daily.cjs` (same day same answer, next day different for most people, every answer a motion the
   strip has, reduced motion = no play), red first; the drive's last part on mock data with the date faked.

## Database changes
None expected. The baked strips and the `profile_characters` table are already readable by anyone
(`20261113022903_profile_characters.sql`); the day's greeting is computed, never stored. Push 1 confirms the read policy
covers signed-out readers; if it does not, stop and ask Luke before any change.

## Overlap with live lanes
- PROFILE PAGES (R1205-11, building now): push 3 touches the NAME CARD (TODAY line) and the ROOM block's opening. It goes
  after R1205-11's push 5, or the TODAY line waits. Pushes 1-2 touch no profile file.
- THE DOCK and MEDIA WINDOW (R1205-10): not touched.
- Forum lane files (post and reply rows) and USERS: name them in the coordinator's clash check.

## Risks
- /forum speed: 20 authors = up to 20 small pictures. Lazy, cached by the browser, one batched read; measured once in push 2.
- A busy page of portraits playing greetings: only on pointing, one at a time.
- The mood word list is words only, chosen to stay kind (no negative moods about a person).

## Not in scope
- Portraits in COMMS, letters, room chat or notifications ("Everywhere a name shows" was not picked). The character as a
  profile picture (not picked; no database change). Props or anything Luke must draw. Several characters per person.

## Open question for Luke (through the coordinator)
- Header "Point at it": "CHARACTER EVERYWHERE: you picked a still portrait beside names that 'waves when pointed at', and a
  daily greeting. What should pointing at a portrait do?"
  - "Play the day's greeting once (Recommended)": the portrait plays today's greeting (a hop, a dance...) once, in its own
    small square, then is still again; the same for everyone that day. Why: one picture that moves only when asked, and the
    daily change shows everywhere.
  - "Always a wave": pointing always plays a wave; the daily greeting shows only on the companion and the ROOM.
  - "Never moves": the portrait stays still; the daily greeting shows only on the companion and the ROOM.
- (A second point the coordinator may want asked: the daily mood word does not replace the owner's CALM / BUSY / PARTY
  choice, which still steers walking (SPEC-profile-characters.md decision 3). Default taken: it does not.)

## Luke's answers (follow-up and OK, 2026-12-05, in the coordinator's box)
- "CHARACTER EVERYWHERE: two of your answers pull against each other. The portrait \"waves when pointed at\", but you chose a still portrait and a daily greeting. What happens when someone points at a portrait beside a name?": "Plays today's greeting (Recommended)"
- The daily mood does not replace the owner's CALM / BUSY / PARTY choice: stated in the SPEC OK question, and OK'd.
- "SPEC OK for the 3 big ideas, as you answered them? ...": "OK all three (Recommended)"
