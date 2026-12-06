'use client';

import { useMemo, useState } from 'react';
import { getEngine } from '../../lib/animate/engine';
import { chooseSquare, MAX_PIXEL_SIDE, PIXEL_SIZES, slotChoices, slotFileName, typeSide, type NewPixelForm } from '../../lib/animate/pixel';
import { artNotDrawn, artOnDisk } from '../../lib/ui/art/on-disk';
import { ART_SLOTS, naturalSize } from '../../lib/ui/art/slots';
import { PLATE_MEDIUM, PLATE_PRESSED } from '../../lib/ui/controls';
import { explain } from '../../lib/ui/explain';

/** What the build knows of a slot's file: there (true), looked for and missing (false), or not watched (null). */
function onDisk(path: string): boolean | null {
  const served = `/${path}`;
  if (artOnDisk(served)) return true;
  if (artNotDrawn(served)) return false;
  return null;
}

function SideField({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return (
    <label className="flex flex-col gap-0.5">
      {label}
      <input
        type="number"
        value={value}
        min={1}
        max={MAX_PIXEL_SIDE}
        aria-label={`${label} in pixels`}
        onChange={(event) => onChange(Math.max(1, Math.min(MAX_PIXEL_SIDE, Math.round(Number(event.target.value)) || 1)))}
        className="frame w-20 bg-paper px-1 py-0.5 font-mono text-key text-ink outline-none focus:outline-2 focus:outline-dotted focus:outline-focus-ring"
      />
    </label>
  );
}

/**
 * NEW PROJECT's PIXEL side (SPEC-pixel-mode.md): a square size in one press, any width and height up to 512, or DRAW FOR A SLOT, which
 * makes a canvas at exactly the size `npm run art` checks that slot's file against and names it after the slot. It only makes an empty
 * canvas: the drawing is the person's, and placing the file in the site stays a session's job.
 */
export default function AnimateNewPixel({ onMade }: { onMade: () => void }) {
  const [size, setSize] = useState<NewPixelForm>({ width: 64, height: 64, square: null });
  const [slotsOpen, setSlotsOpen] = useState(false);
  const slots = useMemo(() => (slotsOpen ? slotChoices(ART_SLOTS, naturalSize, onDisk) : []), [slotsOpen]);
  const make = (name: string, width: number, height: number, slot: { id: string; file: string } | null = null) => void getEngine().newPixelProject(name, width, height, slot).then(onMade);

  return (
    <div className="mb-2 flex flex-col gap-2" data-animate-new-pixel>
      <div className="flex flex-wrap items-center gap-1">
        {PIXEL_SIZES.map((n) => (
          <button
            key={n}
            type="button"
            className={size.square === n ? PLATE_PRESSED : PLATE_MEDIUM}
            aria-pressed={size.square === n}
            data-animate-pixel-size={n}
            onClick={() => {
              setSize(chooseSquare(n));
              make(`PIXEL ${n}`, n, n);
            }}
{...explain(`Starts a new pixel project ${n} by ${n} pixels.`, 'The one you are in is saved in this browser first.')}>
            [ {n} ]
          </button>
        ))}
      </div>
      <form
        className="flex flex-wrap items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          make(`PIXEL ${size.width} X ${size.height}`, size.width, size.height);
        }}
      >
        <SideField label="WIDE" value={size.width} onChange={(width) => setSize(typeSide(size, 'width', width))} />
        <SideField label="TALL" value={size.height} onChange={(height) => setSize(typeSide(size, 'height', height))} />
        <button type="submit" className={PLATE_MEDIUM} {...explain('Starts a new pixel project at the width and height typed beside it, up to 512 a side.', 'The one you are in is saved in this browser first.')}>
          [ NEW PIXEL ]
        </button>
      </form>
      <div>
        <button type="button" className={slotsOpen ? PLATE_PRESSED : PLATE_MEDIUM} aria-pressed={slotsOpen} aria-expanded={slotsOpen} onClick={() => setSlotsOpen(!slotsOpen)} {...explain('Lists the places on the site that take a drawing of yours, each with the exact size its file must be.', 'Choosing one opens a canvas at that size, named after it.')}>
          [ DRAW FOR A SLOT ]
        </button>
      </div>
      {slotsOpen && (
        <ul className="flex max-h-72 flex-col gap-1 overflow-y-auto" data-animate-slot-list>
          {slots.map((slot) => (
            <li key={slot.id} className="flex flex-wrap items-center gap-2" data-animate-slot={slot.id}>
              <span className="min-w-0 flex-1">
                <span className="block truncate">
                  {slot.label.toUpperCase()}
                  {slot.waiting === true && <span className="text-accent-ink"> WAITING</span>}
                </span>
                <span className="block truncate font-mono text-label">
                  {slot.file} {slot.width} x {slot.height}
                </span>
              </span>
              <button type="button" className={PLATE_MEDIUM} onClick={() => make(slot.label.toUpperCase(), slot.width, slot.height, { id: slot.id, file: slotFileName(slot.file) })} {...explain(`Opens a new ${slot.width} by ${slot.height} pixel canvas for ${slot.label.toLowerCase()}.`, `Its file is ${slot.file}; once drawn, a session places it in the site.`)}>
                [ DRAW ]
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
