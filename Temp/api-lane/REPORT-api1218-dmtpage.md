# REPORT api1218-dmtpage: DOWNLOAD MY THINGS, push 3, the page in the zip

Branch `claude/api1218-dmtpage` (from origin/main a4119d80). Not pushed, not merged. No database, no keys, no deletes.

## What Luke will see
Nothing new on screen. The zip the job makes now also holds `OPEN-ME.html` (written last, beside `README.txt`, once the
left-out list is final). Opened from disk it is one plain page in the site's fallback theme colours: a contents line,
a heading per part (made side first, then WHAT THE SITE KEEPS ABOUT YOU and the kept side), pictures shown from the zip's
own folders, posts and replies linked back to `https://debaser.site/forum#...`, COMMS lines with UTC time and to whom,
NOTHING YET under empty parts, "could not be read this time" under a failed one, the browser's own copies (or one line
saying they are kept only in the browser), and the left-out list at the foot. README.txt gains one line naming it.

## Commits
See `git log` on the branch (one commit: page module, job hook, check, mutate script, drive, picture, this report).

## Files
- new `app/lib/export/open-me.ts` (`exportPage({ gathered, made, files, leftOut, browser }): string`; pure, wrapped so it
  never throws; falls back to a one-line page if something unforeseen throws).
- `app/lib/export/export-job.ts`: the import, one README line, one `zip.addText('OPEN-ME.html', exportPage(...))` with the
  files-really-zipped filter exactly as briefed. Nothing else. `data/my-things.json` untouched.
- `Temp/check-export-page.cjs` (18 steps), `Temp/export/mutate-export-page.cjs` (12 plants + control),
  `Temp/export/drive-open-me.cjs` (browser drive), `Temp/export/open-me.png`, this report.
- Worktree had no `node_modules`; I made the usual junction to the main checkout's (untracked, ignored).

## Proof (all through heavy-step)
- `Temp/check-export-page.cjs`: 18 steps green: headings in order per part; NOTHING YET exactly for empty parts; post and
  reply links equal `https://debaser.site` + `boardThreadHref/boardCommentHref`; THEIR WORDS. / THEIR REPLY UNDER YOURS. /
  THEIR LINE. / NOT IN YOUR FILE. absent, THEIR THREAD and SOMEONE ELSE present; the YOUR LINE. row reads
  `2026-12-03 12:00 UTC TO SOMEONE ELSE YOUR LINE.` (tested on that row); picture `src` = `pictures/0001-PICTURE%20v1.png`
  (the ExportFile name, encoded per segment), song linked at its own name; left-out upload named with NOT_YOURS /
  NOT_STORAGE reason, no link, no picture; every href/src is debaser.site, a file in `files`, or a `#` to an id in the
  page; capped says first 200000; failed says could not be read, not NOTHING YET; browser headings with and without;
  hand-made value with every part (one row each, no NOTHING YET); odd rows (date 'x', numbers/objects/cycles/null, junk
  `browser`, junk `made`, junk `gathered`) never throw; `<script>`, quotes and a hostile id escaped, no `on...=` attribute
  in any tag; no `<script`, `@import`, `url(http`, `src="http`, `font-face`; contrast from the page's own rules (body,
  h1, h2, h3, a, .quiet, .k each >= 4.5:1 against the body background, vars resolved from `:root`); same bytes twice;
  same bytes from a child under TZ=Pacific/Auckland (child asserts `getHours() === 1` first); a made-up `visits-test` part
  pushed on EXPORT_PARTS is listed as plain rows under the kept side.
- Red first: `Temp/export/mutate-export-page.cjs`: control green, and all 12 plants red: escaping off; heading dropped;
  NOTHING YET for a failed part; TO WHOM naming the member; script tag; remote font (`@import`); link to a left-out file;
  picture folder in front twice (`pictures/pictures/...`); ink under 4.5:1; sides swapped; part with no renderer dropped;
  local time instead of UTC (went red in the Auckland child only, as intended).
- `npm run checks -- --only check-export`: check-export-contents, check-export-job, check-export-page: 3/3 passed.
- `npm run tokens`: clean (ran on the gaming PC; no finding in open-me.ts).
- `npx tsc --noEmit` (whole project): exit 0. eslint on open-me.ts: clean; export-job.ts: only 2 old warnings at the
  `snapshot()` line (`_c`, `_s`), not mine. check-export-job's tsc line compiles open-me.ts through export-job.ts (it also
  pulls in `forum/anchors.ts` and its imports, all under `app/`): compiled fine with `--lib es2022,dom --rootDir app`.
- Browser drive (`Temp/export/drive-open-me.cjs`): real job on the mock gather and mock storage, zip read back and unpacked
  (7 files: 3 pictures, 1 song, json, OPEN-ME.html, README.txt), opened from disk in headless Chrome: no console errors,
  no failed requests, nothing requested outside `file:`, 37 headings all visible (= parts + kept heading + 2 browser + left
  out), every local file the page names exists in the unpacked folder, picture at `Temp/export/open-me.png`. The mock
  files are text so the pictures show as broken-image frames with their alt text, as expected.

## `browser` shape read (push 4 should send this)
`browser` is read as an object keyed by `reading-pace` and `downloads`. Each value: an array (an object element becomes one
row of `field value` pairs, anything else one row of text) or an object (one row per key: key, then its value as JSON text),
anything else one row of text. A key not present gets the line "<TITLE>: KEPT ONLY IN YOUR BROWSER, AND NOT SENT THIS TIME."
(one line naming both when neither is there, or when `browser` is null, an array or not an object). A key present but empty
shows NOTHING YET. Suggested: `{ 'reading-pace': { '<book>': {...} }, downloads: [ {...}, ... ] }`.

## Choices and things to know
- No `font-family` at all (the token check bans naming any face, including generic words), so the page uses the browser's
  default text face. If Luke wants the site's monospace look, that needs an EXCEPTIONS line in `scripts/check-tokens.cjs`
  like the offline page's: the integrator's to add. **Question for the coordinator**, default taken: no face.
- Colours are the `FALLBACK_THEME` tokens as `:root` variables, as the offline page does; today that renders as the cream
  theme (screenshot).
- Parts that only support another (THEIR NAMES, WHO YOUR LINES WENT TO, etc.) get their own headings (the brief wants a
  heading per part) and plain rows; THEIR NAMES shows only id and display name, as the gather limits them.
- Long object values (settings etc.) are shown as JSON text cut at 1500 characters; the full data is in `my-things.json`.
  Beat box songs show only title and dates, and say the song is in the JSON.
- I did not add a Content-Security-Policy meta: with only text stand-in files I could not tell a policy blocking
  pictures from the expected broken images. The page has no script or outside address by construction and by check.
- The heavy-step queue was long (checks waited ~25 min); the first check run was killed by my own 10-minute tool timeout and
  rerun in the background. No effect on results.

## Not done / could not prove
- Real pictures opened in the page (mock files are text). verify:clean, checks:changed, push, deploy: the integrator's.
- Whole-suite `checks` not run (only `check-export*`), as briefed.
