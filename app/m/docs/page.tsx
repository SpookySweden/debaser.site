import { Suspense } from 'react';
import DocsBrowser from '../../components/DocsBrowser';
import PhoneLinks from '../../components/phone/PhoneLinks';
import PhoneScreen from '../../components/phone/PhoneScreen';

export const metadata = { title: 'DOCS | DEBASER' };

/**
 * DOCS on the phone (step 10b, feature 19): the desktop's own file browser, its folder riding `?folder=` as on the desktop
 * (a phone asking for /docs?folder=<id> lands here with it). Its links and its own moves to a folder or a new document
 * stay on the phone (PhoneLinks; a `router.push` to /docs?... is forwarded by the proxy).
 */
export default function PhoneDocsPage() {
  return (
    <PhoneScreen title="DOCS">
      <PhoneLinks className="phone-docs">
        <Suspense fallback={<p className="p-3 text-label font-bold text-ink">READING...</p>}>
          <DocsBrowser />
        </Suspense>
      </PhoneLinks>
    </PhoneScreen>
  );
}
