@AGENTS.md

The house rules live in `.claude/rules/core.md` (loaded automatically). Each area's own rules load by themselves when a
file in that area is opened: `frontend.md` (pages, windows, components), `backend.md` (server and database), `media.md`
(MEDIA, the /media page, WEB in the code, books and the reader), `browser.md` (BROWSER, the seeing machine) and `art.md`
(artwork, with every exception). Before working in one of those areas from a SPEC, a plan or a brief without opening its
files yet, read its rule file. The current picture of the site: `docs/STATE.md`.

## Parallel Worktree Lanes (two Claude accounts, one repo)
- **Where sessions run:** both accounts' sessions run on SERVER, the one machine with the code, `.env.local`/`.env.test`, the database and the heavy-step turn (`docs/sessions.md`, "Which machine does what"). Laptop, phone and the gaming PC are only windows onto SERVER (Remote Control or Tailscale); no session builds on them. The gaming PC is the heavy lane: heavy-step sends `verify`, `verify:clean`, `checks`, shots and GPU/Ollama work there first, SERVER as fallback. Never start a lane's session or build by hand on the PC.
- **Primary account:** works in `G:\debaser.site` (`main`, or its own task branches/worktrees under `.claude/worktrees/`).
- **Secondary account:** works only in `G:\debaser-lane2` on `lane2-work`, never in `G:\debaser.site`. These paths are SERVER's (`G:` = `C:\DRIVES\G`); the same folders reached from another machine are the same files, never a second clone.
- **Branch locks:** git refuses one branch checked out in two worktrees, so a lane never checks out another lane's branch. Run git only inside your own folder. Use `git worktree list` to see who holds what before starting.
- **Setup of a lane (once):** `.env.local` and `.env.test` are copied from `G:\debaser.site` if missing (never printed or committed); `npm ci` if `node_modules` is missing.
- **No overlapping edits:** each lane names the files or area it owns before starting; if both need the same file, one finishes and merges first. Heavy steps from both lanes queue through heavy-step, so never run `npm run verify`, `checks` or a dev server around it.
- **Sync:** `git fetch origin`, then `git rebase origin/main` in your own lane. Commits reach `main` only by one lane at a time, then `npm run deploy-status`. Uncommitted work is not deployed.
- **Token routing:** the Pro account orchestrates on Sonnet; bulk reading and drafts go to the PC's Ollama or OpenRouter, heavy overflow to the business API key, via `scripts/claude-route/` (`claude-pro`, `claude-local`, `claude-or`, `claude-api`). Rules: `.claude/rules/core.md`, "Token routing"; Lane 2 how-to and SERVER's local-state map: `.claude/lane2-playbook.md`.
