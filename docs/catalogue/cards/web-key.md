# REUSE CARD web-key: a WEB key on MEDIA's search box
2026-12-22, cloud lane WEB KEY. Scale: short. Need: "Yes, add WEB" (Luke, 2026-12-16).
## Already here
- `app/lib/seeing/search.ts`: BROWSER's engines. It only builds an engine's address and shows its results page; it never reads results. So the site had no search source of its own; Marginalia, Wiby and DuckDuckGo are on its list.
- `app/lib/web/safe-fetch.ts`, `public-address.ts` `judgeAddress`, `sanitise.ts`, `search/rate-limit.ts`, `net/visitor-address.ts`: the fetch, the address judge, plain text, the limits.
- `askToSee` + `browserHref` (kept pages' way into BROWSER), `card-parts.tsx` and the `.media-frame` CSS (the uniform card), `FeedbackKey`, `SearchChips` (takes extra chips), ORIGIN's way of living in the address.
## Outside
| Candidate | What it covers | Key / account | Fit | Verdict |
|---|---|---|---|---|
| Marginalia API (`api2.marginalia-search.com/search`) | the independent, text-heavy web | none; its manual prints the shared word `public` | JSON: url, title, description | **first** |
| Wiby (`wiby.me/json/?q=`) | the small, old web, a much smaller list | none | JSON; its About page offers it to developers | **fallback** |
| DuckDuckGo's plain results page | nearly everything | none | no JSON: reading the page is scraping (media.md: Luke's OK each time) | not without his word |
| Wikipedia's search API | one site | none | JSON | not web pages; left out |
| Brave, Google, Bing, Kagi | nearly everything | key or account | JSON | stopped: needs a key |
| SearXNG public instances | nearly everything | none | JSON mostly switched off, instances come and go | no |
## Recommendation
Reuse all of the above. Build only `search/sites.ts`, `search/sites-limit.ts`, `/api/web/sites` and the SITE card. New dependencies: none.
The risk, once: `public` is shared by everybody who uses it, so Marginalia can be busy; both sources are one-person projects and may go. Each is one entry in `SITE_SOURCES`.
## Questions for Luke
- Both sources know the smaller web, not all of it. For everything, either his OK to read DuckDuckGo's results page (scraping, may be refused) or a search key of his own.
## Catalogue
Not added here (the catalogue is written on SERVER): `marginalia-api`, `wiby-json`, integrated in `app/lib/web/search/sites.ts`.
