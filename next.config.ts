import { existsSync } from "node:fs";
import type { NextConfig } from "next";

/**
 * The art slots whose missing file used to be asked for anyway (a 404 on every guest's page, review fixes 2026-11-17).
 * The build looks on disk and tells the browser code which of these exist (`app/lib/ui/art/on-disk.ts`), so a slot
 * shows its text stand-in without asking, and the day Luke drops his drawing in, the next build shows it.
 */
const ART_WATCHED = [
  "/assets/profiles/avatar-default.png",
  // A member's project with no cover picture of its own (app/components/project-space/ProjectName.tsx).
  "/assets/projects/no-cover.png",
  // CYCLICAL OMEGA's cover (app/lib/projects/debaser.ts).
  "/assets/projects/cyclical-omega.png",
  "/assets/icons/google-retro.png",
  // BROWSER's lens key (`mark-lens`, app/components/seeing/SeeingLenses.tsx).
  "/assets/icons/lens.png",
  // UP NEXT's thumbs (`mark-thumb-up`, `mark-thumb-down`, app/components/UpNextCards.tsx).
  "/assets/icons/thumb-up.png",
  "/assets/icons/thumb-down.png",
  // What a MEDIA result is, where it has no picture (app/components/MediaKindMark.tsx).
  ...["video", "audio", "image", "text", "book", "film", "live", "signin", "other"].map((kind) => `/assets/media-kinds/${kind}.png`),
  // The keys' little marks, the sprites and the beat box's pictures (R1130-48): visitors' pages were asking for each.
  ...["tv", "canvas", "visualiser", "pen", "eraser", "undo", "save", "send", "up-wide", "globe", "speaker", "speaker-muted", "crown", "crown-filled", "add-queue"].map((name) => `/assets/icons/${name}.png`),
  // THE MARKS (R1202-12, step 2): the window keys' and the dock's drawings, built from pixel blocks until each lands (MARK_FILES in app/lib/ui/art/pixel-marks.ts, written out so no app code loads here; Temp/check-dock.cjs fails when they differ).
  ...["close", "fold", "fill", "restore", "detach", "screen", "unscreen"].map((name) => `/assets/marks/key-${name}.png`),
  ...["player", "media", "forum", "account", "modules", "comms", "users", "arcade", "files", "leaguebot", "cardbot", "search", "music", "queue", "history", "desk"].map((name) => `/assets/marks/dock-${name}.png`),
  ...["portal", "profile", "companion-book"].map((name) => `/assets/sprites/${name}.gif`),
  ...["record-light", "channel-1", "channel-2", "channel-3", "channel-4", "empty-bar"].map((name) => `/assets/beatbox/${name}.png`),
  // The phone's PhoneArtSlot pictures: the DESKTOP ONLY card, NOW PLAYING, one tile per HOME place (DESTINATIONS' keys, written out so no app code loads here; Temp/check-phone-art.cjs fails when they differ).
  "/assets/phone/desktop-only.png",
  "/assets/phone/now-playing.png",
  ...["home", "forum", "web", "comic", "read", "tagstation", "recommendations", "docs", "beatbox", "cytube", "animate", "leaguebot", "cardbot", "browser", "mymusic", "queue", "comms", "search", "desk", "files", "users", "arcade", "account", "settings"].map((key) => `/assets/phone/tile-${key}.png`),
];

const nextConfig: NextConfig = {
  env: {
    ART_ON_DISK: ART_WATCHED.filter((path) => existsSync(`.${path}`)).join(","),
    ART_NOT_ON_DISK: ART_WATCHED.filter((path) => !existsSync(`.${path}`)).join(","),
    // Read by /api/version, so `npm run deploy-status` can tell which commit debaser.site is running (SPEC-self-hosting.md).
    DEBASER_BUILD_COMMIT: process.env.DEBASER_BUILD_COMMIT ?? process.env.VERCEL_GIT_COMMIT_SHA ?? "",
    DEBASER_HOST: process.env.DEBASER_HOST ?? (process.env.VERCEL ? "vercel" : "local"),
  },

  /** THE WEB IN DEPTH is to be the same web in every browser: why one file is built with a step of its own is said in the step. */
  turbopack: {
    rules: { "block-fields.ts": { loaders: ["./scripts/web-kernel/same-power.cjs"], as: "*.js" } },
  },

  /**
   * Hand-drawn artwork lives in the project `assets/` folder (never in
   * `public/`) and is streamed by `app/assets/[...path]/route.ts`. The route
   * reads its files with `fs` at request time, so the deployment trace has to
   * be told to ship the folder with it.
   */
  outputFileTracingIncludes: {
    "/assets/[...path]": ["./assets/**/*"],
  },

  /**
   * Uploaded profile pictures go to Supabase Storage once profiles live there,
   * and `next/image` has to be told which hosts it may fetch from. The path is
   * narrowed to the public object route, so the optimiser is not pointed at the
   * rest of the project's API.
   */
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '*.supabase.co',
        pathname: '/storage/v1/object/public/**',
      },
      // The self-hosted Supabase on Luke's PC, through the Cloudflare tunnel (SPEC-self-hosting.md).
      {
        protocol: 'https',
        hostname: 'api.debaser.site',
        pathname: '/storage/v1/object/public/**',
      },
    ],
  },

  /**
   * The search page was WEB at /web, then ARCHIVE at /archive, and is MEDIA at /media (Luke, 2026-11-04). Every old
   * address still lands on it: bookmarks, shared searches (the query comes along, so `/web?q=x` opens `/media?q=x`), and
   * the music bar's "where this came from" saved in a browser before the move. Permanent, so browsers
   * and search engines learn the new address. The page's API routes stay at /api/web/*.
   *
   * The catalogue was MEDIA at /media and is FILES at /files. Its old addresses always named a section, a category or a
   * tag (`kind`, `cat`, `tag`, which the search page does not use), so those go to /files; a bare /media is the search page.
   *
   * The page for watching together was CYTUBE at /cytube and is STREAM at /stream (Luke, 2026-11-04); `?tab=` comes along.
   */
  async redirects() {
    return [
      // HTTPS ONLY (R1219-01): a visitor on plain http://debaser.site lands on the same page at https (browsers offer
      // crypto.randomUUID, the clipboard and service workers only on https, and a sign-in on http travels unprotected as far as
      // Cloudflare). The tunnel's last hop is ALWAYS http, so the visitor's own scheme is read from the one header that
      // carries it: Cloudflare's `cf-visitor`, which holds exactly {"scheme":"http"} or {"scheme":"https"}. The header must
      // be there AND say http AND the host be the live one; no header (local servers, checks, machines), https, or any other
      // host means no redirect, so nothing can loop. Never decide on x-forwarded-proto (Next fills in "http" itself). Header
      // values are matched whole, so "http" never matches "https". Temporary (307), no HSTS: easy to undo. /api/* (machines
      // call it) and /_next/* are left alone. Path and query come along.
      {
        source: '/:path((?!api(?:/|$)|_next(?:/|$)).*)',
        has: [{ type: 'host' as const, value: 'debaser\\.site' }, { type: 'header' as const, key: 'cf-visitor', value: '\\{"scheme":"http"\\}' }],
        destination: 'https://debaser.site/:path',
        permanent: false,
      },
      // The site lives at debaser.site on Luke's PC since 2026-11-18 (SPEC-self-hosting.md); the Vercel copy is kept as the
      // way back and sends its visitors on, path and query included. Temporary (307), so browsers don't remember it and
      // going back to Vercel stays possible. Matches only the production address, so Vercel's preview addresses still work.
      { source: '/:path*', has: [{ type: 'host' as const, value: 'debaser-site.vercel.app' }], destination: 'https://debaser.site/:path*', permanent: false },
      { source: '/web', destination: '/media', permanent: true },
      { source: '/archive', destination: '/media', permanent: true },
      // DISCOVER was TAG STATION until 2026-11-05 (SPEC-discover.md). A shared search keeps its address's query.
      { source: '/tag-station', destination: '/discover', permanent: true },
      { source: '/cytube', destination: '/stream', permanent: true },
      ...['kind', 'cat', 'tag'].map((key) => ({ source: '/media', has: [{ type: 'query' as const, key }], destination: '/files', permanent: true })),
    ];
  },

  /**
   * REMOTE's slowest way, THROUGH THE SITE (SPEC-screens.md, "Away from home with no setup"; Luke, 2026-11-28: "Build,
   * capped, 20 GB (Recommended)"). The browser opens ONE websocket on the site's own address, and the site's program
   * only passes it along to a gateway on the same PC (`scripts/host/screens-site-gateway.cjs`, 127.0.0.1 only). That
   * is why no tunnel rule is needed: the tunnel already carries the site's address.
   *
   * HIDDEN (2026-11-28): no page asks for this address, and the gateway is not kept running. When it does run (inside
   * a check or a measurement) it gives nothing to anyone without a pass: the owner's, from `/api/screens/site-way`,
   * good for a minute and once; or, as the measuring gate, that run's one-time words. With no gateway running, this
   * address answers with an error and nothing else.
   *
   * Not on the Vercel copy: there is no gateway there to pass anything to.
   */
  async rewrites() {
    if (process.env.VERCEL) return [];
    return [{ source: '/api/screens/site-socket', destination: 'http://127.0.0.1:8481/api/screens/site-socket' }];
  },

  // ANIMATE's SHARE LINK pages (SPEC-pixel-mode.md): the link's secret is in the address, so no search engine lists it and no cache keeps it.
  async headers() {
    return [{ source: '/animate/share/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }, { key: 'Cache-Control', value: 'private, no-store' }] }];
  },
};

export default nextConfig;
