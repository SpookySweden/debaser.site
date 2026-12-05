'use client';

import NotificationMenu from '../NotificationMenu';
import PhoneLinks from './PhoneLinks';

const stay = () => undefined;

/**
 * The bell's list on the phone (SPEC-android-app.md step 8b, feature 5): the desktop's own `NotificationMenu` without its
 * title bar (`chrome={false}`, made for a phone), inside the phone's link catcher, so a reply or a tag opens its post
 * on the phone screen. DESK opens the phone's YOUR DESK (/m/desk, step 11a) through the window bridge; an invitation opens
 * the arcade, a desktop window the bridge sends to its desktop page until its phone screen is built (step 11b).
 */
export default function PhoneNotifications() {
  return (
    <PhoneLinks className="phone-notifications">
      <NotificationMenu chrome={false} onClose={stay} />
    </PhoneLinks>
  );
}
