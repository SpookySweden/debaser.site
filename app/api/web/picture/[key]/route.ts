import { pictureHelper } from '../../../../lib/web/pictures/helper';

/**
 * One of the small pictures SERVER keeps (lib/web/pictures/): GET /api/web/picture/<name>. The name is made from what is in it, so a
 * browser may keep it for good. `site-` in front means the picture is the site's and not the story's own; the file is the same.
 */

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const SAFE = { 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'; sandbox", 'X-Robots-Tag': 'noindex' };

export async function GET(_request: Request, { params }: { params: Promise<{ key: string }> }): Promise<Response> {
  const copy = await pictureHelper().copy((await params).key.replace(/^site-/, ''));
  if (copy === null) return new Response(null, { status: 404, headers: { ...SAFE, 'Cache-Control': 'no-store' } });
  return new Response(new Uint8Array(copy), { headers: { ...SAFE, 'Content-Type': 'image/webp', 'Cache-Control': 'public, max-age=31536000, immutable' } });
}
