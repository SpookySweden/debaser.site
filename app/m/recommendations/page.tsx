import { Suspense } from 'react';
import RecommendationsPage from '../../components/RecommendationsPage';
import PhoneLinks from '../../components/phone/PhoneLinks';
import PhoneScreen from '../../components/phone/PhoneScreen';

export const metadata = { title: 'RECOMMENDATIONS | DEBASER' };

/**
 * RECOMMENDATIONS on the phone (SPEC-android-app.md step 10a, feature 18): the desktop page's own body as it is (TO YOU,
 * PUBLIC, SENT; a letter opens in the shared pop-up; + NEW in the composer, whose two halves stack under 768 px). It
 * reads `?open=<id>` (a notification's link) as on the desktop, so it sits inside a Suspense boundary.
 */
export default function PhoneRecommendationsPage() {
  return (
    <PhoneScreen title="RECOMMENDATIONS">
      <PhoneLinks className="phone-recommendations">
        <Suspense fallback={null}>
          <RecommendationsPage />
        </Suspense>
      </PhoneLinks>
    </PhoneScreen>
  );
}
