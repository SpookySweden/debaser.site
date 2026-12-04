'use client';

import PublicProfileWindow from '../PublicProfileWindow';
import PhoneLinks from './PhoneLinks';

/**
 * One profile on the phone (SPEC-android-app.md step 9a, feature 23): the desktop's own public profile as it is, which
 * already stacks into one scrolling column below the desktop's wide layout (the picture history, the bio, tags, the
 * person's letters with the owner's NEW LETTER, the comments). Inside the phone's link catcher, so a letter, a post or
 * another person's name opens its phone screen where one is built. Nothing of the profile is copied.
 */
export default function PhoneProfile({ userId }: { userId: string }) {
  return (
    <PhoneLinks className="phone-profile">
      <PublicProfileWindow userId={userId} />
    </PhoneLinks>
  );
}
