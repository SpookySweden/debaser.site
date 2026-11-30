---
name: reuse-first
description: DEBASER_OS's reuse-first research before building - find what the site already has and what already exists outside (npm, GitHub, grep.app, Context7, official docs), compare, recommend, and write a short REUSE CARD; record finds in the catalogue (npm run catalogue). Use before any substantial feature, new source, new library or new subsystem (board size M or L), when a scout researches a card, or when Luke asks "is there something that already does this". Not for typos, colours, one-file fixes.
---

# Reuse first

Luke, 2026-11-30: "minimise unnecessary original code, maximise intelligent reuse of existing software, and make Claude
an increasingly capable researcher and integrator as DEBASER grows." Do not install dependencies blindly, and do not
copy whole repositories.

## Scale it
- **Skip** (no research, no card): a typo, a colour, a wording, a bug fix inside code that exists, a change inside one
  file, a doc. Board size S / `quick`.
- **Short** (5-10 minutes, card with "Already here" and one line on outside): extending a feature with a pattern the site
  already uses, for example a new MEDIA source with the `add-web-adapter` skill.
- **Full** (subagents in parallel, 2-4 outside candidates compared): a new subsystem, a new kind of media, editor,
  engine, protocol or algorithm, or anything that would add a dependency. Board size M or L.
A read-only scout runs it too: every step below except "Integrate" only reads.

## Priority order (Luke's)
1. What DEBASER already has. 2. Dependencies already installed. 3. Established libraries and packages. 4. Adaptable
open-source code. 5. Custom code, last, for the gap only.

## The steps
1. **Inspect here first.** `npm run catalogue -- find <words>`: what DEBASER already has (inside), what was found
   before (outside, with the verdict and why), and the code map's best files. Then `fm_find` / `fm_map` (the code map,
   free) or `node scripts/free-models/code-map.mjs show <file>`, the area's rule file and SPEC, `package.json`.
2. **Name what exists.** The files and functions that already do part of it, and who else uses them (an inside entry's
   `usedBy`). If two areas built the same thing twice (the catalogue's `web-audio` group: nine places make their own
   sound), say so: sharing it may be the better plan.
3. **Search outside.** The catalogue first. Then the `context7` and `grep` tools (`.mcp.json`, Luke 2026-11-30: "Add
   it"): Context7's `resolve-library-id` then its docs tool for a library's current manual, grep.app's `searchGitHub` for
   literal code. Only library names, topic words and code patterns go to them (and to every search below): never Luke's
   code, lore, posts or database content. The same from the command line, no sign-in needed:
   - `npm run catalogue -- look npm <words>`: packages, licence, last publish, weekly downloads.
   - `npm run catalogue -- look repos <words>`: GitHub repositories, licence, stars, last push, archived or not
     (anonymous: 10 a minute; uses `gh` by itself once Luke's sign-in is green). With `gh`: `gh search repos|code`,
     `gh api` GET requests and reading files only, for public code. Never `gh repo` changes, `gh api` writes, issues,
     PRs, gists, secrets or settings on Luke's repositories (Luke, 2026-11-30: the sign-in is for searching).
   - `npm run catalogue -- look code "<literal code>"`: grep.app, how real projects call an API (literal code such as
     `createAnalyser(`, not questions).
   - `npm run catalogue -- look docs <library> <topic>`: Context7, the library's current docs. For Next.js also read
     `node_modules/next/dist/docs/` (AGENTS.md: this Next.js has breaking changes).
   - Official docs and the project's own repo, through WebFetch or a subagent.
4. **Fan out.** For a full run, one `systems-researcher` subagent per candidate or per open question, sent in one
   message so they run together; long public docs and READMEs can go to the free models
   (`npm run ask -- summarise --outside-ok`, public text only). Claude compares and decides; a report is evidence to
   check, not proof.
5. **Compare** 2-4 candidates on: what it does (all of the need or part), upkeep (last release, open issues, archived),
   docs, adoption (downloads, stars), fit (TypeScript, React 19, Next.js App Router, server or browser, SSR-safe),
   security (what it fetches, runs or parses; install scripts), dependencies and size, licence, and how much work to
   bring in. Use the card's table.
6. **Hold to the house rules.**
   - **Licence:** MIT, BSD, Apache-2.0, ISC, 0BSD, Unlicense, CC0 (and CC-BY for data) are fine with the notice kept.
     GPL, AGPL, LGPL, MPL, "source-available", none or unclear: record it, and it goes to Luke as a question (through
     the coordinator) before any use. The catalogue marks these `licenceClass: ask`.
   - **No artwork, ever** (core.md, `.claude/rules/art.md`): no icon packs, icon fonts, sprites, illustrations, emoji
     sets, stock or AI images come in through reuse. Fonts and code only. A slot (`app/lib/ui/art/`) waits for Luke's
     drawing instead.
   - **The look:** a reused UI piece is headless, or restyled to the tokens (`docs/design.md`, `docs/theming.md`); its
     own stylesheet does not come with it.
   - **The app as it is:** one Next.js app whose parts share accounts, windows and data; judge a candidate against that
     (`docs/STATE.md`). Bring in a component or library, never a whole application. Features keep both a mock and a
     Supabase repository.
   - **Dependencies:** prefer what `package.json` has. A new one is named in the report with why, its size, what it
     replaces and its licence. Never run install scripts from a repo you only meant to read; never clone into the repo.
   - **Outside services:** official APIs and feeds first; scraping only with Luke's OK for that site, with a fallback
     (`.claude/rules/media.md`). No sign-ins, tokens, MCP servers or installed programs without Luke's OK.
7. **Recommend** one plan in the REUSE CARD (below), then stop if you are a scout.
8. **Integrate** (builders): import an installed package; or vendor a pinned copy with a `README-DEBASER.md` (source,
   commit or version, licence, what was changed) and its LICENSE beside it, as `vendor/foliate-js/` does; or copy a
   small piece with a comment naming its source and licence. Wrap it behind the site's own small module so the rest of
   the code never imports it directly.
9. **Write custom code only for the gap** the card names.
10. **Test and document:** the house loop (verify, checks:changed, live). Then `npm run catalogue -- add <id>
    status=integrated usedIn=<files>` (or `rejected` with the reason in `notes`, so nobody researches it again), and
    `npm run catalogue -- seed` after the merge so the inside half knows the new shared piece.

## The REUSE CARD
Short: a builder reads it in two minutes. Save it as `docs/catalogue/cards/<board id>.md` (a read-only scout writes it to
`I:\DEBASER\sessions\reuse-cards\<board id>.md` and the builder commits it with the work), and put one line on the board
card: `node scripts/board.cjs set <id> note="REUSE CARD: <path>; reuse <x>, build <y>"`.

```
# REUSE CARD <board id>: <title>
<date>, <session>. Scale: short | full. Need: <one line, Luke's words where there are any>
## Already here
- <file or catalogue id>: <what it gives this task>  (one line each; the pattern to copy first)
## Outside
| Candidate | What it covers | Licence | Upkeep | Fit / deps | Effort | Verdict |
## Recommendation
Reuse <...>. Build only <...> in <files>. New dependencies: none | <name, size, why, what it replaces>.
## Left to build
- <the custom pieces, each with its file>
## Questions for Luke
- <licence asks, scraping or sign-in OKs, or "none">
## Catalogue
Added or updated: <ids>
```
