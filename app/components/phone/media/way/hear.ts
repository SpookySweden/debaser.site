'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { AudioTrack } from '../../../../lib/audio/tracks';
import { readPlays } from '../../../../lib/history/plays';
import { parseWebAudioSrc, parseWebTrackId, webTracks } from '../../../../lib/web/web-audio';
import { loadWebItem } from '../../../../lib/web/web-track-lookup';
import { closeFloating } from '../../../../lib/ui/floating-player';
import { useMusicPlayer } from '../../../MusicPlayerProvider';
import { keepHeard, keptNow, keptOnServer, subscribeKept } from './kept';
import type { Heard, Sound } from './sounds';

const FROM = { origin: 'shelf', href: '/media', where: 'MEDIA' } as const;
/** What stands beside a song in its list, without asking for it yet: each record's first side. */
const firstSide = (sound: Sound): AudioTrack => webTracks(sound.platform, sound.externalId, { title: sound.title, creator: sound.by ?? '', files: [{ title: '', seconds: sound.seconds ?? null }] })[0];

/**
 * Hearing, through the site's ONE player: what is touched plays there, so it goes on wherever one goes, lies on the record, and can
 * be scratched and turned to the next. A song is followed by the songs under it; a book or a radio play by its own next part.
 */
export function useHearing() {
  const player = useMusicPlayer();
  const on = player.track === undefined ? null : parseWebAudioSrc(player.track.src);
  const [coming, setComing] = useState<string | null>(null);
  const [none, setNone] = useState<string | null>(null);
  /** The list the last song was touched in: what comes after it, and before. */
  const [shelf, setShelf] = useState<readonly Sound[]>([]);
  /** What the player was given for it, in order: what it goes on to, and back to. */
  const [given, setGiven] = useState<readonly AudioTrack[]>([]);
  const asked = useRef(0);
  const waits = useRef<{ src: string; at: number } | null>(null);
  const { playList, toggle, seek, next, previous, playing, upNext } = player;
  const onId = on === null ? null : `${on.platform}:${on.externalId}`;

  const press = useCallback(
    async (sound: Sound, among: readonly Sound[], where?: { index: number; at: number }) => {
      if (onId === sound.id && where === undefined) return toggle();
      asked.current += 1;
      const mine = asked.current;
      setComing(sound.id);
      setNone(null);
      const tracks = await loadWebItem(sound.platform, sound.externalId);
      // (Another was touched meanwhile: that one plays.)
      if (mine !== asked.current) return;
      setComing(null);
      if (tracks === null || tracks.length === 0) return setNone(sound.id);
      const index = Math.min(where?.index ?? 0, tracks.length - 1);
      const from = among.findIndex((each) => each.id === sound.id);
      const listed = sound.kind === 'song' && from >= 0;
      const before = [...(listed ? among.slice(0, from).map(firstSide) : []), ...tracks.slice(0, index)];
      const after = [...tracks.slice(index), ...(listed ? among.slice(from + 1).map(firstSide) : [])];
      // (A video that runs would sound at the same time.)
      closeFloating();
      waits.current = where !== undefined && where.at > 5 ? { src: tracks[index].src, at: where.at } : null;
      setShelf(sound.kind === 'song' ? among : []);
      setGiven([...before, ...after]);
      // (Kept to: NEXT, a finger going sideways and the end of a song all go to the same one, the next in the list one sees.)
      playList(after, FROM, before);
      keepHeard({ thing: sound, index, at: where?.at ?? 0, when: Date.now() });
    },
    [onId, playList, toggle],
  );

  const at = player.track === undefined ? -1 : given.findIndex((each) => each.src === player.track?.src);
  /** What one step to that side brings: its name; null where the list ends; undefined where it was put on elsewhere, and nobody here knows. */
  const beside = (way: 1 | -1): string | null | undefined => {
    // (Put there by hand, in the queue: that goes first.)
    if (way === 1 && upNext[0] !== undefined) return upNext[0].title;
    const to = at < 0 ? undefined : given[at + way];
    if (to === undefined) return at < 0 ? undefined : null;
    const of = parseWebAudioSrc(to.src);
    const id = of === null ? null : `${of.platform}:${of.externalId}`;
    return id === onId ? to.title : (shelf.find((each) => each.id === id)?.title ?? to.title);
  };
  /** One step to that side, in the player itself; and it plays. */
  const step = (way: 1 | -1) => {
    asked.current += 1;
    setComing(null);
    setNone(null);
    closeFloating();
    waits.current = null;
    (way === 1 ? next : previous)();
    if (!playing) toggle();
  };

  // (Where one was is gone to when the part has come: the player lets a list begin at its start only.)
  const src = player.track?.src;
  const ready = player.duration > 0;
  useEffect(() => {
    if (waits.current === null || !ready || waits.current.src !== src) return;
    const { at } = waits.current;
    waits.current = null;
    seek(at);
  }, [ready, seek, src]);

  // How far one is, kept while one is here; while one is elsewhere the site's own history holds it.
  const now = useRef({ id: onId, index: on?.index ?? 0, at: player.elapsed });
  useEffect(() => {
    now.current = { id: onId, index: on?.index ?? 0, at: player.elapsed };
  });
  useEffect(() => {
    const keep = () => {
      const { id, index, at } = now.current;
      const known = keptNow().heard.find((each) => each.thing.id === id);
      if (known !== undefined && at > 0 && waits.current === null && (known.index !== index || Math.abs(known.at - at) > 2)) keepHeard({ thing: known.thing, index, at, when: Date.now() });
    };
    const timer = window.setInterval(keep, 5000);
    return () => {
      window.clearInterval(timer);
      keep();
    };
  }, []);

  // (A song that comes by itself has been heard as one that was touched.)
  const sounds = shelf.find((each) => each.id === onId) ?? null;
  const heardId = useRef<string | null>(null);
  useEffect(() => {
    if (sounds === null || heardId.current === sounds.id) return;
    heardId.current = sounds.id;
    if (sounds.kind === 'song') keepHeard({ thing: sounds, index: 0, at: 0, when: Date.now() });
  }, [sounds]);

  return { press, beside, step, coming, none, onId, shelf, /** The song of that list that is on now. */ on: sounds, index: on?.index ?? 0, playing: player.playing, /** Asked for, and not a sound of it here yet. */ loads: player.playing && player.elapsed === 0 && !(player.duration > 0) };
}
export type Hearing = ReturnType<typeof useHearing>;

/** What one has heard here, last heard first, each at the place one left it: from this view's memory and the site's own history. */
export function useHeardBefore(): Heard[] {
  const { heard } = useSyncExternalStore(subscribeKept, keptNow, keptOnServer);
  const [later, setLater] = useState<ReadonlyMap<string, { index: number; at: number; when: number }>>(new Map());
  useEffect(() => {
    let live = true;
    void readPlays(60)
      .then((plays) => {
        const found = new Map<string, { index: number; at: number; when: number }>();
        for (const play of plays) {
          const of = parseWebAudioSrc(play.ref) ?? parseWebTrackId(play.ref);
          if (of === null || play.leftAtSeconds === null || found.has(`${of.platform}:${of.externalId}`)) continue;
          found.set(`${of.platform}:${of.externalId}`, { index: of.index, at: play.leftAtSeconds, when: Date.parse(play.stoppedAt ?? play.playedAt) });
        }
        if (live) setLater(found);
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, []);
  return heard
    .map((each) => {
      const since = later.get(each.thing.id);
      return since !== undefined && since.when > each.when ? { thing: each.thing, ...since } : each;
    })
    .sort((a, b) => b.when - a.when);
}
