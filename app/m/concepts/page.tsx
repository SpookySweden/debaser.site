import PhoneLinks from '../../components/phone/PhoneLinks';
import PhoneScreen from '../../components/phone/PhoneScreen';
import ConceptsBody from '../../components/projects/ConceptsBody';

export const metadata = { title: 'CONCEPTS | DEBASER' };

/** The concept archive on the phone (step 10a, feature 20): the desktop page's own body, one sheet under another. */
export default function PhoneConceptsPage() {
  return (
    <PhoneScreen title="CONCEPTS">
      <PhoneLinks className="phone-projects">
        <ConceptsBody />
      </PhoneLinks>
    </PhoneScreen>
  );
}
