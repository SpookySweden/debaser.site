import { Suspense } from 'react';
import PhoneMedia from '../../components/phone/media/PhoneMedia';
import PhoneScreen from '../../components/phone/PhoneScreen';

export const metadata = { title: 'MEDIA | DEBASER' };

/**
 * MEDIA on the phone (SPEC-android-app.md, step 4). It reads its search from the address (`?q=&in=&type=`, the desktop's
 * words), which needs a Suspense boundary around it, as the desktop's /media has.
 */
export default function PhoneMediaPage() {
  return (
    <PhoneScreen title="MEDIA" fill>
      <Suspense fallback={null}>
        <PhoneMedia />
      </Suspense>
    </PhoneScreen>
  );
}
