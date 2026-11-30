'use client';

import { useEffect } from 'react';
import { initBackdrop } from '../lib/ui/backdrop-slot';
import { initConstitution } from '../lib/ui/constitution-slot';
import { initCursor } from '../lib/ui/cursor-slot';
import { initTheme } from '../lib/ui/theme-slot';

/**
 * Puts the reader's theme on the document, once, as the shell mounts.
 *
 * It draws nothing and is rendered for its effect: a theme is CSS custom properties on `<html>`, so
 * there is no markup to put on the page. It mounts as high as React allows - in `layout.tsx`, beside
 * the providers - so the write happens as early in the client's life as anything can.
 *
 * It is a component rather than a call inside the layout because `layout.tsx` is a server component
 * and this needs `document`. The first paint has already happened in the default colours by the time
 * this runs, which is a real one-frame flash for anybody on the dark theme; `theme-slot.ts` records
 * why that trade was taken rather than worked around.
 */
export default function ThemeHost() {
  useEffect(() => initTheme(), []);
  // The reader's cursor rides along: it is one attribute on <html>, chosen in the same window.
  useEffect(() => initCursor(), []);
  // ...and the background behind the window (AQUARIUM or TILE), the same kind of attribute.
  useEffect(() => initBackdrop(), []);
  // ...and the constitution, what the surfaces are made of (SPEC-constitution.md): one more attribute on <html>.
  useEffect(() => initConstitution(), []);

  return null;
}
