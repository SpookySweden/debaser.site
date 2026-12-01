# Addresses: where a link, an alert or a share can land, and where it cannot yet (R1201-21)

Written 2026-12-01 from the code at `main`. **The first table describes what exists; the rest is a proposal, not
built.** The address builders belong to their own lanes (forum, watch, books, comms): this file changes none of them.

Why it matters for Android: four things all need the same answer to "what is the address of this thing?": a tap on a
notification, a `debaser.site` link opened in the app, something shared INTO DEBASER that should end up on a
particular thing, and CARRY ON HERE (`docs/android/DEVICES.md`), where one device tells another what to open. If a
thing has no address, none of the four can reach it.

## 1. What has an address today (each builder opened and read)

| Thing | Address | Built by |
|---|---|---|
| A forum thread | `/forum#thread-<id>` | `boardThreadHref`, `app/lib/forum/anchors.ts` :191 |
| A forum reply | `/forum#comment-<id>` | `boardCommentHref`, :196 |
| A forum tab | `/forum?view=<tab>` | `app/lib/forum/board-address.ts` |
| A room | `/forum?watch=<room id>` | `watchHref`, `app/lib/watch/watch-window.ts` :138 |
| A room about to start on an item | `/forum?watch=new&media=<item id>` | the same |
| A private room's invitation | `/forum?join=<secret>` | `joinHref`, :163 |
| A game invitation | `/forum?invite=<id>` | `arcadeHref`, `app/lib/games/arcade-window.ts` :63 |
| A challenge to a person | `/forum?challenge=<person>&game=<game>` | the same |
| A recommendation or a letter on RECOMMENDED | `/recommendations?open=<id>` | `recommendationHref`, `app/lib/recommendations/address.ts` :2 |
| A letter, opened over whatever page you are on | `<current page>?letter=<id>` | `letterHref`, `app/lib/letters/letter-window.ts` :26 |
| A book in the reader | `/read/<book>` | `readHref`, `app/lib/books/types.ts` :196 |
| A place in a book | `/read/<book>?at=<place>` | the same |
| A highlight | `/read/<book>?h=<highlight id>` | `highlightHref`, :216 |
| A person's own book file | `/read?file=<hash>` (opens only in the browser that holds the file) | `continueHref`, `app/lib/books/reading-places.ts` :149 |
| A book's own page | `/media/book/<ref>` | `hrefOf`, `app/lib/letters/things.ts` :52 |
| A page in BROWSER | `/browser#see=<address>` | `browserHref`, `app/lib/seeing/address.ts` :83 |
| A lore page | `/lore/<ref>` | `LORE_PATH`, `app/lib/docs/rules.ts` :57 |
| A profile | `/profile/<name>` | `hrefOf`, :70 |
| A window: MUSIC, ARCADE, DESK, SEARCH, HISTORY, KINO | any page with `?music=1`, `?arcade=1`, `?desk=1`, `?search=1`, `?history=1`, `kino=1`: the window opens and **the word is then removed from the address** | the windows drawn once in `app/layout.tsx` |
| A phone screen | `/m/<place>` where one is built, otherwise the desktop address | `placeHref`, `app/lib/phone/destinations.ts` :83 |

**The one gate that already exists.** `isSiteAddress` (`app/lib/notifications/links.ts` :14-16): an address is taken
only if it is text of at most 300 characters, begins with a single `/`, and is not `//` or `/\`. In the file's own
words, "a row can't send anybody away from DEBASER_OS". `notificationHref` (:18-26) is the single place the bell,
DESK and the balloon ask where an alert opens. **Every new way in (a tapped notification, an app link, a `cmd open`
from another device, a shared-in link) should pass through this same gate, and no second one should be written.**

## 2. What has no address, or only a rough one

| Thing | Today | Consequence |
|---|---|---|
| A direct message or group conversation | `/comms` reads nothing from its address (checked: the page takes no query words) | An alert for a message cannot land on the conversation. The largest gap for pings |
| A MEDIA item (a video, an album, a film) | `/media?q=<title>`: a search for its title | A link, a letter or CARRY ON lands on a list, not the thing (`hrefOf`, :53-56) |
| A file in FILES | `/files` | The same |
| A song made in BEATBOX | `/beatbox` | The same |
| What the music bar is playing; a queue; a playlist | none | "Open what is playing over there" has nothing to name |
| A window, after it opened | the word is stripped | The address bar never says "MUSIC is open", so a copied link or the back key cannot bring it back |
| A room at a moment | the room, not the second | Fine: the room's own record carries the second |
| A live document | its page; not a place in it | Minor |
| A person's own book file on another device | the address works only where the file is | Needs the file to follow the account (a database change: SPEC question 8) |

## 3. The proposal

**One rule: every thing a person can be sent has one address, built in one place, that works on desktop and phone.**

| Step | What | Whose lane | Database |
|---|---|---|---|
| 1 | `/comms?thread=<id>`: the conversation opens (and on a phone, its own screen) | comms / frontend | none |
| 2 | One address per MEDIA item: `/media/item/<source>:<ref>` (or the existing item ref, whatever MEDIA already keys items by), opening the item's own panel | media | none |
| 3 | A file and a BEATBOX song get the same treatment: `/files?item=<id>`, `/beatbox?song=<id>` | frontend | none |
| 4 | Music: `/music/track/<ref>`, `/music/list/<id>` as real addresses that open the MUSIC window on that thing | frontend-audio | none |
| 5 | The four overlapping ways of naming a thing (letters' kinds, recommendations, history, forum anchors: `docs/android/INVENTORY.md` section 2) meet in **one function, "the address of this thing"**, which `hrefOf`, `notificationHref` and the rest call | whoever owns step 2 | none |
| 6 | A phone address for each, by the rule the phone layout already has: the same address answers on `/m` where a phone screen exists (`placeHref`) | the phone-layout session | none |

Steps 1 to 4 are small and independent; each is a follow-up card for the coordinator (SPEC section 9, item 6). None
needs the Android app, and each makes the desktop better too (a copied link that opens the thing).

## 4. What Android adds on top

- **App links.** A file on the site (`public/.well-known/assetlinks.json`, the phone-layout session's) tells Android
  that the app may open `https://debaser.site/...` links. The shell hands the path to the page as a `link` message
  (`docs/android/BRIDGE.md`); the page passes it through `isSiteAddress` and goes there. **No second address scheme**
  (no `debaser://`): one kind of link works in a browser, in the app, in a message and in a notification.
- **Which addresses the app claims.** All of `debaser.site` except what must stay in a browser: the sign-in return
  addresses, file downloads, and `/api/*`. A link the app cannot show well opens in Chrome instead.
- **Notifications.** A ping carries the row's address and nothing else about where to go.
- **Sharing out.** A share from the app sends the same `https://debaser.site/...` address, so the person receiving
  it needs no app.
- **Sharing in.** A shared link is never an address to go to; it is a thing to file (queue it, put it in a letter,
  open it in BROWSER). The page decides, after a key press.

## 5. Rules

1. An address never carries a secret, a session or anything private in its query words. A private room's `join`
   secret is the one existing exception, and it is the invitation itself.
2. An address that names a thing the reader may not see lands on the ordinary "not found or not yours" state, exactly
   as it does in a browser. The app adds no way round the database's own rules.
3. An address from outside (a link, a share, another device) is text from a stranger until it has passed the gate.
4. Addresses are for ever. A shape, once shared in messages and letters, keeps working: a new shape is added beside
   an old one, never in place of it.

## 6. Not verified

How MEDIA keys an item internally (the proposal in step 2 must use that key, not invent one): not opened by this
session. Whether every window's query word is listed in section 1 (six were found by search; `docs/android/INVENTORY.md`
section 6 counts about 15 windows, so some open only from a key and have no word at all). How Android's link checking
treats a site behind a Cloudflare tunnel that is sometimes off (the check happens at install and is retried):
UNVERIFIED.
