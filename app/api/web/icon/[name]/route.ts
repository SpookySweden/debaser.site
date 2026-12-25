import { iconHelper } from '../../../../lib/web/icons/helper';

/** One of the small icons SERVER keeps (lib/web/icons/): GET /api/web/icon/<name>. The name is made from what is in it. */

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const SAFE = { 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'; sandbox", 'X-Robots-Tag': 'noindex' };

export async function GET(_request: Request, { params }: { params: Promise<{ name: string }> }): Promise<Response> {
  const copy = await iconHelper().copy((await params).name);
  if (copy === null) return new Response(null, { status: 404, headers: { ...SAFE, 'Cache-Control': 'no-store' } });
  return new Response(new Uint8Array(copy), { headers: { ...SAFE, 'Content-Type': 'image/webp', 'Cache-Control': 'public, max-age=31536000, immutable' } });
}
