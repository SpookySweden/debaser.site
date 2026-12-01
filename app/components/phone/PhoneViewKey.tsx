import { switchHref } from '../../lib/phone/layout-choice';
import { PHONE_ROOT } from '../../lib/phone/paths';
import { explain } from '../../lib/ui/explain';

/**
 * PHONE VIEW, on the desktop's title bar beside the account door (SPEC-android-app.md, seam S4): back to the phone layout,
 * remembered. Shown only on a touch screen (`pointer-coarse`: a phone or tablet's finger, not a mouse or a touch laptop's
 * trackpad). Not "at phone width": a phone shows the desktop at 1280 wide (Luke, 2026-11-02), so width never says phone
 * here. Words only, no drawn icon. A plain link: the switch sets the choice on the server and opens HOME.
 */
export default function PhoneViewKey() {
  return (
    <a
      href={switchHref('phone', PHONE_ROOT)}
      className="hidden shrink-0 key px-1.5 py-0 text-key font-bold active:translate-y-press active:bg-bubble active:text-ink-plate pointer-coarse:inline-flex"
      {...explain('Switches this phone to the phone layout, made for a small screen and thumbs, and keeps it.', 'DESKTOP VIEW in the phone settings comes back here.')}
    >
      [ PHONE VIEW ]
    </a>
  );
}
