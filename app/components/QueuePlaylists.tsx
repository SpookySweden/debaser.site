'use client';

import Link from 'next/link';
import { useMemo, useState, useSyncExternalStore, type ReactNode } from 'react';
import type { ItemAlt, Playlist, PlaylistItem } from '../lib/audio/library';
import { pickVersion, versionLink } from '../lib/playlists/import-draft';
import { openImport } from '../lib/playlists/import-window';
import { rememberVersions, subscribeToVersions, versionsState, wontPlay } from '../lib/playlists/play-versions';
import { matchWhy, versionDetails, versionKeys, versionWords, versionsRow } from '../lib/playlists/versions-view';
import { playInMainRoom } from '../lib/watch/main-room-play';
import { webTrackNow } from '../lib/web/web-track-lookup';
import { useCatalogue } from '../lib/media/catalogue';
import { PLATE, PLATE_LINK, PLATE_PRESSED } from '../lib/ui/controls';
import { FILE_ITEM, listThings } from '../lib/watch/music-rooms';
import { queueRefusal } from '../lib/watch/links';
import { NO_ROOM_YET, addToMyQueue } from '../lib/watch/my-queue';
import { ownRoomState, subscribeToOwnRoom } from '../lib/watch/own-room-client';
import { soloRefusal } from '../lib/watch/own-screen';
import { isTrustedPicture } from '../lib/watch/pictures';
import { currentEntry, upcoming } from '../lib/watch/rules';
import { isSongLink } from '../lib/watch/songs';
import { useWatchRoom } from '../lib/watch/use-watch-room';
import { useAuth } from './AuthProvider';
import ConfirmKey from './ConfirmKey';
import { useMusicLibrary } from './MusicLibraryProvider';
import { useMusicPlayer } from './MusicPlayerProvider';
import { KeptMark } from './KeepOfflineKey';
import { youtubeThingOf } from '../lib/offline/keep-play';
import { NOTE, explain } from '../lib/ui/explain';

/**
 * PLAYLISTS, the queue window's middle tab (SPEC-rooms-queues.md, phase 4; Luke's answers 3A and 9A): your saved
 * queues. A playlist holds songs, videos and the site's own files in order, each kept whole as a link, never a copy.
 *
 * - `[ ▶ PLAY ]` makes the playlist your queue and starts its first thing (a second press when something is already
 *   waiting, because it replaces it). Not offered inside a live room, where the queue is not only yours. Your own private
 *   room open is not one: PLAY is there, its first thing starts in the room, and the words say YOUR ROOM'S QUEUE.
 * - `[ + QUEUE ]` adds it to the end of the queue you are on: your own, or the live room's by the crown rule.
 * - A name opens the list: every item, each with `[ × ]` to take it out. It asks first (Luke, 2026-11-29).
 *
 * Making one is SAVE AS PLAYLIST under any queue (the QUEUE tab), or the PLAYLIST key on a song or a MEDIA row. Naming,
 * and deleting a whole playlist, are in MY MUSIC.
 *
 * On a profile (ProfilePlaylists.tsx, SPEC-downloads-playlists.md part 1) it is drawn two more ways: `lists` hands it
 * someone else's PUBLIC playlists, shown the same but read-only (no `[ × ]`; signed out, they open but PLAY and QUEUE
 * ask you to log in), and `rowKeys` puts the owner's PUBLIC / PRIVATE switch on each row. Without either it is the
 * queue window's tab exactly as it was.
 *
 * `only` (a playlist id; the MEDIA window's YOURS > PLAYLISTS, R1205-10 stage 4) draws that one playlist of yours, already open,
 * with its own PLAY, + QUEUE and `[ × ]`.
 *
 * An imported song (R1206-06 push 2, SPEC-playlist-versions.md) shows `MATCH 95%` and `[ VERSIONS (4) ]`, which folds
 * open under its row the other versions SAVE kept, best first, each with `[ ▶ TRY ]` (plays it now in your room; the
 * queue is left as it is) and, for the owner, `[ USE THIS ]` (it becomes the one the playlist plays). PLAY and QUEUE
 * remember the versions for this visit, so a pick that won't play is replaced by the next best (`play-versions.ts`);
 * the owner then sees WON'T PLAY with `[ FIND ANOTHER ]` on that song. Reading or folding the versions plays nothing.
 */
export default function QueuePlaylists({ lists, rowKeys, only }: { lists?: Playlist[]; rowKeys?: (list: Playlist) => ReactNode; only?: string } = {}) {
  const { user } = useAuth();
  const library = useMusicLibrary();
  const player = useMusicPlayer();
  const catalogue = useCatalogue();
  const own = useSyncExternalStore(subscribeToOwnRoom, ownRoomState, ownRoomState);
  const ownRead = useWatchRoom(own.roomId, { follow: false }).read;
  const [open, setOpen] = useState<string | null>(only ?? null);
  const [armed, setArmed] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState<{ list: string; words: string } | null>(null);
  /** The song whose VERSIONS are open (`list id` + `track id`): one at a time. */
  const [versionsOpen, setVersionsOpen] = useState<string | null>(null);
  // A pick that wouldn't play this visit marks its row (the owner's WON'T PLAY).
  useSyncExternalStore(subscribeToVersions, versionsState, versionsState);

  const shelf = player.queue;
  const byId = useMemo(() => new Map(shelf.map((track) => [track.id, track])), [shelf]);
  const fileTitles = useMemo(() => new Map(catalogue.items.map((item) => [item.id, item.title])), [catalogue.items]);
  const trackById = (id: string) => byId.get(id) ?? webTrackNow(id) ?? undefined;
  /**
   * Your own private room open (its window binds it to the bar, and you host it): the queue is still only yours, so the shelf
   * is as it is with the room shut, PLAY too, and its words name your room. A live room keeps the live room's words: somebody
   * else's, or yours once it is live (GO LIVE) or somebody else holds a crown in it.
   */
  const bound = player.room;
  const inOwnRoom =
    bound !== null && bound.hosting && bound.roomId === own.roomId && ownRead !== undefined && ownRead !== null && !ownRead.room.isPublic && ownRead.crowns.every((crown) => crown.userId === own.hostId);
  const inLiveRoom = bound !== null && !inOwnRoom;
  const yourQueue = inOwnRoom ? "YOUR ROOM'S QUEUE" : 'YOUR QUEUE';
  const waitingAtHome = ownRead === undefined || ownRead === null ? 0 : upcoming(ownRead.queue).length;

  const theirs = lists !== undefined;
  const shownLists = lists ?? (only === undefined ? library.playlists : library.playlists.filter((list) => list.id === only));
  const canPlay = user !== null;

  if (!theirs && (user === null || !library.canWrite)) {
    return (
      <p className="p-3 text-label font-bold text-ink" data-queue-playlists="signed-out">
        <Link href="/account" className={PLATE_LINK} {...explain('Goes to the account page to log in or make an account.', 'Playlists are kept on your account.')}>
          [ LOG IN ]
        </Link>{' '}
        TO KEEP PLAYLISTS
      </p>
    );
  }
  const userId = user?.id ?? '';

  /** A song is marked with a note, as the queue marks it; a file by its title in FILES. */
  const titleOf = (item: PlaylistItem): string => {
    if (item.link !== undefined) return item.link.kind === 'audio' ? `♪ ${item.link.title}` : item.link.kind === 'picture' ? `▣ ${isTrustedPicture(item.link.url) ? '' : 'OUTSIDE :: '}${item.link.title}` : item.link.title;
    if (item.trackId.startsWith(FILE_ITEM)) return fileTitles.get(item.trackId.slice(FILE_ITEM.length)) ?? 'A FILE NO LONGER HELD';
    const track = trackById(item.trackId);
    return track === undefined ? 'A SONG NO LONGER HELD' : `♪ ${track.title}`;
  };

  async function queue(list: Playlist, replace: boolean) {
    setArmed(null);
    setBusy(true);
    setSaid(null);
    const say = (words: string) => setSaid({ list: list.id, words });
    try {
      // Its imported songs' other versions, for the fallback: this visit only, nothing saved.
      rememberVersions(list.items);
      const all = listThings(list.items, trackById);
      // An address no queue takes is left out and said, so what is queued is what the room shows (R1206-11).
      const refusals = all.flatMap((thing) => (thing.link === undefined ? [] : (queueRefusal(thing.link) ?? [])));
      const things = all.filter((thing) => thing.link === undefined || queueRefusal(thing.link) === null);
      const refusedWords = refusals.length > 0 ? ` ${refusals.length} CAN'T BE QUEUED: ${refusals[0]}.` : '';
      if (things.length === 0) {
        say(`NOTHING IN THAT PLAYLIST PLAYS HERE.${refusedWords}`);
        return;
      }
      if (inLiveRoom) {
        // The live room's queue, by its own rule: with a crown straight in, otherwise onto your list there.
        let queued = 0;
        let listed = 0;
        for (const thing of things) {
          const result = await addToMyQueue(thing.link !== undefined ? { title: thing.link.title, link: thing.link } : { title: fileTitles.get(thing.mediaItemId) ?? '', mediaItemId: thing.mediaItemId }, userId);
          if (result.as === 'queued') queued += 1;
          else listed += 1;
        }
        say(`${listed === 0 ? `${queued} ADDED TO THE LIVE ROOM'S QUEUE.` : `${listed} PUT ON YOUR LIST IN THE LIVE ROOM${queued > 0 ? `, ${queued} QUEUED` : ''}.`}${refusedWords}`);
        return;
      }
      const { session, roomId } = ownRoomState();
      if (session === null || roomId === null) throw new Error(NO_ROOM_YET);
      const plays = things.filter((thing) => thing.link === undefined || soloRefusal(thing.link) === null);
      const liveOnly = things.length - plays.length;
      const liveOnlyWords = `${liveOnly > 0 ? ` ${liveOnly} PLAY IN A LIVE ROOM ONLY.` : ''}${refusedWords}`;
      // Nothing to put there: what waits is left as it is.
      if (plays.length === 0) {
        say(`NOTHING IN THAT PLAYLIST PLAYS HERE.${liveOnlyWords}`);
        return;
      }
      if (replace) {
        const held = session.replaceWaiting(plays);
        const isNow = `${list.name} IS ${yourQueue} NOW: ${held} ${held === 1 ? 'THING' : 'THINGS'}.`;
        if (held > 0 && inOwnRoom) {
          // Your room's window moves it on (the bar's NEXT is its skip), with a write of its own naming the first thing. Sent
          // only once the room's own writes have landed: sooner, it named a row the store did not hold yet, which then came in
          // as still waiting (the mock and Supabase alike). The room plays the song itself: the bar's own song is left alone.
          const first = upcoming(session.read()?.queue ?? [])[0]?.id ?? null;
          if (!(await session.saved())) {
            say(`${isNow} YOUR ROOM COULD NOT BE SAVED YET, SO NOTHING HAS STARTED.${liveOnlyWords}`);
            return;
          }
          // A room on its black screen starts what comes in by itself: not moved on past it.
          if (session.read()?.room.currentEntryId !== first) player.next();
          say(`${isNow}${liveOnlyWords}`);
          return;
        }
        if (held > 0) player.next();
        // NEXT on a quiet bar only puts the song on it: this key says its first thing starts. A video starts on the screen.
        const now = session.read();
        if (now !== null && isSongLink(currentEntry(now)?.link)) player.steer(true);
        say(`${isNow}${liveOnlyWords}`);
        return;
      }
      const added = session.enqueueThings(plays);
      say(`${added} ADDED TO ${yourQueue}.${added < plays.length ? ' THE REST WERE ALREADY WAITING, OR THE QUEUE IS FULL.' : ''}${liveOnlyWords}`);
    } catch (failure) {
      say(failure instanceof Error ? failure.message : 'THE PLAYLIST COULD NOT BE QUEUED.');
    } finally {
      setBusy(false);
    }
  }

  async function takeOut(list: Playlist, item: PlaylistItem) {
    setBusy(true);
    try {
      await library.togglePlaylistTrack(list.id, item.trackId);
    } catch (failure) {
      setSaid({ list: list.id, words: failure instanceof Error ? failure.message : 'IT COULD NOT BE TAKEN OUT.' });
    } finally {
      setBusy(false);
    }
  }

  /** TRY: that version now, in your room, in the place of what plays; what waits in the queue is left as it is. */
  function tryVersion(list: Playlist, alt: ItemAlt) {
    const link = versionLink(alt);
    if (link === null) return setSaid({ list: list.id, words: 'THAT VERSION HAS NO ADDRESS TO PLAY.' });
    rememberVersions(list.items);
    if (playInMainRoom({ link }, alt.title) === 'none') setSaid({ list: list.id, words: NO_ROOM_YET });
  }

  /** USE THIS (the owner): the version becomes the one the playlist plays, saved at once; the old one joins the versions. */
  async function chooseVersion(list: Playlist, item: PlaylistItem, alt: ItemAlt) {
    const chosen = pickVersion(item, alt.id);
    if (chosen === null) return;
    if (list.items.some((other) => other !== item && other.trackId === chosen.trackId)) {
      return setSaid({ list: list.id, words: 'THAT VERSION IS ALREADY IN THIS PLAYLIST AS ANOTHER SONG.' });
    }
    setBusy(true);
    try {
      await library.savePlaylist(list.name, list.items.map((other) => (other === item ? chosen : other)));
      setVersionsOpen(`${list.id}\n${chosen.trackId}`);
      setSaid({ list: list.id, words: `${(item.from?.title ?? alt.title).toUpperCase()} NOW PLAYS THE ${alt.score}% VERSION.` });
    } catch (failure) {
      setSaid({ list: list.id, words: failure instanceof Error ? failure.message : 'IT COULD NOT BE SAVED.' });
    } finally {
      setBusy(false);
    }
  }

  if (shownLists.length === 0) {
    if (theirs) return null;
    return (
      <p className="p-3 text-label font-bold text-ink" data-queue-playlists="none">
        NO PLAYLISTS YET. [ SAVE AS PLAYLIST ] IS UNDER YOUR QUEUE, ON THE QUEUE TAB.
      </p>
    );
  }

  return (
    <section aria-label="Playlists" className="text-label text-ink" data-queue-playlists={theirs ? 'theirs' : 'some'}>
      {canPlay ? null : (
        <p className="px-2 py-1 font-bold" data-playlists-log-in>
          <Link href="/account" className={PLATE_LINK} {...explain('Goes to the account page to log in or make an account.', 'Playing a playlist puts it in your own queue, which is kept on your account.')}>
            [ LOG IN ]
          </Link>{' '}
          TO PLAY THESE
        </p>
      )}
      <ul className="divide-y divide-dotted divide-ink">
        {shownLists.map((list) => {
          const shown = open === list.id;
          const replaces = armed === list.id;
          return (
            <li key={list.id} className="px-2 py-1" data-playlist={list.name}>
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" className="min-w-40 flex-1 cursor-pointer truncate text-left font-bold hover:underline max-sm:min-h-tap" aria-expanded={shown} {...explain(shown ? 'Folds this playlist shut.' : 'Opens this playlist to show what is in it.', 'To see, play or take out its things one by one.')} onClick={() => setOpen(shown ? null : list.id)} data-playlist-open>
                  {shown ? '▾' : '▸'} {list.name} ({list.items.length})
                </button>
                {inLiveRoom || !canPlay ? null : (
                  <button
                    type="button"
                    className={replaces ? PLATE_PRESSED : PLATE}
                    disabled={busy || list.items.length === 0}
                    onClick={() => (waitingAtHome > 0 && !replaces ? setArmed(list.id) : void queue(list, true))}
                    onBlur={() => setArmed((was) => (was === list.id ? null : was))}
                    title={inOwnRoom ? "Your room's queue becomes this playlist, and its first thing starts" : 'Your queue becomes this playlist, and its first thing starts'}
                    aria-label={replaces ? `Replace ${inOwnRoom ? "your room's" : 'your'} queue with ${list.name}` : `Play ${list.name}`}
                    data-playlist-play
                    {...explain(
                      inOwnRoom
                        ? replaces
                          ? "Replaces your room's queue with this playlist now, and its first thing starts in your room."
                          : "Your room's queue becomes this playlist, and its first thing starts in your room."
                        : replaces
                          ? 'Replaces your queue with this playlist now, and its first thing starts.'
                          : 'Your queue becomes this playlist, and its first thing starts.',
                      'If things are already waiting in your queue, it asks first; clicking elsewhere cancels.',
                      NOTE.asks,
                    )}
                  >
                    {replaces ? '[ REPLACE YOUR QUEUE? ]' : '[ ▶ PLAY ]'}
                  </button>
                )}
                {canPlay ? (
                <button
                  type="button"
                  className={PLATE}
                  disabled={busy || list.items.length === 0}
                  onClick={() => void queue(list, false)}
                  title={inLiveRoom ? "Add it to the end of the live room's queue" : inOwnRoom ? "Add it to the end of your room's queue" : 'Add it to the end of your queue'}
                  aria-label={`Add ${list.name} to the queue`}
                  data-playlist-queue
                  {...explain(inLiveRoom ? 'Adds the whole playlist to the end of the live room\'s queue.' : inOwnRoom ? "Adds the whole playlist to the end of your room's queue." : 'Adds the whole playlist to the end of your queue.', 'What is already queued stays ahead of it.')}
                >
                  [ + QUEUE ]
                </button>
                ) : null}
                {rowKeys?.(list)}
              </div>
              {said !== null && said.list === list.id ? (
                <p className="font-bold" role="status" data-playlist-said>
                  {said.words}
                </p>
              ) : null}
              {shown ? (
                list.items.length === 0 ? (
                  <p className="text-ink-quiet">EMPTY.</p>
                ) : (
                  <ol className="mt-1 flex flex-col gap-0.5" aria-label={`In ${list.name}`}>
                    {list.items.map((item) => {
                      const row = versionsRow(item);
                      const foldKey = `${list.id}\n${item.trackId}`;
                      const folded = versionsOpen !== foldKey;
                      const keys = versionKeys({ owner: !theirs, canPlay });
                      const songTitle = item.from?.title ?? titleOf(item);
                      return (
                      <li key={item.trackId} className="flex flex-col" data-playlist-item>
                        {/* The name keeps room to be read: where the keys leave it too little, they go on the next line. */}
                        <div className="flex flex-wrap items-center gap-x-2">
                        <span className="min-w-32 flex-1 truncate" title={titleOf(item)} data-playlist-item-name>
                          {titleOf(item)}
                        </span>
                        <KeptMark ask={{ thingId: (item.link === undefined ? null : youtubeThingOf(item.link.url)) ?? item.trackId, url: item.link?.url ?? null }} />
                        {row === null ? null : (
                          <span className="shrink-0 font-bold" title={matchWhy(row)} data-playlist-match={row.match} {...explain(`MATCH ${row.match}%: ${matchWhy(row)}.`, 'How closely the version that plays matches the song on the playlist it came from.')}>
                            MATCH {row.match}%
                          </span>
                        )}
                        {row === null || row.versions.length === 0 ? null : (
                          <button
                            type="button"
                            className={folded ? PLATE : PLATE_PRESSED}
                            aria-expanded={!folded}
                            aria-label={`${folded ? 'Show' : 'Hide'} the other versions of ${songTitle}`}
                            onClick={() => setVersionsOpen(folded ? foldKey : null)}
                            data-playlist-versions={row.versions.length}
                            {...explain(folded ? 'Shows the other versions found for this song, best first, under it.' : 'Folds the other versions away.', 'Opening them plays nothing: the playlist keeps playing its own pick.')}
                          >
                            [ VERSIONS ({row.versions.length}) ]
                          </button>
                        )}
                        {!theirs && wontPlay(item.trackId) ? (
                          <>
                            <span className="shrink-0 font-bold" data-playlist-wont-play>
                              WON&apos;T PLAY
                            </span>
                            <button type="button" className={PLATE} onClick={() => openImport(list.id, [item.trackId])} data-playlist-find-another {...explain('Opens this playlist in the IMPORT window with this song marked, to pick another version for it.', 'Its picked version would not play this visit, so the next best played in its place. Nothing changed in the playlist.')}>
                              [ FIND ANOTHER ]
                            </button>
                          </>
                        ) : null}
                        {theirs ? null : (
                        <ConfirmKey
                          label="[ × ]"
                          question="[ TAKE OUT? ]"
                          onConfirm={() => void takeOut(list, item)}
                          className={PLATE}
                          disabled={busy}
                          name={`Take ${titleOf(item)} out of ${list.name}`}
                          askingName={`Press again to take ${titleOf(item)} out of ${list.name}`}
                          what="Asks first, then takes this out of the playlist."
                          askingWhat="Press again to take this out of the playlist."
                          why="Only the playlist changes; anything already queued stays. Leaving the key keeps it in the list."
                        />
                        )}
                        </div>
                        {row === null || folded ? null : (
                          <ol className="mb-1 ml-4 flex flex-col gap-0.5 border-l border-dotted border-ink pl-2" aria-label={`Other versions of ${songTitle}`} data-playlist-version-list>
                            {row.versions.map((alt) => (
                              <li key={alt.id} className="flex flex-wrap items-center gap-2" title={`${alt.title} · ${versionWords(alt)}`} data-playlist-version={alt.id}>
                                {/* The match in a column of its own, the same width on every row: the title is cut, never the %. */}
                                <span className="w-10 shrink-0 text-right font-bold tabular-nums" data-playlist-version-match>
                                  <span className="sr-only">Match </span>
                                  {alt.score}%
                                </span>
                                <span className="min-w-0 flex-1 truncate">
                                  <span className="font-bold">{alt.title}</span> · {versionDetails(alt)}
                                </span>
                                {keys.includes('try') ? (
                                  <button type="button" className={PLATE} disabled={busy} onClick={() => tryVersion(list, alt)} aria-label={`Try ${alt.title}`} data-playlist-try {...explain('Plays this version now, in your room, in the place of what is playing.', 'Your queue is left as it is: the playlist carries on after it.')}>
                                    [ ▶ TRY ]
                                  </button>
                                ) : null}
                                {keys.includes('use') ? (
                                  <button type="button" className={PLATE} disabled={busy} onClick={() => void chooseVersion(list, item, alt)} aria-label={`Use ${alt.title} in ${list.name}`} data-playlist-use {...explain('This version becomes the one the playlist plays, saved at once.', 'The one it replaces joins the other versions, so you can go back.')}>
                                    [ USE THIS ]
                                  </button>
                                ) : null}
                              </li>
                            ))}
                          </ol>
                        )}
                      </li>
                      );
                    })}
                  </ol>
                )
              ) : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
