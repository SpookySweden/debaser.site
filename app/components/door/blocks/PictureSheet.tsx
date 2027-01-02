'use client';

import { useState } from 'react';
import type { Picture } from '../../../lib/door/try-store';
import DoorSheet from '../DoorSheet';
import { FaceLookUp } from '../LookUp';

export type Held = { id: string; src: string; title: string };

/** The picture of a block: one of one's own, or another, looked up or sent. One looked up is kept when the sheet is shut, so that only the last one chosen is. */
export default function PictureSheet({ pictures, taken, onTake, onKeep, onFault, onClose }: { pictures: readonly Held[]; taken: string | null; onTake: (id: string) => void; onKeep: (picture: Picture) => Promise<string>; onFault: (words: string) => void; onClose: () => void }) {
  const [found, setFound] = useState<Picture | null>(null);
  const shut = () => {
    onClose();
    if (found === null) return;
    void onKeep(found).then(onTake, (wrong) => onFault(wrong instanceof Error ? wrong.message : 'That picture was not kept. Take another.'));
  };
  return (
    <DoorSheet title="A PICTURE" onClose={shut}>
      {pictures.length === 0 ? null : (
        <div className="door-blocks-mine" role="group" aria-label="Your own pictures">
          {pictures.map((each, index) => (
            <button
              key={each.id}
              type="button"
              aria-pressed={found === null && each.id === taken}
              aria-label={each.title || `Your picture ${index + 1}`}
              onClick={() => {
                setFound(null);
                onTake(each.id);
              }}
              data-blocks-picture={each.id}
              data-explain="Puts this picture of yours in the block."
            >
              {/* One's own picture, shown from where it lies. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={each.src} alt="" loading="lazy" draggable={false} referrerPolicy="no-referrer" />
            </button>
          ))}
        </div>
      )}
      <FaceLookUp taken={found} onTake={setFound} />
    </DoorSheet>
  );
}
