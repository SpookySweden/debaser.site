# The DEBASER catalogue

What DEBASER already has, and what was found outside while researching, in one search, so nothing is rediscovered or
rebuilt twice (Luke, 2026-11-30: "Avoid rediscovering the same solutions repeatedly"). Used by the `reuse-first` skill
(`.claude/skills/reuse-first/SKILL.md`), which every substantial feature starts with.

```
npm run catalogue -- find <words>            both halves, then the code map's best files
npm run catalogue -- show <id>               one entry in full
npm run catalogue -- add <id> field=value    add or change an outside entry (lists: comma-separated)
npm run catalogue -- seed                    rewrite the committed copy (inside/) and the dep-* entries
npm run catalogue -- look npm|repos|code|docs <words>   search outside, live, no sign-in
npm run catalogue -- check                   every entry well-formed (Temp/check-catalogue.cjs runs it)
```

## inside/ (worked out on each read; the files are a copy written by `seed`, never by hand)
One entry per shared piece of DEBASER (Web Audio, the music player, windows, realtime and presence, accounts and
permissions, storage, the mock/Supabase switch, MEDIA sources, books and the reader, live editing, notifications, the
animator, 3D, search, speech, themes and art slots). Each lists its files with a one-line summary from FREE MODELS' code
map (`I:\DEBASER\free-models\code-map`, written by the gaming PC's model) or, for a file the map hasn't reached yet, the
file's own opening comment (marked `file header`); and `usedBy`, the other parts of the site that import it, read from
the code. Which files make a group is the only hand-written part (`GROUPS` in `scripts/catalogue.cjs`).

`find` and `show` work the entries out from the code and the code map each time (about two seconds), so they fill in as
the map does with nobody running `seed` (R1130-22; the free models never commit). Where the code map can't be reached,
the committed files answer; run `seed` after a merge that adds or removes a shared file, so that copy stays true.

Reading it for sharing: a group held by many areas (`web-audio`: nine places make their own sound) is a chance to
share one piece instead of growing a tenth.

## outside/ (one JSON file per find)
`dep-*.json` are the installed dependencies, written by `seed` from `package.json` and `node_modules` (with the files
that import each). Everything else is added with `add` as research finds it, good or bad: a rejected entry with its
reason saves the next session the same search.

| Field | What |
|---|---|
| `id` | lower-case-dashes, the file name |
| `name`, `url`, `repo` | what it is called, where it lives, its source repository |
| `kind` | library, component, project, feed, service, tool, algorithm, docs |
| `what` | what it does, in a sentence or two |
| `licence` | SPDX id (`MIT`, `Apache-2.0`, `GPL-3.0`...), `unknown`, or `n/a` for a service or tool we only call |
| `licenceClass` | worked out: `permissive` (use it, keep the notice), `ask` (copyleft, unclear or none: Luke decides before any use), `n/a` |
| `maintenance` | last release or push, downloads or stars, archived, as checked |
| `stackFit` | how it fits Next.js App Router, React 19, TypeScript, Tailwind, Supabase; browser or server |
| `dependencies` | what it pulls in |
| `integrate` | how to bring it in here (or how it already is) |
| `status` | candidate, tested, integrated, rejected |
| `usedIn` | files here that use it |
| `areas` | the parts of DEBASER that could use it |
| `notes`, `checked`, `lukeOk` | anything else; the date it was last checked; Luke's words when he OK'd an `ask` licence |

The check refuses an entry with a copyleft or unclear licence marked tested or integrated without `lukeOk`, and any
entry for artwork (icon packs, sprites, illustrations, emoji sets): reuse never brings in art (core.md, art.md).

## cards/
The REUSE CARD of each researched request, by board id (`R1130-01.md`). A builder works from it; the skill says its shape.

## The search tools behind `look`
| Tool | How it is reached | Sign-in |
|---|---|---|
| npm | registry search API | none |
| GitHub repositories | `gh api` GET (signed in); anonymous REST if that fails (10 a minute) | `gh` installed and signed in 2026-11-30 (Luke: "Standard sign-in"); search and read only |
| GitHub code search | `gh search code` (signed in); grep.app if gh isn't signed in or finds nothing | Luke's sign-in (2026-11-30); undo with `gh auth logout` |
| grep.app | the `grep` MCP tool (`.mcp.json`, `https://mcp.grep.app`), and `look code` through the same endpoint (its web API turns scripts away) | none |
| Context7 | the `context7` MCP tool (`.mcp.json`, `https://mcp.context7.com/mcp`), and `look docs` through its public REST API | none (free tier, rate-limited) |
| Research subagents | `systems-researcher` (`.claude/agents/`), several at once | none |

Luke, 2026-11-30 (`docs/decisions.md`): only library names, topic words and code patterns go to these services, never
his code, lore, posts or database content. `look` sends only the words typed, and refuses anything that looks like a key.
