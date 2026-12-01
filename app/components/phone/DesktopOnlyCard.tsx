import { switchHref } from '../../lib/phone/layout-choice';
import PhoneArtSlot from './PhoneArtSlot';

/**
 * What a phone address shows while its screen is not drawn for the phone yet (SPEC-android-app.md: "A screen not built
 * yet for the phone is never missing"). It says so, and offers the desktop page, which a phone shows zoomed out.
 * The key goes through the switch, so once the proxy lands (step 3) it does not send the reader straight back here.
 */
export default function DesktopOnlyCard({ label, desktop }: { label: string; desktop: string }) {
  return (
    <section className="phone-card" aria-label={`${label}: desktop only for now`}>
      <PhoneArtSlot src="/assets/phone/desktop-only.png" size={160} />
      <h2 className="phone-card-title">DESKTOP ONLY FOR NOW</h2>
      <p className="phone-card-words">
        {label} has no phone screen yet. It is being made. Until then the desktop page works here too, shown small.
      </p>
      <a href={switchHref('desktop', desktop)} className="phone-key phone-key-main" data-explain="Opens the desktop version of this page, shown small, and remembers that you chose the desktop site.">
        OPEN THE DESKTOP {label}
      </a>
    </section>
  );
}
