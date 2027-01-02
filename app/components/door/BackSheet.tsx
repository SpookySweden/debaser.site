'use client';

import { comeIn } from '../../lib/door/try-store';
import type { Person } from '../../lib/door/try-people';
import DoorSheet from './DoorSheet';
import { Keys } from './walk';

/** For somebody who has been here before: the ways back in. In the sketch everybody who comes back is the one they named, or SOL. */
export default function BackSheet({ who, onClose }: { /** In the sketch: who they are. */ who: Person | null; onClose: () => void }) {
  return (
    <DoorSheet title="WELCOME BACK" onClose={onClose}>
      <p className="door-read">Come in with your key.</p>
      {who === null ? null : <p className="door-example">EXAMPLE. HERE YOU COME BACK AS {who.name}.</p>}
      <Keys way="back" onDone={() => who !== null && comeIn({ name: who.name, dye: who.dye, picture: who.picture, words: who.words, song: who.song })} />
    </DoorSheet>
  );
}
