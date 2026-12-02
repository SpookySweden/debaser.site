import PhoneScreen from '../../components/phone/PhoneScreen';
import PhoneStream from '../../components/phone/rooms/PhoneStream';

export const metadata = { title: 'STREAM | DEBASER' };

/** STREAM on the phone (SPEC-android-app.md, step 6): the live rooms. CANVASES and ABOUT stay on the desktop page for now. */
export default function PhoneStreamPage() {
  return (
    <PhoneScreen title="STREAM">
      <PhoneStream />
    </PhoneScreen>
  );
}
