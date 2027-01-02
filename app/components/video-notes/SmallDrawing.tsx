'use client';

import { useEffect, useRef } from 'react';
import { paint, type Drawing } from '../../lib/video-notes/drawing';
import { inkColours } from './Sheet';

const WIDTH = 128;

/** A drawing in the list of notes, to know it by: the lines alone, on a dark plate the shape of the picture. */
export default function SmallDrawing({ drawing }: { drawing: Drawing }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const height = Math.round(WIDTH / drawing.shape);
  useEffect(() => {
    const context = canvas.current?.getContext('2d') ?? null;
    if (context === null) return;
    context.clearRect(0, 0, WIDTH, height);
    paint(context, WIDTH, height, drawing, inkColours());
  }, [drawing, height]);
  return <canvas ref={canvas} width={WIDTH} height={height} role="img" aria-label="Your drawing" className="shrink-0 bg-ink-plate" />;
}
