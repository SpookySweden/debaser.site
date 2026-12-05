import { startZip, stopZip } from '../../../lib/playlists/zip-route';

/** A playlist's songs as one zip, made on SERVER (app/lib/playlists/zip-route.ts). */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

export function POST(request: Request): Promise<Response> {
  return startZip(request);
}

export function DELETE(request: Request): Promise<Response> {
  return stopZip(request);
}
