'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { PLATE_LARGE, PLATE_LINK, PLATE_MAIN } from '../lib/ui/controls';
import { explain, NOTE } from '../lib/ui/explain';
import { closeFloatingIfMine, floatingState, placeOf, playFloating, type RoomSource } from '../lib/ui/floating-player';
import { LINK_TITLE_MAX } from '../lib/watch/link-limits';
import { youtubeWatchUrl } from '../lib/watch/links';
import type { WatchLink } from '../lib/watch/types';
import { embedWithPlace, timeSourceOf } from '../lib/web/embed-time';
import { freeServiceUrl } from '../lib/web/free-services';
import { freeCopyEmbed, type FreeCopy, type KinoSources, type KinoTitle, type WatchOffer } from '../lib/web/kino';
import { askKinoSources, type KinoWatch } from '../lib/web/kino-sources-client';
import { officialEmbedUrl, WEB_EMBED_SANDBOX } from '../lib/web/official-embed';
import { startingEmbed } from '../lib/web/row-addresses';
import PlayerBox, { PipKey, usePlayingHere } from './PlayerBox';
import { FallbackEmbedKeys, VidSrcKey, useVidsrcAvailable } from './VidSrcKeys';
import { FALLBACK_EMBED_SOURCES } from '../lib/web/embed-sources';
import { SUBTITLE_CHOICES, vidlinkFirst } from '../lib/web/embed-language';
import { languageName } from '../lib/web/language';
import { useLanguagePrefs } from '../lib/web/use-language-prefs';

/**
 * A title's `[ WATCH ]` list (SPEC-kino-sources.md, Luke 2026-11-06): one key that opens every way to watch it. Friends' servers
 * holding its TMDB number (their lines come from `WebMediaRow`), free copies played from the platform's own player, and the
 * services that have it free in the viewer's country, by name, with JustWatch's credit (TMDB's rule, while those names show).
 */

/** This title's sources, once read. `null`: none yet, or none could be read: the row is as it always was. */
export function useKinoSources(title: KinoTitle | null): KinoWatch | null {
  const [sources, setSources] = useState<KinoWatch | null>(null);
  const type = title?.type;
  const tmdbId = title?.tmdbId;
  useEffect(() => {
    if (type === undefined || tmdbId === undefined) return;
    let current = true;
    void askKinoSources({ type, tmdbId }).then((answer) => {
      if (current) setSources(answer);
    });
    return () => {
      current = false;
    };
  }, [type, tmdbId]);
  return sources;
}

const freeCopyPlayId = (copy: FreeCopy) => `kino-free:${copy.platform}:${copy.id}`;

const SITE_NAMES: Readonly<Record<FreeCopy['platform'], string>> = { internet_archive: 'ARCHIVE', youtube: 'YOUTUBE' };

/** A film's length as it's read aloud and at a glance: `1H 40M`, or `45M`. */
function filmLength(seconds: number): string {
  const minutes = Math.round(seconds / 60);
  const hours = Math.floor(minutes / 60);
  return hours > 0 ? `${hours}H ${minutes % 60}M` : `${minutes}M`;
}

/**
 * What's playing moves to the top of the list: its line straight under the WATCH key, then its video, then the other copies. So
 * pressing a copy far down a long list doesn't leave CLOSE and the key above the top of the screen when the page goes to the video.
 */
export const WATCH_PLAYING_LINE = '-order-2';
export const WATCH_PLAYER_BOX = '-order-1';

/**
 * One free copy to choose: what it is, then PLAY, or CLOSE and PIP while it plays, in the site's one floating player. With the
 * list shut a playing video's box goes, and the video floats on over the site.
 */
function FreeCopyKeys({ copy, title, audio, open, only }: { copy: FreeCopy; title: string; audio: string | null; open: boolean; only: boolean }) {
  const playId = freeCopyPlayId(copy);
  const playing = usePlayingHere(playId);
  const embed = officialEmbedUrl(freeCopyEmbed(copy));
  if (embed === null || !open) return null;
  const site = SITE_NAMES[copy.platform];
  // Plain text from the platform. What the key is read as has to tell the copies apart too.
  const facts = [copy.label, copy.seconds === undefined ? undefined : filmLength(copy.seconds)].filter((fact) => fact !== undefined).join(' · ');

  const start = () => {
    const timeFrom = timeSourceOf(copy.platform);
    playFloating({
      id: playId,
      title,
      shape: 'video',
      // How it plays in a room: PLAY opens it in your own room, as a MEDIA video does (SPEC-rooms-perpetual.md, list 3).
      room: freeCopyRoomSource(copy, embed, title),
      player: {
        kind: 'frame',
        src: embedWithPlace(startingEmbed(embed, copy.platform, audio), timeFrom, placeOf(playId), window.location.origin),
        frameTitle: `${site} player: ${title}`,
        // YouTube's player refuses to start without knowing the site's address (WebStream.tsx `embedReferrer`).
        referrerPolicy: copy.platform === 'youtube' ? 'strict-origin' : 'no-referrer',
        sandbox: WEB_EMBED_SANDBOX,
        allow: 'autoplay; fullscreen',
        allowFullScreen: true,
        timeFrom,
      },
    });
  };

  return (
    <>
      <div className={`flex flex-wrap items-center gap-2 ${playing ? WATCH_PLAYING_LINE : ''}`} data-free-copy={copy.platform}>
        {playing ? (
          <button type="button" onClick={() => closeFloatingIfMine(playId)} aria-label={`Close the player for "${title}"`} className={`${PLATE_LARGE} min-h-tap`} {...explain('Stops this and closes its player.', 'Press the FREE ON key again to watch from the start.')}>
            [ ■ CLOSE ]
          </button>
        ) : (
          <button type="button" onClick={start} aria-label={`Play "${title}" free on ${site}${facts ? `: ${facts}` : ''}`} className={`${only ? PLATE_MAIN : PLATE_LARGE} min-h-tap`} {...explain(`Plays a free copy of this from ${site}, in its own player here.`, 'A copy that is free to watch, found for this title.')}>
            {`[ ▶ FREE ON ${site} ]`}
          </button>
        )}
        {facts ? <span className="text-label text-ink wrap-anywhere">{facts}</span> : null}
        {copy.publicDomain ? <span className="text-label font-bold text-ink">PUBLIC DOMAIN</span> : null}
        {playing ? <PipKey id={playId} title={title} /> : null}
      </div>
      {playing ? <PlayerBox id={playId} title={title} className={`${WATCH_PLAYER_BOX} aspect-video w-full border border-ink-plate bg-paper`} /> : null}
    </>
  );
}

/**
 * A free copy as a room plays it: YouTube by its own player (the room drives it), the Internet Archive by its embed, as
 * MEDIA's rows of those platforms are (`watchLinkForItem`). It starts from the top in the room.
 */
export function freeCopyRoomSource(copy: Pick<FreeCopy, 'platform' | 'id'>, embed: string, title: string): RoomSource {
  const name = title.replace(/\s+/g, ' ').trim().slice(0, LINK_TITLE_MAX).trim() || SITE_NAMES[copy.platform];
  const link: WatchLink = copy.platform === 'youtube' ? { url: youtubeWatchUrl(copy.id), kind: 'youtube', title: name } : { url: embed, kind: 'embed', title: name };
  return { link };
}

/** A service that has the title free: its own search for the title where that's been tried, or just its name. */
function FreeService({ name, kind, title }: { name: string; kind: string; title: string }) {
  const search = freeServiceUrl(name, title);
  const shown = name.toUpperCase();
  return (
    <div className="flex flex-wrap items-center gap-2" data-free-service={kind}>
      {search === null ? (
        <span className="text-prose font-bold text-ink wrap-anywhere">{shown}</span>
      ) : (
        <a href={search} target="_blank" rel="noopener noreferrer" className={`${PLATE_LINK} min-h-tap`} aria-label={`Look for "${title}" on ${name} (opens a new tab)`} {...explain(`Looks for this title on ${name}, a free service that has it.`, 'From the list of free services TMDB gives, credited to JustWatch.', NOTE.leaves)}>
          {`[ ${shown} ↗ ]`}
        </a>
      )}
      <span className="text-label text-ink">{kind}</span>
    </div>
  );
}

const offeredServices = (watch: WatchOffer | null | undefined): { name: string; kind: string }[] => [
  ...(watch?.free ?? []).map((name) => ({ name, kind: 'FREE' })),
  ...(watch?.ads ?? []).map((name) => ({ name, kind: 'FREE WITH ADS' })),
];

/** How many ways these sources offer, beyond the title's servers (VidSrc counted separately by the caller). */
export function watchCount(sources: KinoSources | null): number {
  return (sources?.free.length ?? 0) + offeredServices(sources?.watch).length;
}

/**
 * The WATCH key and, open, every way to watch the title, best first (Luke, 2026-12-25: "all sources should be listed as options, ideally
 * with the highest quality at the top, and my jellyfin always at top if its available"): his server, VidSrc (1080 lines), free copies,
 * free services. `serversLast`: no server holds the episode picked, so what can play it goes above them. Shut until asked
 * for. Opening pushes the rest of the row down, a bend of "reveals take their space": keeping room for every line would leave a
 * hole in every row with the list shut. The key itself never moves. Shut, a playing video's box goes and it floats, whichever
 * kind of copy it is; back on the page with one playing, the list is open. `notice` shows open or shut: what a server just said.
 */
/**
 * `beside` (Luke's list, 2026-11-14, M7 and M11): the row's other keys, on the WATCH key's own line after it, so the way to
 * pick a source comes first and the card is a line shorter. With no ways to watch they still draw, on a line of their own.
 */
export function WatchList({ sources, title, audio, servers, serverCount = 0, serversLast = false, startOpen = false, notice, beside, vidsrc }: { sources: KinoSources | null; title: string; audio: string | null; servers?: ReactNode; serverCount?: number; serversLast?: boolean; startOpen?: boolean; notice?: ReactNode; beside?: ReactNode; vidsrc?: { kinoTitle: KinoTitle; season?: number; episode?: number } }) {
  const [open, setOpen] = useState(startOpen);
  const copies = sources?.free ?? [];
  // Sources arrive after the row is drawn, so a free copy still playing from before is only known now. Looked at once, the moment
  // the copies arrive: after that the key alone opens and shuts the list.
  const [looked, setLooked] = useState(false);
  if (!looked && copies.length > 0) {
    setLooked(true);
    if (copies.some((copy) => floatingState().entry?.id === freeCopyPlayId(copy))) setOpen(true);
  }
  const services = offeredServices(sources?.watch);
  const [language, setLanguage] = useLanguagePrefs();
  const vidsrcState = useVidsrcAvailable(vidsrc?.kinoTitle ?? null);
  const vidsrcCount = vidsrcState === 'available' ? 1 : 0;
  const fallbackCount = vidsrc ? FALLBACK_EMBED_SOURCES.length : 0;
  // Every way listed counts, and VidSrc only once it has said it has the title, so the number is never more than there is.
  // Fallback sources are always listed (no availability check) so there is always something to try.
  const total = serverCount + copies.length + services.length + vidsrcCount + fallbackCount;
  const none = vidsrc && vidsrcState === 'unavailable' && fallbackCount === 0 ? <p className="text-title font-bold text-ink">NO SERVER HAS THIS.</p> : null;
  // VidLink moves above VidSrc when English subtitles are wanted (embed-language.ts); the rest keep their order.
  const first = vidlinkFirst(language, audio) ? FALLBACK_EMBED_SOURCES.filter((source) => source.id === 'vidlink') : [];
  const rest = FALLBACK_EMBED_SOURCES.filter((source) => !first.includes(source));
  if (total === 0) return beside || none ? <div className="mt-2 flex flex-wrap items-center gap-2">{none}{beside}</div> : null;
  return (
    <div className="mt-2 flex flex-col items-start gap-2" data-watch>
      <div className="order-first flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={`Watch "${title}": ${total} ${total === 1 ? 'way' : 'ways'}`} {...explain(open ? 'Folds the ways to watch away.' : 'Folds open every way to watch this: friends\' servers that have it, free copies, free services, and streaming sources.', 'The number is how many ways there are.')} className={`${PLATE_LARGE} min-h-tap`}>
          {`[ WATCH · ${total} ${open ? '▴' : '▾'} ]`}
        </button>
        {beside}
      </div>
      {notice ? <div className="-order-3">{notice}</div> : null}
      {open && !serversLast ? servers : null}
      {open && vidsrc ? (
        <label className="flex flex-wrap items-center gap-2 text-label font-bold text-ink" data-kino-subtitles {...explain('The subtitle language VidSrc starts in, here and on the next episode.', 'In VidLink and NontonGo, pick subtitles inside their player.', 'Kept in this browser.')}>
          SUBTITLES
          <select value={language.subtitle ?? ''} onChange={(event) => setLanguage({ subtitle: event.target.value || null })} className="min-h-tap border border-ink-plate bg-paper px-1 font-bold">
            <option value="">NOT SET</option>
            {SUBTITLE_CHOICES.map((choice) => (
              <option key={choice.code} value={choice.code}>
                {choice.name}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      {open && vidsrc ? (
        <p className="text-label text-ink" data-kino-languages>
          {`${audio ? `MADE IN ${languageName(audio).toUpperCase()}. ` : ''}NO SOURCE SAYS WHICH DUBS OR SUBTITLES IT HAS FOR THIS TITLE, AND NONE CAN BE ASKED FOR A SOUND LANGUAGE.`}
        </p>
      ) : null}
      {vidsrc && first.length > 0 ? (
        <FallbackEmbedKeys sources={first} kinoTitle={vidsrc.kinoTitle} title={title} season={vidsrc.season} episode={vidsrc.episode} open={open} only={total === 1} />
      ) : null}
      {vidsrcState === 'available' && vidsrc ? (
        <VidSrcKey kinoTitle={vidsrc.kinoTitle} title={title} season={vidsrc.season} episode={vidsrc.episode} open={open} only={total === 1} />
      ) : null}
      {vidsrc && fallbackCount > 0 ? (
        <FallbackEmbedKeys sources={rest} kinoTitle={vidsrc.kinoTitle} title={title} season={vidsrc.season} episode={vidsrc.episode} open={open} only={total === 1} />
      ) : null}
      {open && serversLast ? servers : null}
      {copies.map((copy) => (
        <FreeCopyKeys key={`${copy.platform}:${copy.id}`} copy={copy} title={title} audio={audio} open={open} only={total === 1} />
      ))}
      {open ? services.map((service) => <FreeService key={service.name} name={service.name} kind={service.kind} title={title} />) : null}
      {open && services.length > 0 ? (
        <p className="text-label text-ink-quiet" data-justwatch-credit>
          LISTINGS FROM JUSTWATCH
        </p>
      ) : null}
    </div>
  );
}
