import { Suspense } from 'react';
import PhoneForum from '../../components/phone/forum/PhoneForum';
import PhoneScreen from '../../components/phone/PhoneScreen';

export const metadata = { title: 'FORUM | DEBASER' };

/**
 * FORUM on the phone (SPEC-android-app.md, step 8a): the board's FEED. It reads its tags and sort from the address (the
 * desktop's own words), which needs a Suspense boundary around it, as MEDIA has.
 */
export default function PhoneForumPage() {
  return (
    <PhoneScreen title="FORUM">
      <Suspense fallback={null}>
        <PhoneForum />
      </Suspense>
    </PhoneScreen>
  );
}
