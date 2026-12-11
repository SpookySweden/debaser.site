'use client';

/**
 * The SHARE LINK page's bare player (SPEC-pixel-mode.md "SHARE LINK", push 5 stage D): the one shared drawing, as it was when shared, with
 * PLAY, a frame at a time and the speed, as many whole times its size as fit the window ([ 1X ] for its own size), its keys beside it on a
 * wide screen so the drawing has the window's whole height. DOWNLOAD GIF / PNG only when its owner allowed it (whatever is on screen can
 * still be screenshotted: "no download" means no key, not a lock). A wrong or turned-off link says THIS LINK IS OFF and reads no file.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../AuthProvider';
import { shareVisitorFor } from '../../lib/animate/animate-source';
import { drawSharedFrame, loadSharedDrawing, sharedFit, sharedFrameCount, sharedGif, sharedScale, type SharedResult } from '../../lib/animate/share-player';
import { PLATE_MEDIUM, PLATE_PRESSED } from '../../lib/ui/controls';
import { explain } from '../../lib/ui/explain';

const SPEEDS = [
  { value: 0.5, word: 'HALF' },
  { value: 1, word: 'NORMAL' },
  { value: 2, word: 'DOUBLE' },
] as const;

/** What a download is made to fit, and the drawing on the page until the room for it is measured. */
const FIT = 640;
/** The page's own padding under the player (SiteWindow's and the share page's), so a drawing that fits never makes the page scroll. */
const UNDER = 36;
/** The line round the drawing, both sides. */
const EDGES = 4;
const LEAST = 200;

function download(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

const fileName = (name: string) => name.replace(/[^A-Za-z0-9 _-]+/g, '').trim().replace(/\s+/g, '-').toLowerCase() || 'drawing';

export default function AnimateSharePlayer({ token }: { token: string }) {
  const { status, usingMockAuth } = useAuth();
  const visitor = useMemo(() => (status === 'loading' ? undefined : shareVisitorFor(usingMockAuth)), [status, usingMockAuth]);
  const [result, setResult] = useState<SharedResult | null>(null);
  const [frame, setFrame] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState<number>(1);
  const [room, setRoom] = useState<{ across: number; down: number } | null>(null);
  const [ownSize, setOwnSize] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const player = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const keys = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (visitor === undefined || visitor === null) return;
    let live = true;
    loadSharedDrawing(visitor, token)
      .then((found) => live && setResult(found))
      .catch(() => live && setResult({ kind: 'broken', why: 'THAT LINK COULD NOT BE OPENED' }));
    return () => {
      live = false;
    };
  }, [visitor, token]);

  const drawing = result?.kind === 'ready' ? result.drawing : null;
  const count = drawing === null ? 1 : sharedFrameCount(drawing);
  const fit = drawing === null ? 1 : sharedFit(drawing, room?.across ?? FIT, room?.down ?? FIT);
  const scale = ownSize ? 1 : fit;

  // The room for the drawing: the page's visible part (the window's scrolling pane, not the screen: the music bar and the dock cover the
  // rest), less the keys, which are beside it or, on a narrow screen, above and below it.
  useEffect(() => {
    const outer = player.current;
    if (drawing === null || outer === null) return;
    const pane = outer.closest<HTMLElement>('[data-scroll-pane]');
    const measure = () => {
      const beside = getComputedStyle(outer).gridTemplateColumns.split(' ').length > 1;
      const foot = pane?.getBoundingClientRect().bottom ?? window.innerHeight;
      const top = outer.getBoundingClientRect().top + (pane?.scrollTop ?? window.scrollY);
      const around = beside ? 0 : outer.offsetHeight - (box.current?.offsetHeight ?? 0);
      const across = outer.clientWidth - EDGES - (beside ? (keys.current?.offsetWidth ?? 0) + parseFloat(getComputedStyle(outer).columnGap) : 0);
      const down = Math.max(LEAST, foot - top - around - EDGES - UNDER);
      setRoom((was) => (was !== null && Math.abs(was.across - across) < 2 && Math.abs(was.down - down) < 2 ? was : { across, down }));
    };
    const watch = new ResizeObserver(measure);
    watch.observe(outer);
    if (pane !== null) watch.observe(pane);
    window.addEventListener('resize', measure);
    return () => {
      watch.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [drawing]);

  useEffect(() => {
    if (drawing === null || canvas.current === null) return;
    // Drawn at its own size, then enlarged by whole times with hard edges.
    const sheet = drawSharedFrame(drawing, frame, Math.min(1, scale));
    const times = Math.max(1, scale);
    const target = canvas.current;
    target.width = sheet.width * times;
    target.height = sheet.height * times;
    const ctx = target.getContext('2d');
    if (ctx === null) return;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sheet, 0, 0, target.width, target.height);
  }, [drawing, frame, scale]);

  useEffect(() => {
    if (drawing === null || !playing || count < 2) return;
    const timer = setInterval(() => setFrame((at) => (at + 1) % count), 1000 / (Math.max(1, drawing.project.fps) * speed));
    return () => clearInterval(timer);
  }, [drawing, playing, speed, count]);

  if (visitor === undefined || (visitor !== null && result === null)) {
    return <p role="status" data-animate-share="loading">OPENING THE LINK...</p>;
  }
  if (visitor === null) {
    return (
      <p role="status" data-animate-share="not-on">
        SHARE LINKS ARE NOT ON YET.
      </p>
    );
  }
  if (result === null || result.kind === 'off') {
    return (
      <p role="status" data-animate-share="off">
        THIS LINK IS OFF.
      </p>
    );
  }
  if (result.kind === 'busy') {
    return (
      <p role="status" data-animate-share="busy">
        THIS LINK IS VERY BUSY: TRY AGAIN IN A MINUTE.
      </p>
    );
  }
  if (result.kind === 'broken') {
    return (
      <p role="status" data-animate-share="broken">
        {result.why}
      </p>
    );
  }

  const { open } = result.drawing;
  const saveScale = sharedScale(result.drawing, FIT);
  const savePng = () =>
    void drawSharedFrame(result.drawing, frame, saveScale)
      .convertToBlob({ type: 'image/png' })
      .then((blob) => download(blob, `${fileName(open.name)}-${frame + 1}.png`));
  const step = (by: number) => {
    setPlaying(false);
    setFrame((at) => (at + by + count) % count);
  };
  return (
    <div ref={player} className="grid items-start justify-items-start gap-x-4 gap-y-2 text-key text-ink md:grid-cols-[minmax(0,max-content)_15rem] md:grid-rows-[auto_1fr]" data-animate-share="ready" data-animate-share-frame={frame}>
      <div className="min-w-0 md:col-start-2">
        <h2 className="text-title wrap-anywhere text-accent-ink">{open.name}</h2>
        <p>
          {open.width} x {open.height} · {count} {count === 1 ? 'FRAME' : 'FRAMES'} · {open.fps} A SECOND{open.pixel ? ' · PIXEL' : ''}
        </p>
      </div>
      <div ref={box} className="max-w-full overflow-auto border-line border-ink md:col-start-1 md:row-span-2 md:row-start-1" data-animate-share-scale={scale}>
        <canvas ref={canvas} role="img" aria-label={`${open.name}, frame ${frame + 1} of ${count}`} className="block" data-animate-share-canvas />
      </div>
      <div ref={keys} className="flex w-full flex-col items-start gap-2 md:col-start-2">
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className={PLATE_MEDIUM} data-animate-share-play onClick={() => setPlaying((on) => !on)} {...explain(playing ? 'Stops the drawing where it is.' : 'Plays the drawing round and round.', 'At the speed below.')}>
            {playing ? '[ PAUSE ]' : '[ PLAY ]'}
          </button>
          <button type="button" className={PLATE_MEDIUM} data-animate-share-back onClick={() => step(-1)} {...explain('Steps back one frame.', 'It stops playing.')}>
            [ &lt; ]
          </button>
          <button type="button" className={PLATE_MEDIUM} data-animate-share-next onClick={() => step(1)} {...explain('Steps on one frame.', 'It stops playing.')}>
            [ &gt; ]
          </button>
          <span aria-live="off">
            {frame + 1} / {count}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Speed">
          <span>SPEED</span>
          {SPEEDS.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={speed === option.value}
              className={speed === option.value ? PLATE_PRESSED : PLATE_MEDIUM}
              onClick={() => setSpeed(option.value)}
              {...explain(`Plays at ${option.word.toLowerCase()} speed.`, 'Only on this page.')}
            >
              [ {option.word} ]
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Size">
          <span>SIZE</span>
          <button type="button" aria-pressed={scale === 1} className={scale === 1 ? PLATE_PRESSED : PLATE_MEDIUM} data-animate-share-own onClick={() => setOwnSize(true)} {...explain('Shows the drawing at its own size.', 'One dot of it to one of the screen.')}>
            [ 1X ]
          </button>
          {fit !== 1 && (
            <button type="button" aria-pressed={!ownSize} className={ownSize ? PLATE_MEDIUM : PLATE_PRESSED} data-animate-share-fit onClick={() => setOwnSize(false)} {...explain('Shows the drawing as big as fits.', fit > 1 ? 'In whole steps, so it stays sharp.' : 'Shrunk to fit this window.')}>
              {fit > 1 ? `[ ${fit}X ]` : '[ FIT ]'}
            </button>
          )}
        </div>
        {open.allowDownload && (
          <div className="flex flex-wrap items-center gap-2" data-animate-share-downloads>
            <button type="button" className={PLATE_MEDIUM} onClick={() => download(sharedGif(result.drawing, saveScale), `${fileName(open.name)}.gif`)} {...explain('Saves the whole drawing as a GIF.', 'Its owner allowed downloads.')}>
              [ DOWNLOAD GIF ]
            </button>
            <button
              type="button"
              className={PLATE_MEDIUM}
              onClick={savePng}
              {...explain('Saves the frame on screen as a PNG.', 'Its owner allowed downloads.')}
            >
              [ DOWNLOAD PNG ]
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
