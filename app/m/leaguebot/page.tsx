import { Suspense } from 'react';
import LeagueBot from '../../components/LeagueBot';
import PhoneLinks from '../../components/phone/PhoneLinks';
import PhoneScreen from '../../components/phone/PhoneScreen';

export const metadata = { title: 'LEAGUEBOT | DEBASER' };

/**
 * LEAGUEBOT on the phone (step 11c, feature 31): the desktop page's own LeagueBot, unchanged, full width. The player
 * looked at rides the address as on the desktop (`?id=Name%23TAG&server=EUW`; a phone asking for /leaguebot with them
 * lands here with them), and LeagueBot writes it from the page it is on, so it stays on /m/leaguebot. Its tabs are
 * pressed, not swiped (swiping needs LeagueBot.tsx, LEAGUEBOT's own lane).
 */
export default function PhoneLeagueBotPage() {
  return (
    <PhoneScreen title="LEAGUEBOT">
      <PhoneLinks className="phone-leaguebot">
        <Suspense fallback={null}>
          <LeagueBot />
        </Suspense>
      </PhoneLinks>
    </PhoneScreen>
  );
}
