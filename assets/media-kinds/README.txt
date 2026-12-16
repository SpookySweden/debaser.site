WHAT A MEDIA RESULT IS, WHERE IT HAS NO PICTURE
===============================================

Drop a file here and the next build shows it in the middle of the placeholder
frame, in every place MEDIA draws a picture. Until then a letter of the site's
own face stands there. Nothing here is ever drawn by code.

Nine files, each 24x18 pixels, one colour on clear (a mask: the site paints it
in the theme's own accent ink and makes it glow):

  video.png    a video                          now: the play triangle
  audio.png    a song, a podcast, a recording   now: the note
  image.png    a picture                        now: the checked square
  text.png     an article, a paper, a page      now: the paragraph mark
  book.png     a book                           now: the paragraph mark
  film.png     a film or a show                 now: the framed square
  live.png     something live                   now: the dot
  signin.png   a live that needs a sign-in      now: 18+
  other.png    anything else                    now: the diamond

Shown at 1, 2 or 3 times its size, always in whole pixels.
The slot: `media-kind` in app/lib/ui/art/slots.ts. The frame: app/components/media-card/MediaThumb.tsx.
