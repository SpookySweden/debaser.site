'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { musicTabAddress, parseMusicTab } from '../../lib/phone/music/tabs';
import { phoneRoomAddress } from '../../lib/phone/rooms';
import { HistoryLog } from '../HistoryWindow';
import PersonalLibrary from '../PersonalLibrary';
import PhoneFilesAudio from '../phone/music/PhoneFilesAudio';
import PhoneQueue from '../phone/music/PhoneQueue';
import QueuePlaylists from '../QueuePlaylists';
import RadioLoops from '../RadioLoops';
import DiscPlaying from './DiscPlaying';

/**
 * MUSIC on the record (docs/disc.md): what is playing is a record of its own to put a hand on (`DiscPlaying`); the other parts
 * are the phone's MY MUSIC screens as they are (`PhoneMusic.tsx`), the small dial in place of their row of tabs.
 */
export default function DiscMusic() {
  const router = useRouter();
  const tab = parseMusicTab(useSearchParams().get('tab'));
  return (
    <div className="phone-music-body" data-music-body={tab}>
      {tab === 'now' ? <DiscPlaying onTab={(next) => router.replace(musicTabAddress(next))} /> : null}
      {tab === 'queue' ? <PhoneQueue /> : null}
      {tab === 'lists' ? <QueuePlaylists /> : null}
      {tab === 'radio' ? <RadioLoops /> : null}
      {tab === 'history' ? <HistoryLog onRoom={(roomId) => router.push(phoneRoomAddress(roomId))} /> : null}
      {tab === 'mine' ? <PersonalLibrary /> : null}
      {tab === 'files' ? <PhoneFilesAudio /> : null}
    </div>
  );
}
