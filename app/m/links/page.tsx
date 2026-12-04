import PhoneLinks from '../../components/phone/PhoneLinks';
import PhoneScreen from '../../components/phone/PhoneScreen';
import LinksBody from '../../components/projects/LinksBody';

export const metadata = { title: 'LINKS | DEBASER' };

/** The link shelf on the phone (step 10a, feature 20): the desktop page's own body; a page with a phone screen opens there. */
export default function PhoneLinksPage() {
  return (
    <PhoneScreen title="LINKS">
      <PhoneLinks className="phone-projects">
        <LinksBody />
      </PhoneLinks>
    </PhoneScreen>
  );
}
