# Lost pieces: work on old branches that main doesn't have

STATE: in progress (first rows; the LOST list and the switches in main follow).
Compared against `main` at 9526502e (2026-12-22 09:32Z). Reading only: no code changed, nothing run.

## Method
- Full history fetched (the cloud clone is shallow, which makes ancestry lie). Every branch on origin that is not an
  ancestor of main, without `lane/*`, `cloud/*`, `fleet/*`, `swarm/weather-2`: 31 branches.
- For each: every file it adds or changes since it left main, and how many of its added lines stand in today's main file
  of that name. Then the lines and files that don't are read, and main searched for the same job under other names.

## Named in the brief, not on origin
`omega-galaxy-view`, `grand-*`, `api1213-warmth`, `api1213-hush`, `l2-drives-1`, `character-push2-wip`, dark-matter, speed,
`remote-anywhere`, the LEAGUEBOT duo, mount and runes branches and `kiss-wip` were never pushed: GitHub's own log of the
repo shows no deleted branch but `fleet/*`. They can only be read on SERVER.

## First rows
| Branch | Verdict |
|---|---|
| `claude/cloud-quick-pilot` | OVERTAKEN (c875870d, 215ada4d, 2026-12-16) |
| `claude/true-sizes-on` | in work: whole inside `lane/planets` |
| `swarm/home-keys`, `swarm/shelves-2` | in work: whole inside `lane/home-keys`, `lane/shelves` |
| `feature/tag-station`, `-v2`, `feature/discover-recommending` | LANDED (DISCOVER, `app/discover/page.tsx`) |
