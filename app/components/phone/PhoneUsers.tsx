'use client';

import UserDirectory from '../UserDirectory';
import PhoneLinks from './PhoneLinks';

/**
 * USERS on the phone (SPEC-android-app.md step 9a, feature 22): the desktop's own directory as it is (every account with
 * its lamp, [ MESSAGE ] and [ CHALLENGE ]), full width, inside the phone's link catcher so a name or a picture opens the
 * phone's profile screen and [ LOG IN ] the phone's ACCOUNT. MESSAGE opens the conversation and goes to /comms, which
 * the proxy sends to the phone's COMMS. Nothing of the directory is copied.
 */
export default function PhoneUsers() {
  return (
    <PhoneLinks className="phone-users">
      <UserDirectory />
    </PhoneLinks>
  );
}
