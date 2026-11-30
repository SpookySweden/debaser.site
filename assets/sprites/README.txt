SPRITES - the looping pixel art the GUI leaves room for
=======================================================

Nothing in this folder is generated. Every file is drawn by hand on the tablet, the same
way every sheet, avatar and cursor on this site is (see CLAUDE.md, Asset Rules). Code
never stands in for artwork: a component that needs one points at a path in here and
leaves a dark dithered field where the file will go, so the layout is already correct and
the drawing can land later without touching a line of TypeScript.

The slots that exist today, and what belongs in each:

  walk-cycle.gif   24x24, 4 frames, loops. The little figure that walked along the taskbar
                   (the taskbar, Taskbar.tsx, was deleted 2026-11-30; the slot waits for a new home). Loose and hand-made, in the site's palette.

  profile.gif      24x24, loops. The sprite beside a profile's status line
                   (app/components/ProfileStatusBar.tsx). Anything that moves: a blinking
                   thing, a bobbing thing, whatever the account is.

  portal.gif       48x48, may loop. The portal a companion pops back out of on its strip
                   above the music bar after leaving a profile's room too fast to climb down
                   (app/components/Companion.tsx).

  companion-book.gif
                   24x24, still or looping. The open book on a companion's lap while it reads
                   along with you at /read (app/components/Companion.tsx).

Adding a slot: a component imports `SpriteSlot` and gives it a path in here, a size, and
the words for what it is. A GIF may use any palette, but the sizes above are what the
layout has been built around, so a replacement at another size will move things.

Until a file exists its URL 404s and the slot stays an empty dithered field - the site
reads normally, and the sprite appears the moment the file is committed.
