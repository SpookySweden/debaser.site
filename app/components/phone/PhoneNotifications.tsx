'use client';

import NotificationMenu from '../NotificationMenu';
import PhoneLinks from './PhoneLinks';

const stay = () => undefined;

/**
 * The bell's list on the phone (SPEC-android-app.md step 8b, feature 5): the desktop's own `NotificationMenu` without its
 * title bar (`chrome={false}`, made for a phone), inside the phone's link catcher, so a reply or a tag opens its post
 * on the phone screen. DESK opens the phone's YOUR DESK (/m/desk, step 11a) and an invitation the phone's ARCADE on it
 * (/m/arcade?invite=<id>, step 11b), both through the window bridge.
 */
export default function PhoneNotifications() {
  return (
    <PhoneLinks className="phone-notifications">
      <NotificationMenu chrome={false} onClose={stay} />
    </PhoneLinks>
  );
}
