import LoreDirectory from '../../components/LoreDirectory';
import ProjectSectionNav from '../../components/ProjectSectionNav';
import PhoneLinks from '../../components/phone/PhoneLinks';
import PhoneScreen from '../../components/phone/PhoneScreen';

export const metadata = { title: 'LORE | DEBASER' };

/** The lore shelf on the phone (step 10b, feature 19): the desktop page's own strip and directory of lore pages. */
export default function PhoneLorePage() {
  return (
    <PhoneScreen title="LORE">
      <PhoneLinks className="phone-docs phone-projects">
        <ProjectSectionNav current="lore" />
        <LoreDirectory />
      </PhoneLinks>
    </PhoneScreen>
  );
}
