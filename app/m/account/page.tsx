import PhoneAccount from '../../components/phone/PhoneAccount';
import PhoneScreen from '../../components/phone/PhoneScreen';

export const metadata = { title: 'ACCOUNT | DEBASER' };

export default function PhoneAccountPage() {
  return (
    <PhoneScreen title="ACCOUNT">
      <PhoneAccount />
    </PhoneScreen>
  );
}
