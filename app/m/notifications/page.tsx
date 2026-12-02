import PhoneNotifications from '../../components/phone/PhoneNotifications';
import PhoneScreen from '../../components/phone/PhoneScreen';

export const metadata = { title: 'NOTIFICATIONS | DEBASER' };

/** The bell's list on the phone (SPEC-android-app.md, step 8b): replies, tags, letters and invitations, newest first. */
export default function PhoneNotificationsPage() {
  return (
    <PhoneScreen title="NOTIFICATIONS">
      <PhoneNotifications />
    </PhoneScreen>
  );
}
