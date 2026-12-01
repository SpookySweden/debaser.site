import PhoneScreen from '../../components/phone/PhoneScreen';
import PhoneSettings from '../../components/phone/PhoneSettings';

export const metadata = { title: 'SETTINGS | DEBASER' };

export default function PhoneSettingsPage() {
  return (
    <PhoneScreen title="SETTINGS">
      <PhoneSettings />
    </PhoneScreen>
  );
}
