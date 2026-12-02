'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { explain } from '../../../lib/ui/explain';
import { MUSIC_TABS, musicTabAddress, parseMusicTab, type MusicTab } from '../../../lib/phone/music/tabs';
import { phoneRoomAddress } from '../../../lib/phone/rooms';
import { HistoryLog } from '../../HistoryWindow';
import PersonalLibrary from '../../PersonalLibrary';
import QueuePlaylists from '../../QueuePlaylists';
import RadioLoops from '../../RadioLoops';
import PhoneFilesAudio from './PhoneFilesAudio';
import PhoneNowPlaying from './PhoneNowPlaying';
import PhoneQueue from './PhoneQueue';

/**
 * MY MUSIC on the phone (SPEC-android-app.md, step 5): NOW PLAYING, QUEUE, PLAYLISTS, RADI-OH, HISTORY, MY MUSIC and
 * FILES' AUDIO as tabs on one screen, the tab kept in the address. NOW PLAYING, QUEUE and FILES AUDIO are drawn for the
 * phone; PLAYLISTS, RADI-OH, HISTORY and MY MUSIC are the desktop windows' own insides (no window frame), which already
 * lay out for a narrow screen, so the two never drift apart. HISTORY's PLAY on a video, PLAY FROM HERE and JOIN go to the
 * room's own phone address (`onRoom`), never the desktop's room window.
 */
export default function PhoneMusic() {
  const params = useSearchParams();
  const router = useRouter();
  const fromAddress = parseMusicTab(params.get('tab'));
  const [tab, setTab] = useState<MusicTab>(fromAddress);
  // A move to another /m/music address keeps this screen mounted (the music bar's title from QUEUE, a link to FILES
  // AUDIO): the tab follows the address it lands on, not the one it was opened at.
  const [addressSeen, setAddressSeen] = useState<MusicTab>(fromAddress);
  if (addressSeen !== fromAddress) {
    setAddressSeen(fromAddress);
    setTab(fromAddress);
  }

  const show = (next: MusicTab) => {
    setTab(next);
    window.history.replaceState(window.history.state, '', musicTabAddress(next));
  };

  return (
    <div className="phone-music">
      <div className="phone-media-chips phone-music-tabs" role="tablist" aria-label="Music screens">
        {MUSIC_TABS.map((each) => (
          <button key={each.key} type="button" role="tab" className="phone-key phone-chip" aria-selected={tab === each.key} onClick={() => show(each.key)} data-music-tab={each.key} {...explain(each.explain)}>
            {each.label}
          </button>
        ))}
      </div>
      <div className="phone-music-body" role="tabpanel" aria-label={MUSIC_TABS.find((each) => each.key === tab)?.label} data-music-body={tab}>
        {tab === 'now' ? <PhoneNowPlaying onTab={show} /> : null}
        {tab === 'queue' ? <PhoneQueue /> : null}
        {tab === 'lists' ? <QueuePlaylists /> : null}
        {tab === 'radio' ? <RadioLoops /> : null}
        {tab === 'history' ? <HistoryLog onRoom={(roomId) => router.push(phoneRoomAddress(roomId))} /> : null}
        {tab === 'mine' ? <PersonalLibrary /> : null}
        {tab === 'files' ? <PhoneFilesAudio /> : null}
      </div>
    </div>
  );
}
