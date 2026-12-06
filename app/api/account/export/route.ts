import { getExport, startExport, stopExport } from '../../../lib/export/export-route';

/** DOWNLOAD MY THINGS, made on SERVER (app/lib/export/export-route.ts). */
export const runtime = 'nodejs';
// No maxDuration: the zip's transfer may run long (its own 45-minute deadline ends it), as /api/web/download's does.
export const dynamic = 'force-dynamic';

export function POST(request: Request): Promise<Response> {
  return startExport(request);
}

export async function GET(request: Request): Promise<Response> {
  return getExport(request);
}

export function DELETE(request: Request): Promise<Response> {
  return stopExport(request);
}
