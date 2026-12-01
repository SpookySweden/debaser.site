import type { Metadata, Viewport } from 'next';
import PhoneShell from '../components/phone/PhoneShell';
import './phone.css';

/**
 * The phone's own layout (SPEC-android-app.md, card R1130-71). Everything under `/m` is drawn for a phone: one thing at a
 * time, thumbs, the back gesture. The data is the desktop's own (the providers in `app/layout.tsx` wrap this too); only
 * the drawing differs. The desktop furniture (the music bar, the docked windows, the moving backgrounds) is left out on
 * these addresses by `DesktopOnly` in the root layout, and `PhoneShell` draws the phone's: the top line, the music bar, the
 * video tile and the thumb bar. The one video layer (`FloatingPlayer`) stays on: a phone card's PLAY and a room video use
 * it, held over a box in the card or in the video tile.
 */
export const metadata: Metadata = {
  title: 'DEBASER',
};

/**
 * The desktop fixes the page at 1280 wide so a phone shows it zoomed out (Luke, 2026-11-02). These screens are the phone
 * design that decision was waiting for, so here the page is the phone's own width. A segment's `viewport` replaces the
 * root's for the keys it names (Next merges them per segment, the nearest wins).
 * `interactiveWidget: 'resizes-content'`: when the keyboard opens the page itself gets shorter, so a writing box at the
 * bottom rides on top of the keyboard instead of under it.
 */
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  interactiveWidget: 'resizes-content',
};

export default function PhoneLayout({ children }: LayoutProps<'/m'>) {
  return (
    <div className="phone-root">
      <PhoneShell>{children}</PhoneShell>
    </div>
  );
}
