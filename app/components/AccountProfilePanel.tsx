'use client';

import { profileContext } from '../lib/audio/track-context';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { elementAsTrack } from '../lib/audio/profile-track';
import { currentProfileElement } from '../lib/profile/elements';
import { usePublicProfile } from '../lib/profile/use-public-profile';
import { useAutoplayChoice } from '../lib/profile/use-profile-autoplay';
import { currentAvatarVersion } from '../lib/profile/visibility';
import { PLATE_LINK, PLATE_MAIN } from '../lib/ui/controls';
import { useCompactViewport } from '../lib/ui/use-compact-viewport';
import { useMusicPlayer } from './MusicPlayerProvider';
import MusicOptionsPrompt from './MusicOptionsPrompt';
import ProfileAvatar from './ProfileAvatar';
import ProfileCustomiserWindow from './ProfileCustomiserWindow';
import { displayCrop } from '../lib/profile/avatar-crop';
import { explain } from '../lib/ui/explain';

/**
 * The account page's profile section.
 *
 * Shows the public face as it stands, and opens the customiser pop-up - the
 * self-contained console where the picture, bio, tags and visibility are set.
 *
 * On a phone it also hands the account's own song to the player, which is folded away
 * there: the music still plays, and the page is not covered by a bar to make it play.
 */
export default function AccountProfilePanel({ userId }: { userId: string }) {
  const { profile, ready } = usePublicProfile(userId);
  // `?edit=1`: sent here to edit, straight after getting a lost account back. Only ever drawn signed in, so never on the server.
  const [customising, setCustomising] = useState(() => typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('edit') === '1');
  const [showOptions, setShowOptions] = useState(false);
  const player = useMusicPlayer();
  const compact = useCompactViewport();
  const profileSongs = useAutoplayChoice();

  const ownTrack = currentProfileElement(profile, 'track');
  /** The src already handed over, so the song is not re-assigned on every render. */
  const assigned = useRef<string | null>(null);

  useEffect(() => {
    if (!ready || ownTrack === undefined) return;
    if (assigned.current === ownTrack.src) return;

    assigned.current = ownTrack.src;

    // A phone's player is folded away, so this is the one way a profile's track starts on its own there: only when both
    // ends allow it, the visitor's PROFILE SONGS PLAY WHEN I VISIT and the owner's PLAY MY SONG TO VISITORS (SPEC-profile-pages.md
    // part 3; the gear's old AUTOPLAY PROFILES became the visitor's switch, coordinator-1206, 2026-12-06). Otherwise the options
    // pop-up asks how it should behave - once - until the visitor says not to show it
    // again (the player's gear reopens it later).
    if (profileSongs && profile.songAutoplay === true && compact) {
      player.assign(elementAsTrack(profile, ownTrack), {
        loop: true,
        autoplay: true,
        origin: {
          origin: 'profile',
          href: `/profile/${encodeURIComponent(profile.userId)}`,
          where: `THE PROFILE OF ${profile.displayName.toUpperCase()}`,
          context: profileContext(profile.displayName),
        },
      });
      return;
    }

    if (player.promptDismissed) return;

    // Deferred a frame so the pop-up does not set state synchronously in the effect.
    const frame = window.requestAnimationFrame(() => setShowOptions(true));
    return () => window.cancelAnimationFrame(frame);
  }, [compact, ownTrack, player, profile, profileSongs, ready]);

  return (
    <section>
      <div className="title-line text-accent-ink">
        <span>PUBLIC PROFILE</span>
      </div>

      {/* The picture and the two ways in. The readback of what the profile holds (bio length,
          picture versions, tag and comment counts, the visibility switches) is gone: the customiser and
          the profile itself show those (SPEC-efficiency.md, 2026-10-23). */}
      <div className="flex flex-col gap-3 p-3 sm:flex-row">
        <ProfileAvatar version={currentAvatarVersion(profile)} displayName={profile.displayName} size={128} crop={displayCrop(profile)} />

        <div className="min-w-0 flex-1 space-y-1 text-label font-bold text-ink">
          {/* No name here: ACCOUNT DETAILS below names the account once (SPEC-less-text.md). */}
          <div className="flex flex-wrap items-center gap-1 pt-1">
            {/* The page's one main action: editing is what a reader comes here for, viewing is the
                side road (a test run could not tell the two apart, 2026-10-30). */}
            <button type="button" onClick={() => setCustomising(true)} aria-haspopup="dialog" className={PLATE_MAIN} {...explain('Opens the profile editor: your picture, track, name, bio, name colour, tags, character and privacy.', 'Changes are kept when you press SAVE or file a version; it asks before closing on unsaved work.')}>
              [ EDIT PROFILE ]
            </button>
            <Link
              href={`/profile/${encodeURIComponent(userId)}`}
              className={PLATE_LINK}
              {...explain('Goes to your profile page, as other people see it.', 'To check how your picture, track and words look to visitors.')}
            >
              [ VIEW PROFILE ]
            </Link>
          </div>
        </div>
      </div>

      {customising ? <ProfileCustomiserWindow userId={userId} onClose={() => setCustomising(false)} /> : null}
      {showOptions ? <MusicOptionsPrompt onClose={() => setShowOptions(false)} /> : null}
    </section>
  );
}
