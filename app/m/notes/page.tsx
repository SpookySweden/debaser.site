import PhoneLinks from '../../components/phone/PhoneLinks';
import PhoneScreen from '../../components/phone/PhoneScreen';
import NotesBody from '../../components/projects/NotesBody';

export const metadata = { title: 'NOTES | DEBASER' };

/** The notes shelf on the phone (step 10a, feature 20): the desktop page's own body, each note folded under its title. */
export default function PhoneNotesPage() {
  return (
    <PhoneScreen title="NOTES">
      <PhoneLinks className="phone-projects">
        <NotesBody />
      </PhoneLinks>
    </PhoneScreen>
  );
}
