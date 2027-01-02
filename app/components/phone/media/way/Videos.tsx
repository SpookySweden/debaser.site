'use client';

import { useMemo, useState, useSyncExternalStore } from 'react';
import { getWebRepository } from '../../../../lib/web/repository';
import GoOn from './GoOn';
import { keptNow, keptOnServer, subscribeKept } from './kept';
import { Waiting } from './Kino';
import Row from './Row';
import { firstOf } from './Showing';
import { toWatch, type Watch } from './things';
import { askFilms, askVideos, useList } from './use-lists';
import { useHeld } from './use-held';
import { useSteady } from './use-steady';
import type { Play } from './WatchView';

type Sieve = 'all' | 'music' | 'short' | 'long';
const SIEVES: readonly { id: Sieve; label: string; fits: (thing: Watch) => boolean }[] = [
  { id: 'all', label: 'Everything', fits: () => true },
  { id: 'music', label: 'Music videos', fits: (thing) => thing.music === true },
  { id: 'short', label: 'Short', fits: (thing) => thing.minutes !== undefined && thing.minutes <= 10 },
  { id: 'long', label: 'Long', fits: (thing) => thing.minutes !== undefined && thing.minutes >= 40 },
];

/** The site's own saved videos, newest first: what stands there before anybody has searched. */
async function askSaved(places: readonly string[] | null, page: string | null) {
  const answer = await getWebRepository().listItems({ cursor: page, limit: 100 });
  const things = answer.items.filter((item) => item.kind === 'video' && item.embedUrl !== undefined && (places === null || places.includes(item.platform))).map(toWatch);
  return { things, next: answer.nextCursor, failed: null };
}

/**
 * YOUTUBE (with PeerTube in it) and ALL (films and series among the videos). YouTube has no list of its own to give: so it begins with what one watched there, more from
 * who made that, what the site has saved, and whole films that are free.
 */
export default function Videos({ which, today, play }: { which: 'youtube' | 'all'; today: number; play: Play }) {
  const [sieve, setSieve] = useHeld<Sieve>(`videos:${which}`, 'all');
  const { begun } = useSyncExternalStore(subscribeKept, keptNow, keptOnServer);
  // (Held still for the visit: the list must not change under the finger because something was watched.)
  const [maker] = useState(() => begun.find((each) => each.thing.kind === 'video' && each.thing.platform === 'youtube' && each.thing.maker !== undefined)?.thing.maker ?? null);
  const places = which === 'youtube' ? ['youtube', 'peertube'] : null;
  const saved = useList(`saved:${which}`, (page) => askSaved(places, page), true);
  const theirs = useList(which === 'youtube' && maker !== null ? `from:${maker}` : null, (page, signal) => askVideos(maker ?? '', ['youtube'], page, signal), true);
  const whole = useList(which === 'youtube' ? 'whole:youtube' : 'whole:archive', (page, signal) => askFilms('movies', '', page, signal, which === 'youtube' ? 'youtube' : 'archive'), true);
  const films = useList(which === 'all' ? 'kino:movies' : null, (page, signal) => askFilms('movies', '', page, signal), true);
  const shows = useList(which === 'all' ? 'kino:shows' : null, (page, signal) => askFilms('shows', '', page, signal), true);
  const { fits } = SIEVES.find((each) => each.id === sieve) ?? SIEVES[0];
  const mixed = useMemo(() => {
    const lists = [films.things, theirs.things, saved.things, shows.things, whole.things];
    const turns: Watch[] = [];
    for (let n = 0; lists.some((list) => n < list.length); n += 1) for (const list of lists) if (list[n] !== undefined) turns.push(list[n]);
    return [...new Map(turns.map((thing) => [thing.id, thing])).values()];
  }, [films.things, theirs.things, saved.things, shows.things, whole.things]);
  const busy = saved.busy || whole.busy || films.busy || shows.busy || theirs.busy;
  const all = useSteady(which, mixed, busy);
  const shown = all.filter(fits);

  return (
    <>
      <GoOn kinds={which === 'all' ? ['film', 'show', 'video'] : ['video']} today={today} play={play} />
      <p className="way-words way-slide" role="group" aria-label="Which videos">
        {SIEVES.map((each) => (
          <button key={each.id} type="button" aria-pressed={sieve === each.id} onClick={() => setSieve(each.id)} data-explain={each.id === 'music' ? 'Shows music videos only, told by their titles and who put them up.' : `Shows ${each.label.toLowerCase()} of these videos.`}>
            {each.label}
          </button>
        ))}
      </p>
      {all.length === 0 ? <Waiting busy={busy} failed={saved.failed ?? whole.failed} again={saved.again} tall /> : null}
      <ul className="way-list">
        {shown.map((thing, index) => (
          <Row key={thing.id} thing={thing} today={today} told={which === 'all' || thing.platform !== 'youtube'} first={index < 2} onPlay={() => play(firstOf(thing), shown)} />
        ))}
      </ul>
      {all.length > 0 && shown.length === 0 ? <p className="way-none">None of these yet. FIND, below, looks through all of YouTube.</p> : null}
      {saved.more !== null ? (
        <button type="button" className="way-key" onClick={saved.more} data-explain="Brings more of this list.">
          More
        </button>
      ) : null}
    </>
  );
}
