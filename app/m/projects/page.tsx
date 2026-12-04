import PhoneLinks from '../../components/phone/PhoneLinks';
import PhoneScreen from '../../components/phone/PhoneScreen';
import ProjectsIndexBody from '../../components/projects/ProjectsIndexBody';

export const metadata = { title: 'PROJECTS | DEBASER' };

/** PROJECTS on the phone (SPEC-android-app.md step 10a, feature 20): the desktop index's own body, its links kept on the phone. */
export default function PhoneProjectsPage() {
  return (
    <PhoneScreen title="PROJECTS">
      <PhoneLinks className="phone-projects">
        <ProjectsIndexBody />
      </PhoneLinks>
    </PhoneScreen>
  );
}
