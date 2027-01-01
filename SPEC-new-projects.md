# SPEC: NEW PROJECTS (members make their own projects)

STATE: interviewed 2026-12-23 by the Pro coordinator. Design and build plan (11 pushes) by the thinker PROJECTS
(`I:\DEBASER\sessions\thinkers\PROJECTS\DESIGN.md`). Pushes 1 to 4 built (NOTES, LINKS, CONCEPTS, GALLERY, PEOPLE);
database change A pushed 2026-12-24 on Luke's OK and projects switched on.

## Luke's words
- 2026-12-23, typed to the Pro coordinator, with a screenshot of /projects (one row: DEBASER PROJECT): "i need a button
  to create new projects, with all the options we already have and more".
- Interview, same day (the multiple-choice box):
  - Who can make one: "Any signed-in member (Recommended)".
  - Who can see it: "Its maker picks (Recommended)" (PRIVATE / MEMBERS / EVERYONE, like DOCS).
  - Shelves a project can have (all ticked): "DEBASER's five" (CONCEPTS, LORE, MUSIC, NOTES, LINKS), "DOCS + ANIMATE",
    "Board + timeline", "Gallery + people", and typed: "its own discord server style chatroom".
  - What a new project starts with: "Name, line, picture, colour (Recommended)".

- Answers to the design's questions, same day (the box):
  - Who can talk in a project's chat: "Anyone who can see it".
  - Accepting before being listed on a project: not chosen. The owner just adds people.
  - Timeline dates: "real OR own words (Recommended)".
  - Editors: "owner picks shelves (Recommended)".
  - Voice channels: later (Recommended).

## What Luke will see
1. On PROJECTS, a `[ + NEW PROJECT ]` key for any signed-in member (visitors don't see it).
2. Making one asks: NAME, a ONE-LINE summary, a COVER PICTURE (uploaded by the member; never drawn by code), one of the
   site's INK COLOURS, who can SEE it (PRIVATE / MEMBERS / EVERYONE), and which SHELVES it has (each on or off, can be
   changed later).
3. Shelves offered: CONCEPTS (sheets), LORE (live-edited pages), MUSIC (score / mixes), NOTES, LINKS, DOCS (the
   project's own folder), ANIMATE (its own drawings and animations), BOARD (to do / doing / done), TIMELINE (dated
   events), GALLERY (uploaded pictures), PEOPLE (who works on it, with roles), CHAT (its own Discord-server-style chat
   room: channels, messages, people present).
4. The project gets its own page with its shelves, like DEBASER's, and its row on PROJECTS (cover, colour, line).
5. DEBASER stays exactly as it is, Luke's.
6. The maker owns it: edit, change shelves and who sees it, add people (PEOPLE roles decide who may edit what).

## Fixed
- Projects are kept in the database: new tables, every one with Row Level Security (owner and invited people edit;
  visibility decides who reads). Any migration needs Luke's typed OK with a plain description of what it adds, BEFORE
  it runs. Mock and Supabase repositories both.
- Reuse first (the `reuse-first` skill): DOCS, LORE (Tiptap + Yjs), ANIMATE, MUSIC, the forum / comms / room chat and
  uploads already exist; shelves should be the existing features scoped to a project where possible, not rebuilt.
- No artwork by code (icons included): a project with no cover uses a placeholder slot (`SpriteSlot`).
- Desktop first; phone only not broken.
- Built in stages, one push each, smallest useful first (likely: projects table + NEW PROJECT form + project page with
  NOTES / LINKS; then the reused shelves; then BOARD / TIMELINE / GALLERY / PEOPLE; then CHAT). The thinker proposes
  the order.

## Open
- Each database change (A, B, C, D) waits for Luke's typed OK, with the finished file and its dry run.

**P8 is on (2027-01-01, Luke: "OK both").** `20261225120000_docs_two_faults.sql` and `20261225124232_project_documents.sql` are in the live database (backup taken first; all 14 documents the same before and after), and `.env.production` sets `NEXT_PUBLIC_PROJECT_DOCS=on`. Asked of the live database: `scripts/drive-project-docs-live.cjs`. Way back: take the line away (the shelves go, the documents stay); the database's undo is `supabase/cleanup/20261225-undo-project-documents.sql`, then `20261225-undo-docs-two-faults.sql`, and the first refuses once a project document exists.

**P10, CHAT, is on (2027-01-01, Luke: "has its okay now").** `20261225200000_project_chat.sql` is in the live database (backup taken first) and `.env.production` sets `NEXT_PUBLIC_PROJECT_CHAT_DATA_SOURCE=supabase`. Asked of the live database: `scripts/drive-project-chat-live.cjs`. Way back: take the line away (the shelf goes, the lines stay); the undo is `supabase/cleanup/20261225-undo-project-chat.sql`, which refuses once a line has been said. Not built: who is here and typing (the database's rules for it are in).
