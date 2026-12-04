import PhoneScreen from '../../components/phone/PhoneScreen';
import PhoneUsers from '../../components/phone/PhoneUsers';

export const metadata = { title: 'USERS | DEBASER' };

/** USERS on the phone (SPEC-android-app.md, step 9a): every account, where a phone asking for /users lands. */
export default function PhoneUsersPage() {
  return (
    <PhoneScreen title="USERS">
      <PhoneUsers />
    </PhoneScreen>
  );
}
