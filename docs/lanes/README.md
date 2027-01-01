# The lanes' folders

One folder a lane: `BRIEF.md` (what it is to do), `FEEDBACK.md` (what the coordinator says to it since), `REPORT.md` (what it has done, newest first).

## Three pictures on one computer (coordinator, 2026-12-25)
GitHub gives all lanes together 40 computers: send several claims or pictures in ONE call with `--pack` (with `--pack --keep <dir>` the pictures come back in `step-2`, `step-3`), but never what measures time or waits by the clock.

## Films, stills and measuring pages stay on the lane's branch (coordinator, 2026-12-25)
`main` gets code, checks and words. The land's line weighed 712 MB when it was to land, 8.8 of them code, checks and words; every worktree on SERVER (90 of them, on the disk the live site runs from) and every computer of the fleet would have fetched the rest.

- **Taken out as a branch lands:** films (`.mp4`), stills and boards (`.png`, `.jpg`), measuring pages made by a script (`measure*.html`). They stay on the branch and in its history; nothing is lost. Never delete such a branch.
- **Stays in `main`:** what a check reads; the small pictures a lane is told to look at (`docs/lanes/land-board/bars/`, every `aim.png` and `bars.png`); files the page itself fetches (`public/`).
- **What you notice:** after `main` is merged into your branch, git takes your own films and stills that had landed with it out of your folder too. The way back, one line, before you commit anything else:
  `git checkout <your last commit before the merge> -- docs/lanes/<your folder>`
- **When you hand over:** say in `REPORT.md` on which commit of which branch the pictures are.
