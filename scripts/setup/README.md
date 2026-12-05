# Luke's list (scripts/setup)

Sources of the files that live in `C:\DEBASER-SETUP` (copied there after the coordinator's OK; this folder is the reviewed copy).

- `RUN-ME-LUKE-LIST.cmd` opens `luke-list.ps1`: one window, every item, a button each, ticks from done-files, refreshed every 3 s.
- `RUN-ME-cloudflare-token.cmd` runs `cloudflare-token.ps1`: hidden paste of the Account ID and API token into
  `G:\debaser.site\.env.local` (backup first, other bytes untouched), a free look at whether Cloudflare accepts it, then
  `cloudflare-done.txt` (time only).
- Check: `node Temp/check-luke-list-setup.cjs` (a stand-in Cloudflare, fake token, synthetic env files; never a real secret).

## Adding or changing an item (any lane): `luke-list-items.json`, in the order Luke should meet them (most blocking first)

| field | meaning |
|---|---|
| `id` | short, unique (letters, digits, dashes) |
| `lane`, `title`, `unblocks`, `youllSee` | plain English, one or two lines each (what it unblocks; what he will see) |
| `run` | a RUN-ME in `C:\DEBASER-SETUP` the button starts. Missing file: the item shows a grey NOT READY YET and becomes a button by itself when the file lands |
| `done` | the done-file the RUN-ME writes (time only, never a value). Its presence ticks the item |
| `open` / `folder` | a file the button opens in Notepad / a folder it opens in Explorer (the window never reads either) |
| `ask` | `{label, file, pattern}`: a text box that saves a value (checked against `pattern`) to `C:\DEBASER-SETUP\<file>`; the file's presence ticks the item |
| `kind` | `optional` (listed after the must-dos), `info` (a "not one click" line, no button) or `cancelled` (grey, last on the list, no button, `unblocks` holds the reason; needs no `youllSee`) |

An item with no `done` and no `ask` gets an "I DID THIS" button that writes `done\<id>.txt`.
Never put a secret, a topic or a key in this file or in a done-file.
