import { NextResponse } from 'next/server';
import { musicTabAddress } from '../../lib/phone/music/tabs';

/**
 * QUEUE has its own tile on HOME (the desktop's side panel has its own QUEUE key), but on the phone it is a tab of MY
 * MUSIC (SPEC-android-app.md, step 5): its address forwards to that tab. A forward, not a page, so it needs no phone frame
 * of its own; the Location is the path alone, as `/m/switch` sends it (behind the tunnel the server is asked at localhost).
 */
export function GET() {
  return new NextResponse(null, { status: 307, headers: { Location: musicTabAddress('queue') } });
}
