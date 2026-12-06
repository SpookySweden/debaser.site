/**
 * Runs once as the site's server starts (Next.js instrumentation; node_modules/next/dist/docs/01-app/02-guides/
 * instrumentation.md). Only the Node server, never the edge: DOWNLOAD MY THINGS' start-up sweep (SPEC-download-my-things.md
 * push 2, the coordinator's add 2) deletes exports a crash or restart left behind, older than 30 minutes.
 */
export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  const { sweepExportsAtStart } = await import('./app/lib/export/export-boot');
  sweepExportsAtStart();
}
