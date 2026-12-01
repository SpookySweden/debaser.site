SIGN-IN ICONS
=============

Icons for the sign-in buttons live here, drawn by hand like everything else in
this folder: nothing on the site draws a logo in CSS or in SVG, and no icon is
generated.

assets/icons/google-retro.png   the Google key beside "[ LOG IN ]" (both start Google sign-in)

Notes
-----
- Square, transparent background, and drawn at 40x40: the button draws it at
  20x20, so 40 is `k=2` and stays whole pixels on a 2x screen as well as a 1x
  one (assets/README.txt - `natural = shown x k`, with k a whole number). This
  README said "64x64 or larger" until 2026-10-04, which is x3.2 and gets blurred
  by the browser; `npm run art` refuses a size that is not a whole multiple.
- "Retro" is the point: the mark as a 90s browser or a Win95 application would
  have drawn it, not the current flat one.
- Until the file exists the key reads "[ G ]" (Luke's choice, 2026-10-25), and
  nothing else has to change when it lands: the picture replaces the words in the
  same box once it has loaded. On a phone the key keeps a 44px tap area around it.

The path is set in app/lib/auth/google.ts (GOOGLE_ICON_SRC).

THE KEYS ABOVE THE PLAYER (R1201-33, Luke, 2026-12-01: "room being a tv icon,
window being a globe icon. matching the theme.")
=============================================================================

assets/icons/tv.png      the room key centred above the player (your room, or a
                         folded stream beside its LIVE / PRIVATE / ENDED word);
                         the same TV as the stream key at the music bar's left
                         (slot mark-tv). Reads ROOM until it exists.
assets/icons/globe.png   the key that brings back the site window after
                         [ HIDE WINDOW ] (slot mark-globe). Reads WINDOW until
                         it exists.

Both square, transparent, drawn at 48x48 and shown at 24x24 (k=2), inside the
key's own framed plate, so the theme's colours sit round them. Every slot's size
and brief: app/lib/ui/art/slots.ts.
