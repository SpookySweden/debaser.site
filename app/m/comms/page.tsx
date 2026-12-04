import PhoneComms from '../../components/phone/PhoneComms';
import PhoneScreen from '../../components/phone/PhoneScreen';

export const metadata = { title: 'COMMS | DEBASER' };

/** COMMS on the phone (SPEC-android-app.md, step 8c): conversations, then the open one with its reply box. */
export default function PhoneCommsPage() {
  return (
    <PhoneScreen title="COMMS">
      <PhoneComms />
    </PhoneScreen>
  );
}
