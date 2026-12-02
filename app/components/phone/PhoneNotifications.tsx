'use client';

import NotificationMenu from '../NotificationMenu';
import PhoneLinks from './PhoneLinks';

const stay = () => undefined;

/**
 * The bell's list on the phone (SPEC-android-app.md step 8b, feature 5): the desktop's own `NotificationMenu` without its
 * title bar (`chrome={false}`, made for a phone), inside the phone's link catcher, so a reply or a tag opens its post
 * on the phone screen. An invitation opens the arcade and DESK opens the desk: both are desktop windows, which the
 * phone's window bridge sends to their desktop pages until their phone screens are built.
 */
export default function PhoneNotifications() {
  return (
    <PhoneLinks className="phone-notifications">
      <NotificationMenu chrome={false} onClose={stay} />
    </PhoneLinks>
  );
}
