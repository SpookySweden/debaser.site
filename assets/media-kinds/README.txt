WHAT A MEDIA RESULT IS, WHERE IT HAS NO PICTURE
===============================================

Drop a file here and the next build shows it in the middle of the placeholder
frame, in every place MEDIA draws a picture. Until then a symbol
built from blocks by code stands there (Luke, 2026-12-17; the grids are
in app/lib/ui/art/media-marks.ts).

Nine files, each 24x18 pixels, one colour on clear (a mask: the site paints it
in the theme's own accent ink and makes it glow):

  video.png    a video                          now: a screen with a play mark
  audio.png    a song, a podcast, a recording   now: two beamed notes
  image.png    a picture                        now: a framed sun and hills
  text.png     an article, a paper, a page      now: a page of writing
  book.png     a book                           now: an open book
  film.png     a film or a show                 now: a clapperboard
  live.png     something live                   now: a dot sending waves
  signin.png   a live that needs a sign-in      now: 18+ on a plate
  other.png    anything else                    now: three plain shapes

Shown at 1, 2 or 3 times its size, always in whole pixels.
The slot: `media-kind` in app/lib/ui/art/slots.ts. The frame: app/components/media-card/MediaThumb.tsx.
