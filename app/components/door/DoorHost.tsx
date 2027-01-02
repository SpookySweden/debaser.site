'use client';

import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import { useSketch } from '../../lib/door/try-store';
import { wayOf } from '../../lib/door/ways';

const DoorStage = dynamic(() => import('./DoorStage'), { ssr: false });
const RealDoor = dynamic(() => import('./RealDoor'), { ssr: false });

/**
 * Where the door stands, over every page (the phone's and the desktop's). Draws nothing and fetches nothing without `?try=` in
 * the address: the sketches of the door are seen by nobody else (`app/lib/door/try-store.ts`).
 */
export default function DoorHost() {
  const pathname = usePathname();
  const { which } = useSketch();
  if (which === null) return null;
  return (
    <>
      {which === 'real' ? <RealDoor /> : null}
      <DoorStage pathname={pathname} way={wayOf(pathname, window.location.search, window.location.hash)} />
    </>
  );
}
