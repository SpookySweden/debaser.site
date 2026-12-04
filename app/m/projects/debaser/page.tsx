import PhoneLinks from '../../../components/phone/PhoneLinks';
import PhoneScreen from '../../../components/phone/PhoneScreen';
import DebaserProjectBody from '../../../components/projects/DebaserProjectBody';
import { DEBASER_PROJECT } from '../../../lib/projects/debaser';

export const metadata = { title: 'DEBASER PROJECT | DEBASER' };

/** The debaser project on the phone (step 10a, feature 20): its shelves, the desktop page's own body. */
export default function PhoneDebaserProjectPage() {
  return (
    <PhoneScreen title={DEBASER_PROJECT.title}>
      <PhoneLinks className="phone-projects">
        <DebaserProjectBody />
      </PhoneLinks>
    </PhoneScreen>
  );
}
