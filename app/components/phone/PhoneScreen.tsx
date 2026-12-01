'use client';

import { useRouter } from 'next/navigation';

/**
 * A screen's title line (SPEC-android-app.md, BACK): every screen but HOME has a ◀ key top-left that does what Android's
 * back gesture does, the browser's own back; opened from a link with nothing behind it, it goes HOME.
 */
export function PhoneTitleLine({ title }: { title: string }) {
  const router = useRouter();
  const back = () => {
    if (window.history.length > 1) router.back();
    else router.push('/m');
  };

  return (
    <div className="phone-title-line">
      <button type="button" className="phone-back-key" onClick={back} aria-label="Back" data-explain="Goes back to the screen you came from, or home if there is none.">
        ◀
      </button>
      <h1 className="phone-title">{title}</h1>
    </div>
  );
}

/** One phone screen with its title line. */
/**
 * `fill`: the screen fills the room between the top line and the foot and does not scroll as a page; what is inside lays
 * out its own scrolling part (MEDIA: the search stays put and only the cards scroll, so a video in a card is cut at the
 * pane's edges and never shows over the bars).
 */
export default function PhoneScreen({ title, children, fill = false }: { title: string; children: React.ReactNode; fill?: boolean }) {
  return (
    <main className={fill ? 'phone-screen phone-screen-fill' : 'phone-screen'}>
      <PhoneTitleLine title={title} />
      {children}
    </main>
  );
}
