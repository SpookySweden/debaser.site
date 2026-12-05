import Link from 'next/link';
import PhoneArtSlot from './PhoneArtSlot';

/**
 * What a phone address shows when the phone has no screen for it (SPEC-android-app.md: "A screen not built yet for the
 * phone is never missing"; step 12, "desktop only, said honestly"). The places left are the ones Luke kept on the
 * desktop for now (BEATBOX and ANIMATE, Q12; BROWSER, Q13: "an honest note; no promise"), so the card promises nothing:
 * it says the place is made for a computer and offers its desktop page, which a phone shows zoomed out.
 * The key is a plain link, no saved choice: the proxy never forwards a desktop address whose phone screen is not built,
 * so the desktop page opens and stays (the coordinator, 2026-12-01). Only DESKTOP VIEW and PHONE VIEW save a choice.
 *
 * With no place (an /m address typed in or shared that no place owns) it says there is nothing there and offers HOME.
 */
export default function DesktopOnlyCard({ label, desktop }: { label?: string; desktop?: string }) {
  if (label === undefined || desktop === undefined) {
    return (
      <section className="phone-card" aria-label="No phone page at this address">
        <PhoneArtSlot src="/assets/phone/desktop-only.png" size={160} />
        <h2 className="phone-card-title">NOTHING HERE</h2>
        <p className="phone-card-words">There is no phone page at this address. HOME has every place the phone reaches.</p>
        <Link href="/m" className="phone-key phone-key-main" data-explain="Goes to HOME, the phone's first screen, with a tile for every place.">
          GO HOME
        </Link>
      </section>
    );
  }
  return (
    <section className="phone-card" aria-label={`${label}: desktop only for now`}>
      <PhoneArtSlot src="/assets/phone/desktop-only.png" size={160} />
      <h2 className="phone-card-title">DESKTOP ONLY FOR NOW</h2>
      <p className="phone-card-words">
        {label} is made for a computer: a big screen, a mouse, a keyboard. It stays on the desktop for now, and its desktop page works here too, shown small.
      </p>
      <Link href={desktop} className="phone-key phone-key-main" data-explain="Opens the desktop version of this page, shown small; the phone layout stays your choice for the rest.">
        OPEN THE DESKTOP {label}
      </Link>
    </section>
  );
}
