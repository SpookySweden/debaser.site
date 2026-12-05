import PhoneDesk from '../../components/phone/PhoneDesk';
import PhoneLinks from '../../components/phone/PhoneLinks';
import PhoneScreen from '../../components/phone/PhoneScreen';

export const metadata = { title: 'YOUR DESK | DEBASER' };

/**
 * YOUR DESK on the phone (step 11a, feature 27): what is waiting for you, as the desktop's DESK window shows it, its
 * sections as cards. A desk asked for on a phone screen (`openDesk`, a `?desk=1` link) lands here (PhoneWindowBridge,
 * phoneHref).
 */
export default function PhoneDeskPage() {
  return (
    <PhoneScreen title="YOUR DESK">
      <PhoneLinks className="phone-desk">
        <PhoneDesk />
      </PhoneLinks>
    </PhoneScreen>
  );
}
