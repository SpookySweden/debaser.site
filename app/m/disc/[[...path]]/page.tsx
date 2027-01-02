import type { Metadata, Viewport } from 'next';
import DiscShell from '../../../components/disc/DiscShell';
import { nameOf, SIDES, spotOf } from '../../../lib/disc/places';
import '../disc.css';

/**
 * THE DISC (docs/disc.md): the phone site as one record, `/m/disc`, and every address on it, `/m/disc/<phone address>`. One page
 * for all of them: once it is up, moving about never asks the server for another (`app/lib/disc/route.ts`).
 */
type Asked = PageProps<'/m/disc/[[...path]]'>;

async function read({ params, searchParams }: Asked): Promise<{ path: string; search: string }> {
  const { path = [] } = await params;
  const words = new URLSearchParams();
  for (const [key, value] of Object.entries(await searchParams)) for (const each of [value].flat()) if (each !== undefined) words.append(key, each);
  const search = words.toString();
  return { path: `/${path.join('/')}`, search: search === '' ? '' : `?${search}` };
}

export async function generateMetadata(asked: Asked): Promise<Metadata> {
  const { path, search } = await read(asked);
  const spot = spotOf(path, search);
  return { title: `${spot === null ? 'THE DISC' : nameOf(SIDES[spot.side][spot.place], path)} | DEBASER`, robots: { index: false } };
}

export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', interactiveWidget: 'resizes-content' };

export default async function DiscPage(asked: Asked) {
  return <DiscShell first={await read(asked)} />;
}
