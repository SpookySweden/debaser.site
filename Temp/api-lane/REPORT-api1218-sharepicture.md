# REPORT api1218-sharepicture (R1206-10): a slot for the picture a shared link shows

Branch `claude/api1218-sharepicture` (base origin/main a4119d80). Cost: about $0.35 of the $2.5 cap.

## What Luke will see
No page looks different. `npm run art -- --brief` and ANIMATE's DRAW FOR A SLOT list each gain one line: SHARE PICTURE, 1200 x 630,
to draw. Once he draws it as `assets/share/share-card.png` and it is committed, a shared debaser.site link shows it as a large card.
Until then a preview shows the page's own title and words, now as og and twitter tags beside og:site_name. No stand-in picture exists.

## What changed
- `app/lib/ui/share-meta.ts` (new, pure): `SHARE_PICTURE`, `shareMetadata(hasPicture)`. metadataBase `https://debaser.site`; openGraph
  type `website`, siteName `DEBASER.SITE`, no title, description or url (so each page's own reach its preview); twitter `card` only.
  With the picture: og image `/assets/share/share-card.png` 1200 x 630 with alt `DEBASER.SITE`, card `summary_large_image`;
  without: no image, card `summary`.
- `app/lib/ui/share-picture-on.ts` (new): `sharePictureOn(root)` = `existsSync(path.join(root, SHARE_PICTURE))` (the folder the art
  route reads). No `server-only` import.
- `app/layout.tsx`: two import lines after `remoteHintOnce`, and `...shareMetadata(sharePictureOn(process.cwd()))` in the metadata
  block. Boot script, `LayoutProps` and the `DockMount` import untouched.
- `app/lib/ui/art/slots.ts`: one slot `share-picture`, path written as the same literal (no import). Kind `portrait`: the registry's
  kind for a whole picture shown as drawn (no 9-slice, tile or mask); the audit has no check that differs by kind.
- `assets/README.txt`: one folder line for `assets/share/`.
- No image file made, copied or committed.

## Why not the opengraph-image file convention
Its code form (`opengraph-image.tsx` with `ImageResponse`) draws the picture in code, which the asset rules forbid; its file form
must sit in a route segment inside `app/` (opengraph-image.md l.15-34), while Luke's drawings live in `assets/`, served by the art
route and held by `npm run art`. (Docs read for this: I relied on the brief's citations of generate-metadata.md and
resolve-metadata.js and did not re-open them; the check below tests my own metadata object, not Next's merged output.)

## Proved (every run through heavy-step)
- `node Temp/check-share-picture.cjs --plants`: unplanted run green, then 12 plants, each red: og image with no picture; width and
  height swapped; metadataBase dropped; slot path differing; twitter card left `summary` with the picture; existence check always
  true; existence read in `public/`; alt dropped; og title set; og description set; og url `/`; twitter title set. "all 12 plants
  caught". (Plants are caught by AssertionError exit; I did not read each plant's own message in full, three print only a truncated
  `AssertionError(obj);` line.) The scratch file for `sharePictureOn` is an empty file in a temp folder, removed after.
  The check finds `typescript` in the main checkout when the worktree has no node_modules.
- `npm run art -- --brief` (via a temporary node_modules junction to the main checkout, removed after): `ART :: 86 slots, 15 with a
  file, 71 to draw`; THE REGISTRY has `share-picture 1200x630 shown 1200x630 x1 to draw`; THE BRIEF has SHARE PICTURE, its draw line
  and its meanwhile line. The only PROBLEMS line (assets/icons/tmdb.png names no slot) was there before; no new NOTES line.
- `npx tsc --noEmit` on the gaming PC (which generated route types): no errors printed. eslint on the four source files: no output.

## Could not prove
- The built page's head. The metadata merge by Next itself is untested here: the INTEGRATOR reads it.
- ANIMATE's list itself (it reads slotChoices on the same registry; I did not open it in a browser).

## For the INTEGRATOR
Push this alone: `app/layout.tsx` is shared by every page. Lane 2 is rebuilding /privacy and the MEDIA area; this touches neither.
Expected today (no picture yet):
- `npm run read -- --url https://debaser.site/forum "og:site_name"` -> `DEBASER.SITE`
- `npm run read -- --url https://debaser.site/forum "og:type"` -> `website`
- `npm run read -- --url https://debaser.site/forum "og:title"` -> `DEBASER.SITE - Forum Board`
- `npm run read -- --url https://debaser.site/forum "twitter:title"` -> `DEBASER.SITE - Forum Board`
- `npm run read -- --url https://debaser.site/forum "twitter:card"` -> `summary`
- the same on `https://debaser.site/comic` with title `DEBASER.SITE - Comic`
- absent on both: `og:image`, `twitter:image`, `og:url`.
(`/` redirects to /forum.)

## Questions
None open.
