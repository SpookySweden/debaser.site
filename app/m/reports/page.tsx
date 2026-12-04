import PhoneReports from '../../components/phone/PhoneReports';
import PhoneScreen from '../../components/phone/PhoneScreen';

export const metadata = { title: 'REPORTS | DEBASER' };

/** REPORTS on the phone (SPEC-android-app.md, step 8d): the moderators' list, where `?reports=1` lands on a phone. */
export default function PhoneReportsPage() {
  return (
    <PhoneScreen title="REPORTS">
      <PhoneReports />
    </PhoneScreen>
  );
}
