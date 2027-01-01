'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import type { By } from '../../lib/backdrops/cyclical/cloth-live';
import type { ClothAsked, ClothSaid } from '../../lib/backdrops/cyclical/cloth.worker';
import { PLATE_ON_BLACK } from '../../lib/ui/controls';
import { explain } from '../../lib/ui/explain';
import { wearBackdrop } from '../../lib/ui/backdrop-slot';

/** Which cloth: its number and the version of its files. */
const CLOTH = '/api/omega/cloth/90-1';
/** Screen dots a cell, as OMEGA's own picture on a large window; never more cells across than this. */
const CELL = 3;
const MOST = 640;
/** Where a computer doesn't hold that evenly: larger dots, up to so large, until the picture has no more cells than this. */
const LARGEST = 6;
const ENOUGH = 384 * 216;
/** That it takes them is kept for the next visit, and tried anew after so long: something else may have been at work on the computer that day. */
const KEPT = 'debaser.site.approach.larger-dots.v1';
const KEPT_FOR = 30 * 24 * 3600 * 1000;
function larger(): boolean { try { const since = Date.now() - Number(window.localStorage.getItem(KEPT) ?? NaN); return since >= 0 && since < KEPT_FOR; } catch { return false; } }
function keepLarger(): void { try { window.localStorage.setItem(KEPT, String(Date.now())); } catch { /* a browser that keeps nothing: it will find out again */ } }

/** The picture's size for this window: whole screen dots a cell, so that no cell is squeezed. */
function sized(large: boolean): { cell: number; cells: number; high: number } {
  const at = (cell: number) => ({ cell, cells: Math.ceil(window.innerWidth / cell), high: Math.ceil(window.innerHeight / cell) });
  let now = at(Math.max(CELL, Math.ceil(window.innerWidth / MOST)));
  while (large && now.cell < LARGEST && now.cells * now.high > ENOUGH) now = at(now.cell + 1);
  return now;
}

/**
 * THE APPROACH under the visitor's own hand: the wheel goes in and out, a drag goes round the rope (so do the arrow keys). It fills
 * the window; everything is drawn on a thread of its own (`cloth.worker.ts`), so this only listens.
 */
export default function Approach({ threads }: { threads: () => { draw: Worker; post: Worker } }) {
  const box = useRef<HTMLDivElement>(null);
  const [said, setSaid] = useState<'coming' | 'open' | 'floor' | 'failed'>('coming');
  /** How much of the coarse web is here, in hundredths. */
  const [here, setHere] = useState(0);
  /** What drew until it was taken away (a card can be): it begins anew with the next way. */
  const [after, setAfter] = useState<By | null>(null);

  // The moving background rests while this is open (worn, never saved): it lies hidden under the picture and would only cost.
  useEffect(() => { wearBackdrop('tile'); return () => wearBackdrop(null); }, []);

  useEffect(() => {
    const holder = box.current;
    if (holder === null) return undefined;
    const canvas = document.createElement('canvas');
    canvas.className = 'block max-w-none cursor-grab touch-none active:cursor-grabbing';
    canvas.style.imageRendering = 'pixelated';
    canvas.style.visibility = 'hidden'; // (until its dots are the right ones for this computer)
    canvas.setAttribute('aria-hidden', 'true');
    holder.prepend(canvas);
    let gone = false;
    const fail = () => { if (!gone) setSaid('failed'); };
    let large = larger();
    let size = sized(large);
    const fit = () => { holder.dataset.dots = String(size.cell); canvas.style.width = `${size.cells * size.cell}px`; canvas.style.height = `${size.high * size.cell}px`; };
    fit();
    if (typeof canvas.transferControlToOffscreen !== 'function') { queueMicrotask(fail); return () => { gone = true; canvas.remove(); }; }
    const { draw, post } = threads();
    const tell = (asked: ClothAsked, give: Transferable[] = []) => draw.postMessage(asked, give);
    const pipe = new MessageChannel();
    post.postMessage({ port: pipe.port2 }, [pipe.port2]);
    draw.onerror = fail;
    post.onerror = fail;
    let open: By | null = null;
    const resize = () => { size = sized(large); fit(); tell({ kind: 'size', cells: size.cells, high: size.high }); };
    draw.onmessage = (e: MessageEvent<ClothSaid>) => {
      if (gone) return;
      // (Once: with the larger dots it stays, and a window so small that they change nothing is left as it is.)
      if (e.data.kind === 'coming') { setHere(Math.floor(e.data.part * 100)); return; }
      if (e.data.kind === 'larger') { if (!large && sized(true).cell > size.cell) { large = true; if (e.data.seen) keepLarger(); resize(); } return; }
      if (e.data.kind === 'open') { open = e.data.by; canvas.style.visibility = ''; holder.dataset.first = e.data.first.toFixed(1); setSaid(open === 'kernel' ? 'floor' : 'open'); holder.dataset.by = e.data.by; holder.dataset.why = e.data.why; }
      else if (e.data.kind === 'failed') {
        holder.dataset.why = e.data.why;
        if (open !== null && open !== 'kernel') { setSaid('coming'); setAfter(open); } else fail(); }
    };
    const off = canvas.transferControlToOffscreen();
    const asks = new URLSearchParams(window.location.search).get('by');
    tell({ kind: 'open', canvas: off, base: new URL(CLOTH, window.location.href).href, post: pipe.port1, cells: size.cells, high: size.high, by: after === null && (asks === 'compute' || asks === 'card' || asks === 'kernel') ? asks : null, after }, [off, pipe.port1]);

    const wheel = (e: WheelEvent) => { if (e.ctrlKey) return; e.preventDefault(); tell({ kind: 'wheel', by: e.deltaMode === 1 ? e.deltaY * 33 : e.deltaMode === 2 ? e.deltaY * 400 : e.deltaY }); };
    const at = (e: PointerEvent) => ({ x: e.clientX / window.innerHeight, y: e.clientY / window.innerHeight, when: e.timeStamp });
    let held = -1;
    const press = (e: PointerEvent) => { if (held >= 0 || e.button !== 0) return; held = e.pointerId; canvas.setPointerCapture(held); tell({ kind: 'press', ...at(e) }); };
    const drag = (e: PointerEvent) => { if (e.pointerId === held) tell({ kind: 'drag', ...at(e) }); };
    const release = (e: PointerEvent) => { if (e.pointerId !== held) return; held = -1; tell({ kind: 'release', when: e.timeStamp }); };
    const key = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const by = e.key === 'ArrowUp' ? -100 : e.key === 'ArrowDown' ? 100 : 0;
      const round = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
      if (by !== 0) tell({ kind: 'wheel', by }); else if (round !== 0) tell({ kind: 'round', by: round * 6 }); else return;
      e.preventDefault();
    };
    const seen = () => tell({ kind: 'rest', on: document.hidden });
    holder.addEventListener('wheel', wheel, { passive: false });
    canvas.addEventListener('pointerdown', press);
    canvas.addEventListener('pointermove', drag);
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointercancel', release);
    window.addEventListener('keydown', key);
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', seen);
    return () => {
      gone = true;
      holder.removeEventListener('wheel', wheel);
      window.removeEventListener('keydown', key);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', seen);
      draw.terminate();
      post.terminate();
      canvas.remove();
    };
  }, [after, threads]);

  const there = said === 'open' || said === 'floor';
  return (
    <div ref={box} className="fixed inset-0 z-overlay overflow-hidden bg-hardware select-none" role="application" aria-label="The approach to a great rope of the web. Wheel or up and down: in and out. Drag or left and right: round the rope." data-said={said}>
      <h1 className="sr-only">THE APPROACH</h1>
      <div className="absolute bottom-2 left-2 flex items-center gap-2 text-label text-ink-bar">
        <Link href="/" className={PLATE_ON_BLACK} {...explain('Goes back to the front page of the site.', 'The web fills the whole window here, so the site\'s own bar is not there to leave by.')}>[ BACK ]</Link>
        {there ? <p role="status">WHEEL: IN AND OUT. DRAG: ROUND THE ROPE.</p> : null}
      </div>
      {there ? null : (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-6 p-6 text-center text-ink-bar">
          <p role="status" className="text-4xl">{said === 'failed' ? 'THE WEB DID NOT COME. TRY AGAIN IN A MOMENT.' : 'THE WEB IS COMING...'}</p>
          {said === 'coming' ? (
            <>
              <span role="progressbar" aria-label="How much of the web is here" aria-valuemin={0} aria-valuemax={100} aria-valuenow={here} className="block h-6 w-full max-w-xl border border-ink-bar">
                <span className="block h-full bg-sun" style={{ width: `${here}%` }} />
              </span>
              <p className="text-headline">{here < 100 ? `${here} OF 100` : 'IT IS HERE. YOUR COMPUTER MAKES READY TO DRAW IT.'}</p>
            </>
          ) : null}
        </div>
      )}
    </div>
  );
}
