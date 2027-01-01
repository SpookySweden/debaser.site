# THE DISC (`/m/disc`)

A phone version of the site that one plays like a record. Since 2027-01-01 it is what a phone gets by default ("The default",
below); the older layout stays whole at `/m` (`docs/phone.md`) for who chooses it. It owns `app/m/disc/**`, `app/components/disc/**`, `app/lib/disc/**`, `Temp/check-disc.cjs`,
`Temp/check-disc-inside.cjs`, `Temp/check-disc-default.cjs`, `scripts/drive-disc.cjs`, `scripts/drive-disc-inside.cjs`, `scripts/drive-disc-default.cjs` and `scripts/time-disc-default.cjs`.

## The idea
The whole site is one record. Turn it to choose; opening a place *comes nearer to the record*: the rim runs off the screen, the
grooves become the page, and the label leaves by the foot: inside a place there is no wheel. Deck
and page are one object at two distances (`geometry.ts`: one enlargement about one still point), so nothing ever cuts and any
spot of it can be held under a finger all the way.

## How it fits together
- **`places.ts`**: the two sides, eight places each, their parts, colours and words. A new place or part is a line here; a side
  always holds eight. Each part's address is the phone layout's own without its `/m`.
- **`address.ts`, `route.ts`**: `/m/disc/<x>` is the phone screen `/m/<x>` on the record. Moving about writes the browser's history
  and asks the server nothing. A screen that writes its own `/m/...` address has it land under `/m/disc`.
- **`engine.ts`** (outside React): the hand, the time and the transforms. `spin.ts`: how a dial turns (pure). `vinyl.ts`: the
  shader (two or three flat inks, 8x8 ordered dither, pixels of 2). `feel.ts`: the click and the buzz.
- **`DiscShell.tsx`**: what the record shows; `DiscPage.tsx`: a screen laid on it, in Next's own router and address contexts so that
  it believes it is on `/m/...`; `DiscScreen.tsx`: which screen an address has. `DiscFace.tsx`: the live lines over a name.
- **Drawn for the record:** MUSIC's PLAYING (`DiscPlaying.tsx`, a record to turn by hand: 15 seconds of the song a turn), the live
  rooms (`DiscRooms.tsx`), a person as a record in its sleeve (`DiscPerson.tsx`). Every other screen is the phone's own, larger
  (`disc.css`, "the phone's screens, as they lie on the record").
- **The shell steps aside** in `PhoneFrame.tsx` (used by `app/m/layout.tsx`). A computer may open `/m/disc` too (`desktopForward`).

## Inside a place
- **Nothing of the record is on the screen**, only the place's page and its head (`DiscHead.tsx`): the rim seen from inside, black, with
  the name that stood over the record, the words BACK (only when another page of the site is one step behind), PAUSE or PLAY (only with a
  song on, and not on the song's own page) and HOME, and under them the place's parts from `places.ts`, one row for every place.
- **The way back** is one movement: pull the head down, or the page when it stands still at its top; let go of a little way, it stays. Or
  HOME, the name, the phone's own back, Escape. `way-back.ts` says when a finger is the record's: a page counts only after it has lain still
  at its top for 320 ms (`data-disc-top`), and asks for more than the head does, so flicking a long page to its top never brings it. The
  style sheet leaves that one direction to us (`touch-action: pan-down`), so scrolling never waits for our code; Safari, which lacks it, is
  asked by a touch listener instead.
- **Going in again** shows the page where it was left, by its address, for the visit (`use-kept-scroll.ts`).
- Until somebody has once come back from a place in this browser, the head dips by itself, 1.4 s after the first place opens, and the
  record comes into sight under it for half a second (`dip` in `engine.ts`): a stranger finds HOME at once, but not that it can be pulled.

### The foot line
A place may have a line at its foot, in the thumb's reach (`DiscFoot.tsx`, `.disc-foot`): `<DiscFoot left={...} right={...} />`, last in the
place's page. HOME between the two, going and coming, and the phone's own bar are in it. It goes after 24 px of reading down and comes
after 28 px up, at the top and at the end; `stays` is for a place where it lies over nothing. `--disc-foot` is its height. While the
keyboard is up it is not there; a playing video stands on it. FORUM has one, and so no HOME in
its head.

## The default
- **The way back is one line:** `AUTOMATIC_OPENS` in `app/lib/phone/layout-choice.ts`. `'disc'`: AUTOMATIC on a phone is the record;
  `'m'`: it is `/m` again, and the words of the LAYOUT choice follow. `check-disc-default` is then red, as it should be.
- **Who gets it:** a phone on AUTOMATIC (no cookie), at every address that used to forward to `/m`, with the same parts and words, in
  one step (`layoutForward`, `app/lib/phone/forward.ts`). Such a phone opening an `/m/...` address (an alert, a shared link, a
  bookmark, the Android app's start) gets that same page on the record. OLDER PHONE VIEW keeps `/m`; DESKTOP VIEW, a computer, a
  tablet and a bot are as they were.
- **What the record lacks goes to its `/m` screen**, never to an empty record: `DISC_SCREENS` in `address.ts` lists what it has, and
  `discAddress` answers null for the rest. The check holds that list equal to what `DiscScreen.tsx` draws and to `/m`'s own pages:
  a new `/m` screen is a line in both.
- **`offDisc`** turns a record address into its phone address: for anything that reads the browser's address outside `DiscPage`.
- **A sign-in's answer** (`#access_token`, `?code=`, `#error`) is read once when the site loads (`app/lib/phone/sign-in-landing.ts`),
  because the record brings its screens in later than `/m` does.
- **How long until it can be used** (2027-01-01, gaming PC alone, built mock site, processor slowed 4x, middle of 7, twice):
  the record 1.6 to 1.7 s against `/m`'s 1.0 s on the line as it is, 4.6 to 4.7 s against 4.3 to 4.4 s on 4G. Before it was 3.2 s
  and 6.7 s: every phone loaded and ran the desktop's moving backgrounds. **Import those from
  `components/backdrops/LazyBackdrops.tsx`, never from `Backdrops.tsx`.** Timing: `scripts/time-disc-default.cjs`, old against
  new `scripts/time-disc-old-new.cjs`, what holds the processor `scripts/profile-disc-first.cjs`.

## Laws of motion
| What | How |
|---|---|
| Held | the angle is the finger's about the centre; nothing smoothed or geared; near the middle it turns as if held at the rim |
| Turn or pull | settled once after 7 px, in the record's own directions: along the rim turns, across it near the top (or from the label) zooms |
| Let go | speed of the last 80 ms; friction 3.4/s; under 2.4 rad/s caught by the notch nearest to where it would be in 0.2 s; spring 17, damping 0.72 |
| Each notch | a dry click and a 6 ms buzz; landing lower, 12 ms (PROFILE, SETTINGS turns both off) |
| Parts | a word in the head turns the record under the page by one notch a part; the pages meet at a seam that sweeps across |
| Zoom | glued to the finger; past a fifth, or quick, it goes on; there within 300 ms of letting go or of a tap |
| Reduced motion | names and pages change at once; nothing runs on or turns by itself |

## The sky
On trial: only in a tab opened at `/m/disc?sky=1`, or at `?alive=1`, which has it too (`?sky=0` ends it). The site's backgrounds behind and round the record, moving to the song.
Its files: `app/lib/disc/sky*.ts`, `app/components/disc/sky/**`; proof `Temp/check-disc-sky.cjs`, `scripts/drive-disc-sky.cjs`. `DiscShell` mounts it
by one line; what the two say to each other is written at the top of `sky.ts`. It reads the record and never moves it.
- **The hand.** A finger that comes down over the record and goes up, goes up into the sky; the record sinks, its edge still to be turned at the
  foot. Sideways: another sky. Down: the record. Keys do the same (SKY; LAST SKY, NEXT SKY, SKY OFF, BACK), and OFF is one touch from either; kept in the browser.
- **The skies.** STARFIELD, MYSTIFY and FLUID run as they are (`app/lib/backdrops`), their knobs turned by loudness, bass and beat and by the hand on the
  record, which is solid to them. Not offered: STARFIELDPLUS and the whole CYCLICAL OMEGA (megabytes of tables), AQUARIUM and SAND. In light they are black on the place's colour.
- **OMEGA.** One black hole and we are inside it: OPEN is its dark, what circles lies on the grooves and is dragged round by the hand, and the record's
  edge is the border of what can be made out; towards it all is pressed together, drawn along it and dims, and no line is drawn there (its matter is worked out every fourth picture and turned on in between). Up in the sky the border
  lies farther out. Its laws are read from `cyclical/one-hole.ts` (that file alone: it is small); nothing of OMEGA is changed.
- **What it hears** (`sky-ear.ts`): the one copy of the song's sound the site keeps (`audio-tap.ts`), against the last seconds' loudness. A player or browser
  that lends no sound (YouTube, Vimeo, Safari, Firefox) leaves it to its own slow time, and it says so.
- **A stranger's words for it** (2027-01-01): RECORD was taken for recording and PREV and NEXT for songs, so the keys name the sky and the way home is BACK; in light nothing is drawn behind the small words.
- **Rest.** Still with reduced motion, out of sight, inside a place, and at a fifth of the battery or less where the browser says. 30 pictures a second beside
  the record's 60; where one takes too long, 24, then 15 with half the detail, and it stays so.

## Alive (`?alive=1`, off for everybody else)
The next version, tried before it is anybody's. `/m/disc?alive=1` turns it on for that tab (`?alive=0` off again, `alive.ts`); without it everything above holds.
- **Words above, record below.** Every place is a record of its own in its own colour. A sideways swipe on the words brings the next one, one a
  swipe (`releaseOne` in `spin.ts`), with its neighbours' names small beside it and the eight colours over it. The record never chooses a place:
  it is for what is playing. OPEN is tapped, or pulled up. Up on the words is the sky. What the sky hears is the song's own element, which is silent
  while a hand has the song: then it goes by the hand instead (`byHand` in `sky-ear.ts`), a beat each time it turns round; the same for a YouTube video, until it is let go. OMEGA's hole goes by with its record.
- **`hand.ts`** says what a hand on the record means (pure; the four numbers at its top tell a flick from a scratch): staying on the record it has
  the song from its first move, 1.8 seconds a turn, and on and on the same way it runs up to 15 seconds a turn. Off again within a third of a
  second, quick and one way, it is a flick: to the left the next song, to the right the one before, as on the words. PREV and NEXT at the foot do it by a tap.
  In somebody else's room or broadcast nothing is moved or skipped. MUSIC's own record has the same hand.

### The scratch
- `scratch.ts` stands between the hand, the site's one player and the needle (`public/disc-scratch.js`, an audio worklet). The song's element is
  never paused or routed anew: while a hand has it, it is muted at speed 0 and the needle sounds; let go, the element is sent a little ahead, started,
  brought into step and faded in. So the player, rooms and history never hear of a pause.
- **What the needle reads:** `song`, the whole song's samples (a file whose host lets a page read it, up to 8 minutes and 30 MB, not on a metered
  line); `ring`, the last 24 seconds heard (longer files, metered lines, until the samples are there); `plate`, a record of our own made from noise, for
  players and hosts that give nobody their samples: the song waits under it, a video goes down to a fifth of its loudness.
- **A YouTube video** has a `song` too (`video-song.ts`): its smallest sound, up to 8 minutes, through the site's relay
  (`/api/audio/relay/<id>`), fetched once the whole record is on the screen while it plays, on a phone's line as well but not when the reader
  asked to spare it; kept in memory for the one that plays. Its player can only be told, so it plays on in silence under the hand; let go, it is
  sent to where the needle will be, sent again if it came out more than 0.16 s off (how long a frame takes is learnt), and the needle plays the
  song until the two are one. In somebody else's room or broadcast it is never moved. Refused, live, longer or unreadable: the `plate`, and that
  video is not asked for again. Vimeo, Twitch and KINO's players: always the `plate` or nothing.
- A switch in SETTINGS on the record, beside the clicks' (`debaser.disc.scratch.v1`).
- **Checks:** `Temp/check-disc-scratch.cjs` (the hand, the crate, and the needle itself run on a tone); `scripts/drive-disc.cjs --part
  scratch | scratchfrom | scratchvideo | scratchfilm | scratchvideofilm`, `feel --alive`; `--part scratch --asleep` opens it as everybody does and must fail.

## What a stranger taught it
Shown to somebody who knew nothing of it (2027-01-01). Changed for them: COMMS is MESSAGES here; what waits (new messages, alerts) is a key at the
top of the record; until someone has turned it once in a browser it welcomes them, says to turn the record, and nudges itself; the way home says HOME;
what can be pressed on the record is underlined, HOME has a key's edge and PAUSE the place's colour, so that one doesn't press the other; the song's page has a plain bar beside the record one turns.

## Rules
- A page's scroll never turns anything and never brings the record. Turning never opens; a tap or a pull does.
- A page at rest has no transform (a sheet inside it is pinned to the screen). On the whole record pages lie off to the side, not
  hidden, so a playing video moves to its tile and a room keeps playing.
- A room is never made ready beforehand (being in it is seen by others); other places with `warm` are, after 260 ms of rest.
- No artwork: the record, its grooves, dots and head are the interface's own shapes; pictures are the site's.
