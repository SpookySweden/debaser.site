# Lane 2 playbook (the `claude-pro` session on `G:\debaser-lane2`, branch `lane2-work`)

Read this at the start of a Lane 2 session. Written 2026-12-16 from a probe of SERVER; the rules it leans on are in
`.claude/rules/core.md` ("Use everything", "Token routing") and `docs/sessions.md` (the two accounts: "Two accounts, one
repo"). It changes none of them. Since 2026-12-18 it also holds the launchers' detail and the hosting facts moved out of
core.md ("The launchers", "Local state not in the repo").

## The Pro session's job: lean orchestrator
Plan, decide, write surgical diffs, check the integration, talk to Luke. Everything else is handed to a worker that bills
somewhere else. A native subagent (the Agent tool) inherits THIS account, so it saves context, not the Pro quota: keep
them few and small (cap: 10 a session, `.claude/hooks/agent-limit.cjs`, counted per session id; each headless worker
below is its own session with its own count). Agents on hand (`.claude/agents/`): `code-reviewer`, `test-runner`,
`systems-researcher`, `api-performance-monitor`, `seo-metadata-analyzer`, `ui-ux-auditor` (Sonnet) and `mechanic` (Haiku,
for spelled-out bulk edits).

## The launchers (`scripts/claude-route/`; moved here from `.claude/rules/core.md`, "Token routing", 2026-12-18)
core.md keeps one line per launcher and the rules; the detail is here, as it stood there.
Launchers in `scripts/claude-route/` (`route.cjs`, one `claude-<name>.cmd` each; `CLAUDE_ROUTE_DRY=1` shows the plan,
never a secret):
- **claude-pro** (`~/.claude-acc2`, Sonnet only, Opus refused): plans, diff reviews, multi-file edits, talking to Luke.
  Never spend it on sweeps, summaries, boilerplate or lint/test loops.
- **claude-local** (gaming PC Ollama `gemma4-12b-32k`, thinking off, over SSH: it listens on the PC's own address only;
  plan mode by default, `--write` lets it edit, `--yolo` only in a linked worktree) and **claude-or** (OpenRouter, model
  from `CLAUDE_OR_MODEL` or the first free one the switchboard uses; hosted, so the code leaves the house; plan mode):
  searches, summaries, boilerplate, test drafts. Free models never commit, push or deploy; their drafts are reviewed
  first (`SPEC-free-models.md`). Fast path without a session: `fm_find`, `fm_explain`, `npm run ask`, `npm run fm:drafts`.
- **claude-api** (business `ANTHROPIC_API_KEY`, `~/.claude-api`, Sonnet unless `--model`): heavy architecture or
  overflow. Headless and capped: `scripts/host/claude-api-lane.cjs`. A subagent inside one session always bills that
  session's account, so overflow goes to a lane, not a subagent.
- Env names only (`ANTHROPIC_API_KEY` from `G:\DEBASER-HOST\site.env`, `OPENROUTER_API_KEY` from `.env.local`,
  `ANTHROPIC_AUTH_TOKEN`, `ANTHROPIC_BASE_URL`). Never in tracked files, args or logs. Never `.env*`, secrets or database
  output to claude-or or a free model.
- Headless workers bill away from Pro: `claude-local -p`, `claude-or -p`, `claude-api -p ... --max-budget-usd` (default 5).
- Both accounts and both machines follow this (sessions on SERVER; the PC is the heavy lane and the Ollama host).

## Where each kind of work goes
| Work | Send it to | How |
|---|---|---|
| Find, map, explain, summarise code or a log | free models, no session | `fm_find`, `fm_map`, `fm_explain`, `fm_summarise` (the `free-models` MCP, `.mcp.json`); `npm run ask`; `npm run fm:drafts -- why <log>` |
| Drafts: docs, tests, boilerplate, repeat edits | free models | `npm run fm:drafts`; review each, throw wrong ones away; free models never commit |
| A small read-only or draft job needing tools | PC GPU worker | `scripts\claude-route\claude-local.cmd -p "<task>" < NUL` (plan mode; add `--write` to let it edit a worktree) |
| Same, PC busy (game, League) or off | OpenRouter worker | `claude-or -p "<task>" < NUL` (hosted: no `.env*`, secrets or database output in it) |
| Heavy multi-file build, long loops, architecture | business API worker | `claude-api -p "<task>" --write --max-budget-usd 5 < NUL` in a worktree; or the capped, ledgered lane: `node scripts/host/claude-api-lane.cjs --worktree <path> --brief <file>` |
| Heavy checks (`verify`, `checks`, shots) | heavy-step | `node "<coordinator folder>\heavy-step.cjs" <GROUP> -- <command>` (`docs/sessions.md`, "The heavy-step turn"); gaming PC first, SERVER next |

`npm run ask` needs a job word first and `question` sees no code: use `npm run ask -- explain <file> "question"` (tested from this lane; logs to the ledger, local gemma4:12b answered in 15 s).

Rules for workers: run them from a linked worktree on their own branch (never `main`); `--yolo` is refused anywhere else.
`< NUL` (cmd) or `< /dev/null` (bash) stops `-p` waiting 3 s for stdin. Read a worker's answer as evidence, not proof:
check the diff before committing. Never put `.env*`, keys or database rows in a prompt sent off the machine.
`claude-local` uses `gemma4-12b-32k` (the PC's `gemma4:12b` with a 32k context; the plain model has 4k, Claude Code's own
prompt doesn't fit) and thinking is off, because on a small model it eats the answer. Headless local/or workers also get `--bare` (no hooks, CLAUDE.md or MCP: smaller prompt, so make the task self-contained; `--no-bare` to keep them): a one-file question took 25 s with it, 51 s without.

## Local state not in the repo (SERVER; never print secret values)
- `G:\DEBASER-HOST`: the running site. `site.env` (keys incl. `ANTHROPIC_API_KEY`: read by name only), `services.json`, `site\`
  and `site-b\` (the two build slots), `supabase\` (the database's compose files), `free-models\`, `logs\`, `self-update.cjs`,
  `keep-running.cjs`, `backup.cjs`. The repo's own `.env.local` has the free-model key NAMES (`OLLAMA_API_KEY`, `GROQ_API_KEY`,
  `GEMINI_API_KEY`, `OPENROUTER_API_KEY`) and the live `NEXT_PUBLIC_SUPABASE_URL`.
- Hosting (moved from core.md "Stack", 2026-12-18; all of it: `SPEC-self-hosting.md`): SERVER is Luke's HP (Windows 11,
  32 GB). https://debaser.site runs through a Cloudflare tunnel, Supabase in Docker (`G:\DEBASER-HOST`), rebuilt from
  `main` on `github.com/SpookySweden/debaser.site` every 5 hours and at once when asked (`npm run deploy-status` asks;
  Luke double-clicks `C:\DEBASER-SETUP\RUN-ME-rebuild-site.cmd`; 2026-11-27). The way back, kept unused: the Vercel
  project (`debaser-site.vercel.app` forwards) and the old Supabase cloud project.
- Database: Supabase in Docker on SERVER (`supabase-db`, pooler `127.0.0.1:5432`/`6543`, API gateway `127.0.0.1:8000`, public
  `https://api.debaser.site`). Read: `npm run db -- "select ..."` (one line, read-only; writes only from `--file` and only
  with Luke's typed OK; `npm run db:backup` before any delete). Tables and rules: `supabase/README.md`, `supabase/migrations/`.
- `I:\DEBASER` (external drive): `files\` (songs, avatars, pictures, character files, stream art), `backups\` (daily, 04:00),
  `caches\`, `sessions\` (`coordinator-notes.md`, `briefs\`, `handovers\`, `api-lane\` logs, `board\`), `free-models\` (ledger, code
  map: `npm run ask -- ledger`), `local-tagging\`, `minecraft\`, `leaguebot-*`.
- What is live and what is half-done: `docs/STATE.md` (read it first). Every doc: `docs/INDEX.md`. A topic in one page:
  `node scripts/ctx.cjs <topic>`.
- The gaming PC (`gaming-pc` over SSH; `192.168.0.30`): Ollama listens on the PC itself only, so reach it by SSH tunnel
  (`claude-local` does this). Models there: `gemma4:12b`, `gemma4-12b-32k`. A Steam game or League match pauses the GPU lane.

## One Lane 2 turn, in order
1. `git fetch origin`; `git rebase origin/main` (this folder only). `.env.local`, `.env.test`, `node_modules` are already here.
2. Read `docs/STATE.md` lines for the area, then `fm_find`/`fm_explain` before opening files.
3. Hand the bulk to a worker (table above) in a worktree under `G:\` named for the task; write only the surgical diff here.
4. Verify through heavy-step; commit on `lane2-work`; merge to `main` one lane at a time (`docs/sessions.md`, "Two accounts, one repo").
5. Tell Luke what ran where and what it saved (`npm run ask -- ledger` has the free-model numbers).

## Manual steps that are Luke's
Log in once: `claude-pro` (browser sign-in for the second account). `claude-api` needs no login (key from `site.env`), but
its first interactive run asks to approve the key. Optional: trust the folder once in each worker profile
(`~\.claude-local`, `~\.claude-or`, `~\.claude-api`) so the project's allow-list applies; until then workers ignore it.
