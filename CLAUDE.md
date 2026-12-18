@AGENTS.md

The house rules live in `.claude/rules/core.md` (loaded automatically). Each area's own rules load by themselves when a
file in that area is opened: `frontend.md` (pages, windows, components), `backend.md` (server and database), `media.md`
(MEDIA, the /media page, WEB in the code, books and the reader), `browser.md` (BROWSER, the seeing machine) and `art.md`
(artwork, with every exception). Before working in one of those areas from a SPEC, a plan or a brief without opening its
files yet, read its rule file.

## Parallel Worktree Lanes (in full: `docs/sessions.md`, "Two accounts, one repo")
- Both accounts' sessions run on SERVER only: laptop, phone and gaming PC are windows onto it (Remote Control or
  Tailscale). Never start a lane's session or build by hand on the PC.
- Primary account: `G:\debaser.site` (`main`, or its own task worktrees under `.claude/worktrees/`). Secondary (the Pro
  account, Lane 2): only `G:\debaser-lane2` on `lane2-work`, never `G:\debaser.site` (`G:` = `C:\DRIVES\G`). Run git
  only in your own folder; never check out another lane's branch (`git worktree list` shows who holds what).
- Each lane names the files or area it owns before starting; if both need the same file, one finishes and merges first.
  Commits reach `main` only by one lane at a time, on the coordinator's word.
- A lane's copied `.env.local` and `.env.test` are never printed or committed.
