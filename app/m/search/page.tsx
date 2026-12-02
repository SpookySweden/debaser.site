import { Suspense } from 'react';
import PhoneScreen from '../../components/phone/PhoneScreen';
import PhoneSearch from '../../components/phone/PhoneSearch';

export const metadata = { title: 'SEARCH | DEBASER' };

/** SEARCH on the phone (SPEC-android-app.md, step 8b). Its words are in the address, which needs a Suspense boundary. */
export default function PhoneSearchPage() {
  return (
    <PhoneScreen title="SEARCH">
      <Suspense fallback={null}>
        <PhoneSearch />
      </Suspense>
    </PhoneScreen>
  );
}
