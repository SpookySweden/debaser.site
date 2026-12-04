'use client';

import CommsConsole from '../CommsConsole';
import PhoneLinks from './PhoneLinks';

/**
 * COMMS on the phone (SPEC-android-app.md step 8c, feature 3): the desktop's own console as it is, in its narrow mode
 * (under 640 px it is one pane at a time: the list, then a conversation with BACK), inside the phone's link catcher so
 * a link in it opens its phone screen where one is built and its desktop page where not. Nothing of COMMS is copied.
 */
export default function PhoneComms() {
  return (
    <PhoneLinks className="phone-comms">
      <CommsConsole />
    </PhoneLinks>
  );
}
