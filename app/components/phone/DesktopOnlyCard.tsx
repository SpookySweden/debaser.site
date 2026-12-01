import Link from 'next/link';
import PhoneArtSlot from './PhoneArtSlot';

/**
 * What a phone address shows while its screen is not drawn for the phone yet (SPEC-android-app.md: "A screen not built
 * yet for the phone is never missing"). It says so, and offers the desktop page, which a phone shows zoomed out.
 * The key is a plain link, no saved choice: the proxy never forwards a desktop address whose phone screen is not built,
 * so the desktop page opens and stays (the coordinator, 2026-12-01). Only DESKTOP VIEW and PHONE VIEW save a choice.
 */
export default function DesktopOnlyCard({ label, desktop }: { label: string; desktop: string }) {
  return (
    <section className="phone-card" aria-label={`${label}: desktop only for now`}>
      <PhoneArtSlot src="/assets/phone/desktop-only.png" size={160} />
      <h2 className="phone-card-title">DESKTOP ONLY FOR NOW</h2>
      <p className="phone-card-words">
        {label} has no phone screen yet. It is being made. Until then the desktop page works here too, shown small.
      </p>
      <Link href={desktop} className="phone-key phone-key-main" data-explain="Opens the desktop version of this page, shown small; the phone layout stays your choice for the rest.">
        OPEN THE DESKTOP {label}
      </Link>
    </section>
  );
}
