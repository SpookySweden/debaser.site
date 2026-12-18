import { existsSync } from 'node:fs';
import path from 'node:path';
import { SHARE_PICTURE } from './share-meta';

/**
 * True when the share picture is on disk under `root` (the project root; `process.cwd()` on the server). It looks in the folder the
 * art route reads (`app/assets/[...path]/route.ts`: `assets/`), so a link never names a picture that would answer 404.
 * Server-side by use: only app/layout.tsx imports it.
 */
export function sharePictureOn(root: string): boolean {
  return existsSync(path.join(root, SHARE_PICTURE));
}
