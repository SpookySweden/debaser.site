import { Suspense } from 'react';
import PhoneMusic from '../../components/phone/music/PhoneMusic';
import PhoneScreen from '../../components/phone/PhoneScreen';

export const metadata = { title: 'MY MUSIC | DEBASER' };

/**
 * MY MUSIC on the phone (SPEC-android-app.md, step 5). It reads its tab from the address (`?tab=queue`), which needs a
 * Suspense boundary around it.
 */
export default function PhoneMusicPage() {
  return (
    <PhoneScreen title="MY MUSIC">
      <Suspense fallback={null}>
        <PhoneMusic />
      </Suspense>
    </PhoneScreen>
  );
}
