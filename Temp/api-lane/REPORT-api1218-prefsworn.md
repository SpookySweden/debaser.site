# REPORT api1218-prefsworn (R1206-20)

## What Luke will see
While he wears someone's profile look, PREFERENCES > BACKGROUND fills HIS OWN saved background row (as chosen). The worn row
carries the small word THEIR LOOK (the ON PROFILES switch's own words). The tag's box is in every row in both states (only
`invisible` changes), so no row moves. Pressing any row still ends the worn background and makes that row his own. The row's
explain words now read: "The filled row is your own; a row tagged THEIR LOOK is the profile's you are looking at, and pressing any
row makes it yours."

## Commits (branch claude/api1218-prefsworn, on 6d5105e7)
- 6efa769c  the change, the check, its plants, the drive (first version)
- 2e9ffc6   the drive's final form (row heights, a 390 note)
Files: app/lib/ui/backdrop-rows.ts (new: `subscribe`, `backdropRowsSnapshot`, `backdropRowMarks`; no hook, no `useSyncExternalStore(` text),
app/components/PreferencesWindow.tsx (BackdropChoice only, now exported; imports l.41-42), Temp/check-prefs-backdrop-worn.cjs,
Temp/mutate-prefs-backdrop-worn.cjs, Temp/drive-prefs-backdrop-worn.cjs. check-aquarium's kept lines are untouched (BACKGROUND span,
BACKDROPS.map(, onClick setBackdrop(backdrop.id), the knobs button pair); `data-backdrop-option` kept.
Small extra: `data-backdrop-choice` on the group now carries the saved id (nothing reads it).
Not touched: any other file. A `node_modules` symlink exists in the worktree (git-ignored, not committed).

## Proved (all through heavy-step)
- Check (in-memory transpile, react-dom/server, bare Node, wrapped useSyncExternalStore + jsx/jsxs): green. Held: A pressed (aria + filled key)
  and B tagged; nothing worn tags nothing; B own and worn tags nothing; `setBackdrop(C,'account')` while B worn moves pressed to C, B stays tagged;
  tag element in every row in both states, never display:none; snapshot same object twice, new after wear / take-off / own change; the
  subscribe handed to React fires on wear, take-off and own change, not after unsubscribe; server snapshot is the snapshot; pressing a
  row through its onClick ends the wearing.
- Red first: today's BackdropChoice (only `export` added) fails with "A his own, B worn: sand aria-pressed is true".
- Plants: unplanted green, then all 11 red (pressed from drawn; filled key from drawn; tag on own row; tag with nothing worn; objects not ids;
  subscribe to the saved only; snapshot new each call; snapshot kept while own changes; press with 'account'; tag hidden; tag rendered conditionally).
- Also green: check-aquarium, check-preferences, check-account-window-render, check-structure, check-constitution, check-forumbits,
  check-settings-sheet. `npx tsc --noEmit` exit 0; eslint on the two app files clean; `npm run tokens` ok.
- Mock drive (mock server, no database): worn look = sherbet-pink / riso / mystify over his own tile. Own row pressed, worn row tagged, every row has its tag box;
  pressing his own row sets `<html data-backdrop>` to his own while theme and material stay worn; row heights unchanged; no database request, no page error.

## Gaps (honest)
- At 390 wide PREFERENCES did NOT open from the seeded saved layout in the drive, so only "the page does not scroll sideways" was judged there,
  not the list itself. The tag is a short word in a row that already truncates its label (`truncate`, min-w-0), so I expect no overflow, but I did not see it.
- The drive does not compare row tops (the first try did and failed; I did not chase whether that was scroll/dock animation); it compares row heights.
  The "no row moves" claim otherwise rests on the tag element existing in every row in both states (check, plants 10 and 11).
- Not run by me (the integrator's): verify:clean, checks:changed, capture + audit, push, deploy-status, npm run read. None of those can see PREFERENCES.
- A 390-wide look of the tag inside a narrow row, and a real-browser look at it with a long label (CYCLICAL OMEGA), are unseen.

## Used / saved
Heavy steps all through heavy-step (the gaming PC took most). No free model, no subagent (a contained piece). Spend about $0.8 of $3.
