# FREE MODELS (Luke, 2026-11-30)

The gaming PC's graphics card and the free hosted AI models do the cheap, routine work of building the site (reading and
explaining code, routine file edits, simple bug fixes, documentation, test ideas, repetitive refactoring), so Claude
sessions spend Luke's plan only on what needs Claude. Nothing they do may stall a Claude session: every call has a short
timeout, and when no free model answers, the session carries on without it.

## What Luke asked for
2026-11-30, typed to the coordinator: "okay i want to make sure my gpu is always being used unless a video game from steam
or league of legends is in a game, i want my gpu to be used for reading and explaining code with the local model, i want
you to also put effort in finding an efficient way and efficient architecture for calling on the ollama free hosted models
too for any work that we can, be smart about it and scrape resources from anywhere we can. interview me about extra ideas
too and implement every single one efficiently and creatively. i will soon be upgrading to ultra so do some good work. the
extra models will be used for reading and explaining code, routine file edits, simple bug fixes, documentation, generating
tests, repetative refactoring, and anything else you deem them efficiently capable of and implementable in ways that dont
stall the workflow."

Said to him before the interview (coordinator, 2026-11-30): a GPU busy all day draws ~170 W (about 4 kWh, roughly $1 a
day) and hums; free models make confident mistakes, so their edits go through checks and a Claude review; code sent to
hosted models is seen by those providers (never `.env*` or secrets); "from anywhere" means every proper free tier with one
account each that Luke signs up for, never throwaway accounts or getting around limits.

Later the same day, typed to the coordinator: "make sure that every single session and request thinks of ways to use all
of these new resources to maximally complete their task and astonish with the results, we can essentially have a swarm
workforce well structured and intelligent."

## The swarm rule (from that message)
Once step 3 is live, every session and every brief must plan how the free models carry its routine parts: reading and
mapping code first (`fm_map`, `fm_explain`), drafts for docs, tests and repetitive edits sent to the queue in parallel
while Claude does the judgement work, and failed logs explained before Claude reads them. Claude stays the planner and
the reviewer: free models fan out, Claude decides and checks. The limit is review, not drafting: a session takes only as
many drafts as it can review properly, and a wrong draft is thrown away, not patched up. Delivered as: a "Free models"
section in `.claude/rules/core.md` (loaded by every session), the same heading in the `brief` skill's template (each
brief names what goes to the free models), and a paragraph in `docs/sessions.md`. Each hand-over says what the free models
did and what it saved (the ledger has the numbers).

## Decisions (the interview, 2026-11-30, word for word)
1. LUKE, to "when no session has sent the gaming PC's local model any work, what should keep the GPU busy?": "Code map,
   then tagging (Recommended)" (a plain-English explanation of every file, refreshed after each push, so sessions read a
   summary instead of whole files; then MEDIA's untagged items).
2. LUKE, to "besides your own GPU, which hosted free models should be used?": "Ollama Cloud + other free tiers
   (Recommended)" (one account each, Luke signs up and pastes keys into `.env.local`; a switchboard sends each job to
   whichever is free and quickest).
3. LUKE, to "how should Claude sessions use them?": "Both: ask tool + job queue (Recommended)".
4. LUKE, to "when a free model edits code ..., what may it do on its own?": "Draft; Claude checks first (Recommended)".
   Free models never commit, push or deploy. A Claude session reviews each draft, then the usual checks, then commit.
5. LUKE, to "what should make the gaming PC's GPU stop its AI work at once?": "Steam game or League match
   (Recommended)" (pauses within a few seconds; League = a match, not the client; Steam = Steam's own "game running" flag).
6. LUKE, to "should the GPU work at all hours?": "All hours (Recommended)".
7. LUKE, to "extra ideas, part 1": "Plain-English changelog, Failed-check explainer, Nightly bug hunt, Lore consistency
   reader".
8. LUKE, to "extra ideas, part 2": "Usage dashboard, Test idea writer, Search words for MEDIA". (Not chosen: forum spam
   watch.)
9. LUKE, to "May the builder download one (about 9-18 GB) and keep whichever does best on a short test?": "Yes, test and
   keep best (Recommended)" (up to two newer models from Ollama's library, the same 20 code questions each, keep the
   winner, remove the losers).
10. LUKE, to "the gaming PC needs a small program that starts with Windows ... May the builder add it?": "Yes, starts at
    sign-in (Recommended)" (one scheduled task under his Windows user, no window, a log file, off switch
    `free-models.off`, easy to remove).
11. LUKE, to "where should the plain-English changelog and the usage dashboard live?": "Admin page on the site
    (Recommended)" (only Luke can open it; its small table is asked for separately before it is made).
12. LUKE, to "Which [accounts] may the builder plan for?": "Ollama (cloud models), Google AI Studio (Gemini), Groq,
    OpenRouter (free models)".
13. LUKE, to "NEW WORKFLOW, night shift: may the machines run the whole check suite by themselves at night (on the gaming
    PC, only when it's due and no game is running), so daytime sessions never spend an hour on it?": "Yes, nightly when
    due (Recommended)" (the start-up task already OK'd also runs every check at night when a push made them due; in the
    morning the board shows all green or a short list of what broke, explained by the free models; uses the test accounts
    as the checks always do; no Claude usage). A game starting during the run stops it (the coordinator, 2026-11-30:
    his "no game is running" and the standing rule that the PC is left alone while a Steam game or League match runs):
    a watch started
    on the PC beside the run (`pc-guard/night-watch.cjs`; not the sign-in guard, which has no rights over jobs started
    from SERVER) ends it within seconds, the night is written as stopped, not red, and stays due. Proven on the PC the
    same day: a real run stopped 2.8 s after a pretend Steam game, nothing of it left running.
    **Since 2027-01-01 the run goes to GitHub's free computers, not the gaming PC** (a run on the PC lost its line and
    went on unseen for seven hours, until his PC could hardly move). The watch and the PC run are gone; the checks GitHub
    can't judge are named NOT JUDGED.
14. LUKE, to "FREE MODELS step 8 (search words for MEDIA): what should it do?": "Redo weak ones too" (the untagged
    backlog, plus the 236 three-word items read again from their platforms and their words replaced; a database write
    over existing words; the new words not proven better than the paid model's).

## The shape (architecture)
- **Switchboard** (`scripts/free-models/`, on SERVER): one `ask(kind, input, {privacy})` that picks a provider by job kind,
  privacy and what is free right now. Providers: `local` (the gaming PC's Ollama over the SSH tunnel LOCAL-TAGGING uses),
  `ollama-cloud`, `gemini`, `groq`, `openrouter`, `cloudflare` (R1204-27, below). Each provider records its limits from response headers and errors
  (429s) and is skipped until it resets; a chain per kind (e.g. explain: local -> groq -> ollama-cloud -> gemini ->
  openrouter; long multi-file reads: gemini first). A provider with no key in `.env.local` is simply absent. Short
  timeouts; on total failure it returns "no free model available" and the caller goes on.
  Since R1130-75 (2026-11-30, LUKE: "look into better implementing frenhosts and with open router rsmonit up"): reading
  jobs go local -> openrouter -> groq -> ollama-cloud -> gemini; a 429 benches one model, not its host; OpenRouter's
  requests are counted against its 1,000 a day; over 5,500 tokens Groq is passed over and Gemini gets 40 s; `fm_explain`
  races the first two (asks of 10,000 tokens or fewer).
  Since 2026-12-01 (fleet rules; Luke: "also make it start using my direct gemini for extra, and when we start to get low, use
  the local model on the pc again too"; asked "Low on what?": "Claude's weekly limit"): an explain, summarise or question that
  MAY leave the house (privacy `outside-ok`) asks Gemini first: Google's own tool where its route is on (AGY_ROUTE, SERVER
  only, 80 s on a routine read, left alone 10 minutes after one that gives no answer), then the free Gemini key, then the
  gaming PC's model (when Gemini is held: its daily ceiling, `gemini-hold.json`, a refusal, a bench in `limits.json`, or
  an answer that failed), then OpenRouter, Groq and Ollama Cloud as before. In the `fm_explain` race Google is one leg and the
  PC's model the other. Unchanged: a job that may not leave stays on the PC, the guard, the daily ceiling, the never-paid rule,
  drafting (`code`), and the idle filler's own calls (its code map and tagging keep the PC first, so they do not spend the
  Gemini day these reads now share). Check: `node Temp/check-free-models-hosted.cjs`.
- **Privacy classes**: `outside-ok` = repository code and docs only, never `.env*`, never anything a secret scanner flags.
  `local-only` = anything from the database (lore pages, posts, MEDIA items, people), logs with addresses, Luke's notes.
  The switchboard refuses to send `local-only` work outside, whatever the caller says.
- **Ask tool**: a small MCP server (project `.mcp.json`) that every Claude session gets: `fm_explain(paths, question)`,
  `fm_map(path)` (the code map entry), `fm_summarise(text)`, `fm_find(question)`. Answers are short, so a session reads a
  summary instead of whole files. The same through `npm run ask -- ...` for agents without MCP.
- **Code map**: per-file plain-English summaries (what it does, what calls it, what it touches), keyed by the file's hash,
  stored on SERVER (`I:\DEBASER\free-models\code-map`, not in the repo, so no commit churn); stale entries redone after each
  deploy, local GPU first. `node scripts/ctx.cjs` and `fm_map` read it.
- **Job queue**: folder queue on SERVER (`I:\DEBASER\free-models\queue`, JSON in, results out). Kinds: docs draft, test
  draft, repetitive edit, simple fix, log explain. Edits come back as a patch file plus a note; `npm run fm:drafts` lists
  them for a Claude session to review, apply in its own worktree and put through the house loop.
- **GPU guard** (gaming PC, the start-up task): keeps Ollama serving on localhost only, stops the model within seconds when
  Steam's `HKCU\Software\Valve\Steam\RunningAppID` is non-zero or a League match is running (the check heavy-step already
  has), and lets work resume after. Writes a small status file SERVER reads (busy, paused-for-game, idle).
- **While a game has the card** (2026-11-30, the coordinator's card R1130-27): the filler says so once in its log, and
  once when the card is back. The code map carries on through Groq, Gemini and OpenRouter's `:free` models ("local GPU
  first" above), one file a minute: program code only (no SQL, no made-up site data), and never once half of a provider's
  free day is used by anyone (OpenRouter: 1,000 requests a day, read from its key endpoint 2026-11-30; was counted at
  its lowest tier, 50). Never Ollama's cloud, never paid. Since R1130-75 this runs at all hours, not only in a game.
- **Idle filler** (SERVER, drives the PC): when the queue is empty and the guard says free, code map, then MEDIA tagging
  (LOCAL-TAGGING), then the extras' nightly jobs. One job on the GPU at a time.
- **Ledger**: every call logged (kind, provider, seconds, tokens, ok/fail, estimated Claude tokens saved) to a file first;
  the dashboard reads it.

## The second opinion: `review` (R1201-17)
LUKE, 2026-12-01, to the coordinator: "prompt my gemini in new sessions to get its valuable input because i know its
capable of coding etc". The command and its exit codes: `docs/commands.md`.
- **Optional.** Never required, never waited for, never in the way of a push. Worth asking: before the push of an M or L
  card's diff; on a plan before it goes to the coordinator; on a bug that has beaten two attempts.
- **A draft.** Every point is reproduced before anyone acts on it. Add a line to the tally in
  `I:\DEBASER\sessions\handovers\quick-handover.md` (found, real, missed); nothing real in about ten and it is dropped.
- **What goes out:** the program code of a commit or range (`app/`, `scripts/` but not `drive-*`, `extension/`,
  `engine/`; no SQL, mocks or fixtures), or a plan file. An env file, a key or an address anywhere in it refuses the whole
  ask. The guard cannot know a person's name or a piece of lore: whoever writes a plan keeps them out.
- **Two routes.** The free Gemini key (billing off), and Google's own tool (Antigravity CLI, `agy`) on SERVER, signed
  in with Luke's AI Pro plan, asked first (`AGY_ROUTE`, on since 2026-12-01). It is sent the same gated public code and
  plans as the free key, and nothing else. Whether its telemetry is on cannot be read from SERVER: it is as Luke left it
  on their own `/config` screen.
- **Google's tool is held shut** (`scripts/free-models/agy.mjs`): it runs in an empty folder outside any repository with
  a stripped environment; its settings deny every read, write, command and address; never a Cloud project, an API key or
  AI credits; it is not run when the program, its settings, its sign-in or that folder is not as proved. What no rule
  covers: its web search and its timer. A new version, changed settings or any sign it could spend money: the wrapper
  passes it over, and the coordinator is told before it is proved again (the leak test,
  `I:\DEBASER\sessions\handovers\quick-agy-canary.mjs`, a made-up key only, never a real key file; then `PROVED`).
- **Its swarm helper:** Google ships a `swarm` plugin inside the tool, switched on by itself: a small web board on the
  machine (`node main.mjs`) set to restart whenever it stops. The wrapper does not run while one is up, and throws an
  answer away if one started during the run. None has been seen running.

## The Claude rung (R1202-09, 2026-12-02)
LUKE, 2026-12-02, to the coordinator: "use every single on of these credits and every other lane we have for full
efficiency, complete every task assigned thus far." To "How should the lanes use it?": "weve used them many times before,
find the single most efficient way to use them to speed up what we are doing". To "How fast should the credit be spent?":
"As fast as useful". The credit: Anthropic API credit, $200 a month, what is left does not roll over (December's $131.75 went on 30 Dec 2026;
January's $200 is there since 1 Jan 2027), no payment method behind it. It
pays direct API calls only, never a Claude Code session.
- **The `claude` provider** (`providers.mjs`, key `ANTHROPIC_API_KEY` in `G:\DEBASER-HOST\site.env`, never anywhere else):
  Haiku 5.5 reads and Sonnet 5.5 writes. It is last for reading kinds (explain, summarise, question: it answers only when
  the free ones Skip, time out or refuse), first for `code` drafts, and first for `review`. No waiting, no retry loops: a
  failure is a Skip and the next provider is asked. A refused key, an empty credit or a rate limit benches Claude for every
  kind for as long as it says.
- **Guard first.** Hosted like Gemini: only what the guard clears as outside-ok is sent; a prompt holding the key itself is
  never sent; local-only kinds and the idle filler's own explain calls never reach Claude. A Skip says why in constant
  words: an error's own text could hold the key.
- **Refusals are Skips, not fallbacks.** The API's server-side refusal fallbacks bill at another model's rate (which would
  misprice the ledger) and the Batch API rejects them; a refusal here is a Skip and the chain carries on.
- **`review`** is Claude Sonnet first, Gemini behind it, and saved under `I:\DEBASER\sessions\reviews\`. Its own share is
  not the ten a day Gemini's second looks have.
- **Batches** (`claude-batch.mjs`): `npm run ask -- batch`, and the night bug hunt, which sends program-code diffs (nothing
  else: failure logs, changelog and lore stay on the PC) for half price with the shared words cached for an hour. Submitted
  once, collected on a later turn; answers are matched by `custom_id`, charged once.
- **Dollars:** every Claude line in the ledger carries `usd` (token counts times the price list in `providers.mjs`, dated
  2026-12-02; Haiku's cache-read price is an estimate, counted high). `npm run ask -- ledger` prints today and the total,
  and a WARNING line past $120. No daily cap: only that line.
- **Check:** `npm run checks -- --only check-claude-rung` (a stand-in client, a made-up key; no network).

## ChatGPT and DeepSeek in the pool (R1204-27, 2026-12-04)
LUKE, 2026-12-04, typed to the coordinator: "add chatgpt and deepseek free questions to the free pool and ask them when you
see fit for any purpose." What the official free routes really are (read on their own pages the same day):
- **GitHub Models was retired on 2026-07-30** (docs.github.com says so; the old address answers 200 "OK" to anything). Not
  a route. **DeepSeek's own API has no free tier** (prepaid, servers in China). **OpenAI's own free route** (data sharing)
  needs a prepaid balance and sends prompts to OpenAI to train on: not used. OpenRouter lists no free DeepSeek or OpenAI model
  today; Ollama Cloud's gpt-oss and deepseek answer nothing on Luke's account (no free allowance).
- **Cloudflare Workers AI** is the one real route (the `cloudflare` provider, `hosted.mjs`; keys `CLOUDFLARE_AI_TOKEN` and
  `CLOUDFLARE_ACCOUNT_ID` in `.env.local`; the Workers Free plan, 10,000 Neurons a day, a hard error and not a charge when used
  up; zero data retention and no training, in Cloudflare's words; US-hosted, never DeepSeek's own servers). Free there: OpenAI's
  open models `gpt-oss-120b` and `gpt-oss-20b`, and the DeepSeek-R1 distill into Qwen 32B. **Paid only, never named in code:**
  DeepSeek V4.1 Flash and V4 Pro. So the pool holds an OpenAI open model and an old DeepSeek distill: **neither is ChatGPT or
  DeepSeek V4**, and every answer says so.
- **Rules (the coordinator, 2026-12-04):** only those three ids can ever be sent, whatever list a caller hands in (a V4 name is
  dropped before anything is sent); our own ceiling of 8,000 Neurons a day, counted from the tokens each answer reports and
  from the most the next could cost (a call that could pass it is not sent), under the free 10,000 on either plan; an answer
  naming billing holds Cloudflare back until someone deletes `cloudflare-hold.json`; Cloudflare's own "free allocation used"
  waits for the next UTC day; a paid-only refusal is passed over. Outside-ok only, same guard as the other hosts. Behind Groq and
  ahead of Ollama Cloud for explain, summarise, question and code; the idle filler never uses it (its small day is for sessions).
  The distill answers the `deepseek` second opinion only (not routine reads: it reasons at length and spends the day).
- **The live site shares the account (2026-12-06, LEAGUEBOT push 5, 994bcf7e; keys placed in `G:\DEBASER-HOST\site.env` by
  the coordinator, 15:08Z).** LEAGUEBOT's ASK box uses the same Cloudflare account for questions its quick matcher can't
  place: at most 65 calls a day, about 2,000 Neurons (~29 a call), capped at 70,000 tokens, counted per UTC day in the site's
  own `free-day.json`. The sessions' 8,000 plus the site's ~2,000 together reach the free 10,000. If the sessions ever see
  Cloudflare's "free allocation used" before their own 8,000, the site took more than its share: lower the sessions' ceiling
  (`CLOUDFLARE_DAY` in `hosted.mjs`), never the site's. The site also uses Groq: at most 200 calls and 180,000 tokens a day on
  `openai/gpt-oss-20b`, a separate per-model allowance from the sessions' 120b. Site-wide, at most 120 calls an hour.
- **`npm run ask -- gpt <question.md> [commit|range]`** (gpt-oss-120b: Cloudflare, then Groq's copy of the same model) **and
  `ask -- deepseek <question.md> [commit|range]`** (the distill: Cloudflare alone): the `gemini` second opinion made
  provider-neutral (`secondOpinion`, same gate, SERVER only, one at a time, a draft in `I:DEBASERsessionsgpt` or
  `deepseek`). Own chains: Gemini, the PC and the paid rung are never asked in their place. Check:
  `node Temp/check-free-models-cloudflare.cjs` (a stand-in server, no key, no money).
- **Fragile on purpose:** Cloudflare already moved V4 to paid-only; if it moves a gpt-oss model too, that becomes a Skip, not a
  failure. Not built: a Codex CLI route (Luke, 2026-12-05: he has no ChatGPT plan, "No, free or none"), and real DeepSeek V4 on a prepaid balance (default no).

## Build steps (each one committed, live and useful on its own)
1. Switchboard + `local` + `ollama-cloud` providers, ledger, `npm run ask`, the secret/privacy guard with its checker
   (prove: a `.env` path and a planted fake key are refused; a `local-only` job never leaves).
2. GPU guard start-up task on the gaming PC + idle filler; the model bake-off (download, 20 questions, keep the winner,
   remove losers). Prove the pause with Steam's flag and a League match stand-in, and VRAM freed within seconds.
3. Code map + the MCP ask tool; then the swarm rule above goes into `core.md`, the `brief` skill and `docs/sessions.md`.
4. Job queue, drafts, `fm:drafts`; Test idea writer; Failed-check explainer (heavy-step writes a short cause next to a
   failing check log).
5. Gemini, Groq, OpenRouter providers (each live once Luke has pasted its key; absent until then).
6. Plain-English changelog (after each deploy) and Nightly bug hunt (that day's changes, likely bugs listed for the
   coordinator); Lore consistency reader (suggestions only, lore text never changed, local GPU only).
7. (Built as `/admin/ops`, with THE BOARD of requests as its first panel and NO database table: the coordinator, 2026-11-30;
   the page reads SERVER's own files, and the mock accounts read `app/lib/ops/fixtures/`.) Admin page `/admin/free-models` (Luke only): dashboard (jobs today, providers, time, plan usage saved, GPU busy and
   paused hours), changelog by day, bug-hunt and lore lists. DATABASE: its table needs Luke's OK first, described in
   plain English. Mock and Supabase repositories both.
8. Search words for MEDIA: the old untagged backlog (the filler, as it goes) and the 236 items with only three words
   (decision 14). DATABASE: tag rows for those two sets only; anything wider is asked first, in plain English.
   Done for the 236 on 2026-11-30 (gemma4 on the gaming PC): 190 got new words (187 search results and 3 saved items,
   read back from the database and matching), 46 kept their old words (too little text, and the new words had nothing in
   common with the old), none gone, none failed. The 236 had all been worded that morning by the earlier local model
   (qwen2.5-coder), not by Haiku. The old words: `I:\DEBASER\free-models\redo-words\old-words.json` (`node redo.mjs
   restore` there puts them back).

## What waits on Luke
- Sign up and paste keys into `.env.local` himself: an Ollama account (sign in on the gaming PC's Ollama for cloud
  models, or an `OLLAMA_API_KEY`), `GEMINI_API_KEY`, `GROQ_API_KEY`, `OPENROUTER_API_KEY`, and (R1204-27) `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_AI_TOKEN`. Builders give him the exact
  page and the line's name, never handle the key.
- The table for step 7; any MEDIA writes beyond the backlog (step 8).

## Out of scope
Forum spam watch (not chosen). Free models never commit, push, deploy, write to the database on their own beyond step 8,
or touch artwork. No throwaway accounts, no getting around providers' limits. Not in `G:\gane-conductor` or shadow-books.

## Proof
Each step: its checker proved to fail first; local runs on the mock data sources; the house loop. The guard proved on the
gaming PC itself. The ledger shows real calls going to each provider that has a key.
