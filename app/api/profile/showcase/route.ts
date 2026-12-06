import { LOCAL_TRACKS } from '../../../lib/audio/tracks';
import { makeGuestReader } from '../../../lib/profile/showcase-guest';
import { makeShowcaseRoute } from '../../../lib/profile/showcase-route';

/** A profile's SHOWCASE, looked up as a signed-out guest (app/lib/profile/showcase-route.ts). */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
// The public key only: never the service key (app/lib/profile/showcase-guest.ts).
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';

export const GET = makeShowcaseRoute({
  reader: () => (url.length > 0 && key.length > 0 ? makeGuestReader({ url, key, localTracks: LOCAL_TRACKS }) : null),
});
