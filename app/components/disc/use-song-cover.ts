'use client';

import { useEffect, useState } from 'react';
import { songOwner } from '../../lib/audio/song-notes';
import type { AudioTrack } from '../../lib/audio/tracks';
import { useSongNote } from '../../lib/audio/use-song-note';
import { getWebRepository } from '../../lib/web/repository';
import { rowAddresses } from '../../lib/web/row-addresses';
import { parseWebAudioSrc } from '../../lib/web/web-audio';

/**
 * The picture that goes on the record's label while a song is on (docs/disc.md): the song's own, found where the site's cover
 * card finds it (`SongCoverCard.tsx`): an archive song's thumbnail from its MEDIA row, or the picture its uploader gave it.
 * Null for a song with none: the label then stays the place's plain colour, nothing is drawn in its stead.
 */
const found = new Map<string, Promise<string | null>>();

export function useSongCover(track: AudioTrack | undefined): string | null {
  const note = useSongNote(track === undefined || songOwner(track.id) === null ? null : track.id);
  const web = track === undefined ? null : parseWebAudioSrc(track.src);
  const key = web === null ? null : `${web.platform}:${web.externalId}`;
  const [picture, setPicture] = useState<{ key: string; src: string | null } | null>(null);

  useEffect(() => {
    if (web === null || key === null) return;
    let read = found.get(key);
    if (read === undefined) {
      read = getWebRepository()
        .getItemByExternal(web.platform, web.externalId)
        .then((item) => (item === null ? null : (rowAddresses(item).thumb ?? null)))
        .catch(() => {
          found.delete(key);
          return null;
        });
      found.set(key, read);
    }
    let here = true;
    void read.then((src) => {
      if (here) setPicture({ key, src });
    });
    return () => {
      here = false;
    };
    // `key` stands for `web`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  if (key !== null) return picture?.key === key ? picture.src : null;
  return note?.pictureSrc ?? null;
}
