'use client';

/**
 * The SHARE LINK page's bare player (SPEC-pixel-mode.md "SHARE LINK", push 5 stage D): the one shared drawing, as it was when shared, with
 * PLAY, a frame at a time and the speed. DOWNLOAD GIF / PNG only when its owner allowed it (whatever is on screen can still be
 * screenshotted: "no download" means no key, not a lock). A wrong or turned-off link says THIS LINK IS OFF and reads no file.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../AuthProvider';
import { shareVisitorFor } from '../../lib/animate/animate-source';
import { drawSharedFrame, loadSharedDrawing, sharedFrameCount, sharedGif, sharedScale, type SharedResult } from '../../lib/animate/share-player';
import { PLATE_MEDIUM, PLATE_PRESSED } from '../../lib/ui/controls';
import { explain } from '../../lib/ui/explain';

const SPEEDS = [
  { value: 0.5, word: 'HALF' },
  { value: 1, word: 'NORMAL' },
  { value: 2, word: 'DOUBLE' },
] as const;

const FIT = 640;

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
  const canvas = useRef<HTMLCanvasElement>(null);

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
  const scale = drawing === null ? 1 : sharedScale(drawing, FIT);

  useEffect(() => {
    if (drawing === null || canvas.current === null) return;
    const sheet = drawSharedFrame(drawing, frame, scale);
    const target = canvas.current;
    target.width = sheet.width;
    target.height = sheet.height;
    const ctx = target.getContext('2d');
    if (ctx === null) return;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sheet, 0, 0);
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
  const step = (by: number) => {
    setPlaying(false);
    setFrame((at) => (at + by + count) % count);
  };
  return (
    <div className="flex flex-col items-start gap-2 text-key text-ink" data-animate-share="ready" data-animate-share-frame={frame}>
      <h2 className="text-title text-accent-ink">{open.name}</h2>
      <p>
        {open.width} x {open.height} · {count} {count === 1 ? 'FRAME' : 'FRAMES'} · {open.fps} A SECOND{open.pixel ? ' · PIXEL' : ''}
      </p>
      <div className="max-w-full overflow-auto border-line border-ink">
        <canvas ref={canvas} role="img" aria-label={`${open.name}, frame ${frame + 1} of ${count}`} className="block" data-animate-share-canvas />
      </div>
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
      {open.allowDownload && (
        <div className="flex flex-wrap items-center gap-2" data-animate-share-downloads>
          <button type="button" className={PLATE_MEDIUM} onClick={() => download(sharedGif(result.drawing, scale), `${fileName(open.name)}.gif`)} {...explain('Saves the whole drawing as a GIF.', 'Its owner allowed downloads.')}>
            [ DOWNLOAD GIF ]
          </button>
          <button
            type="button"
            className={PLATE_MEDIUM}
            onClick={() => canvas.current?.toBlob((blob) => blob && download(blob, `${fileName(open.name)}-${frame + 1}.png`), 'image/png')}
            {...explain('Saves the frame on screen as a PNG.', 'Its owner allowed downloads.')}
          >
            [ DOWNLOAD PNG ]
          </button>
        </div>
      )}
    </div>
  );
}
