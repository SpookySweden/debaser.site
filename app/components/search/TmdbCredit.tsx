/**
 * TMDB's terms ask for its logo and this notice, in these words, wherever its details appear (Luke's OK for the logo,
 * 2026-11-05). The same words MEDIA's KINO rows carry (WebMediaRow.tsx); SEARCH has its own so it need not load those rows.
 */
export default function TmdbCredit() {
  return (
    <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-label text-ink-quiet" data-tmdb-credit>
      {/* eslint-disable-next-line @next/next/no-img-element -- TMDB's own mark from our assets route */}
      <img src="/assets/icons/tmdb.png" alt="TMDB" width={92} height={12} className="h-3 w-auto shrink-0" />
      <span>DETAILS FROM TMDB. THIS WEBSITE USES TMDB AND THE TMDB APIS BUT IS NOT ENDORSED, CERTIFIED, OR OTHERWISE APPROVED BY TMDB.</span>
    </p>
  );
}
