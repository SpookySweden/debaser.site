# MEDIA picks (Luke, 2026-11-04)

## What Luke asked for
- The MEDIA page never shows an empty list when nobody has searched; an algorithm sorts and recommends.
- Claude tags the media in batches.
- An option to bring in someone's YouTube, if they link Google.
- An IMDB key, above and centred over the SOURCE choices, that filters to KINO. The CYTUBE tab is now STREAM.

## Luke's answers
- Model: Claude Haiku 5.5 through the Message Batches API.
- YouTube: Google's API offers no real home page, so it's subscriptions and likes, opt-in.
- Database: one new table, `web_item_tags`, OK'd. Nothing existing is altered.

## How it behaves
- **Before searching, SOURCE ALL, BEST MATCH:** the saved items, ordered for the reader (`lib/web/recommend.ts`), under
  PICKED FOR YOU. DATE and POPULAR keep their own order.
- **Before searching, nothing saved under the filters** (KINO, or a TYPE with no rows): the page asks live sources about a
  word it chooses (the reader's strongest word, then a list per kind; KINO's are genres), leaving the box and address
  alone. Only when every word finds nothing does it say NOTHING TO SHOW HERE YET.
- **The order:** words the reader has opened, then creators, then a little for platform; freshness halves every 30 days;
  a daily jitter so the list changes by day but not within one. Repeats from one site or creator are marked down. Rows
  are ordered a page at a time, so LOAD MORE never moves what is on screen.
- **Tastes** are counts in that browser's storage (`taste-store.ts`), so they do not follow a person between devices. The
  opens saved on the server (`web_requests`) can't be read back per person, and that would need another database change.
- **Claude's words** only ever order a list on this page. They are never shown here (TAG STATION shows them, Luke's exception of
  2026-11-05: SPEC-tag-station.md). A job runs every three hours (`/api/web/tag`, cron `web-tag`), collecting the last batch and
  sending new items, one batch out at a time: up to 500 saved items since 2026-11-05, plus up to 500 search results anyone saw,
  and it stops at a limit (SPEC-tag-station.md: $60, raised to $75 by Luke on 2026-11-30, "Raise the limit, Haiku tags"). An item that fails three times stops being sent.
- **YouTube:** `[ LINK YOUTUBE ]` asks Google for read-only access. Up to 6 uploads and likes show under YOUR YOUTUBE and
  teach that visit's order. The token is used for one request from the person's own browser, and stored by neither us
  nor the server; the answer is kept in their browser for a week.
  Widened 2026-11-13 (Luke: "takes into account what would be shown on your youtube homepage"; the honest limit: Google
  has no home feed, and the real one needs YouTube cookies the site never holds). It reads 50 subscribed channels (the
  first 25's newest uploads), 50 likes, playlist names and the channels' topics. The channels and topics teach
  PICKED FOR YOU (topics are its first searches), and under BEST MATCH a site's rows by those channels lead its page.
  The shelf shows 6, then `[ MORE FROM YOUR YOUTUBE ]`; `[ REFRESH ]` asks Google again. The channels and topics are
  also kept on the account (`user_youtube_taste`, owner only, Luke's OK 2026-11-13): UNLINK deletes the row, and the
  hourly MEDIA fetch deletes rows not refreshed for 30 days. Still switched off until Luke's Google steps are done
  (`docs/youtube-link-setup.md`).

## What the tagging costs (Luke's cost plan, 2026-11-05)
Prices from the Claude API notes: Haiku 5.5 is $0.10 in, $0.50 out per million tokens, half that in a batch.
- **Stripped input:** already so. Only the title, creator, tags and a description cut to 600 characters go out. We never
  fetch or parse HTML pages for this (CLAUDE.md), so no BeautifulSoup or Playwright step.
- **Batches at half price:** already so.
- **Haiku unless a real job needs more:** already so. Nothing here needs Sonnet, so no second layer until a job does.
- **Prompt caching: left out on purpose.** Haiku 5.5 only caches a shared prompt of 512 tokens or more, and ours is about
  100, so a cache marker would do nothing. Padding it to qualify saves a fraction of a cent a batch, and hits in a batch
  are best-effort. Look again if the shared prompt ever passes 512 tokens.
- **Measured, not guessed:** each run's answer has `inputTokens` and `outputTokens` for the batch it collected.
- **The ceiling:** at most 1,000 items every three hours, and nothing past $75 in all since 2026-11-30 (was $60; SPEC-tag-station.md).

## The IMDB key in STREAM (Luke, 2026-11-05)
The room's queue search has the same `[ IMDB ]` key, centred above SOURCE. It lists TMDB's films and shows with their
posters and details. A room cannot play these, so a title has `[ FIND TO PLAY ]`, which searches its name among what a
room can play, rather than an ADD. Each viewer's own search: nothing is shown to the room or saved.

## Luke's steps (Claude can't do these; they involve his keys)
1. **Claude key:** Vercel, Project Settings, Environment Variables, `ANTHROPIC_API_KEY`, Production. Use a newly made key,
   then redeploy. Without it the job does nothing and the page sorts on the platforms' own tags.
2. **YouTube:** in Google Cloud, enable YouTube Data API v3 and add the `youtube.readonly` scope to the consent screen. In
   Supabase, enable manual linking under Authentication, so email accounts can link Google. Then add
   `NEXT_PUBLIC_GOOGLE_VIDEOS_LINK=on` to `.env.production`. Until Google verifies the app (listed at about 10 business days),
   people see an unverified-app warning and the project is capped at 100 new users, a cap Google does not reset.

## Out of scope
A real YouTube home page (Google offers none, and session cookies would give the server full account access). Tastes that
follow a person between devices.
