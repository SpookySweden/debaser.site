# WHO LIVES WHERE 2: the two missing helpers (coordinator, 2026-12-23; small)
Branch: `claude/who-lives-where-2`, cut from `claude/who-lives-where` (dc7bbfe3), newest `main` merged in.

The code of WHO LIVES WHERE is finished and read without a fault. But `Temp/check-who-lives-where.cjs` needs `./who-lives-where/measure.cjs` (it takes `grower` and `crumbs`) and `./who-lives-where/places.cjs` (it takes `places`), and `.gitignore` kept both, and `shadow.cjs`, off the branch. The machine they lived on doesn't answer. So nobody can run the proof.

1. Look first: if `origin/claude/who-lives-where` has newer commits than dc7bbfe3 with those files, merge them, run the check, and you are nearly done.
2. Otherwise write the two again, from how the check calls them, what each claim says, and `docs/lanes/who-lives-where/REPORT.md` (18 claims, 19 planted faults, the numbers found). `shadow.cjs` isn't needed.
3. The check's claims and limits stay as they stand. If your numbers differ from the report's table, say by how much and why; a limit moves only with a reason you can show. The numbers must come from the real code and not be fitted to the table.
4. Every one of the 19 planted faults is seen red, each by the claim meant for it.
5. One `npm run build` and a start with `GROWN.on` true (`node Temp/switch-on.cjs`, new on `main`; read its head). It must draw a world with life: look at the picture. Switched off again in the last commit.
6. Files under `Temp/` with `git add -f`; then a FRESH CLONE of the pushed branch, and the check run there. That is the whole point of this lane.

Also run: `npm run verify`, `checks:changed`. No change to the look, no other mending: write down what you see. Own machine for every test; never push `main`; no pull request; no database; no artwork by code. Report in `docs/lanes/who-lives-where/REPORT-2.md`, ten lines. Red twice on one thing: last commit STOPPED. Done: the last commit's subject starts with exactly **WHO LIVES WHERE 2 READY**.
