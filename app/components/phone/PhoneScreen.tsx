'use client';

import { useRouter } from 'next/navigation';

/**
 * One phone screen with its title line (SPEC-android-app.md, BACK): every screen but HOME has a ◀ key top-left that does
 * what Android's back gesture does, the browser's own back; opened from a link with nothing behind it, it goes HOME.
 */
export default function PhoneScreen({ title, children }: { title: string; children: React.ReactNode }) {
  const router = useRouter();
  const back = () => {
    if (window.history.length > 1) router.back();
    else router.push('/m');
  };

  return (
    <main className="phone-screen">
      <div className="phone-title-line">
        <button type="button" className="phone-back-key" onClick={back} aria-label="Back" data-explain="Goes back to the screen you came from, or home if there is none.">
          ◀
        </button>
        <h1 className="phone-title">{title}</h1>
      </div>
      {children}
    </main>
  );
}
