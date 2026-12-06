/**
 * Runs once as the site's server starts (Next.js instrumentation; node_modules/next/dist/docs/01-app/02-guides/
 * instrumentation.md). Only the Node server, never the edge: DOWNLOAD MY THINGS' start-up sweep (SPEC-download-my-things.md
 * push 2, the coordinator's add 2) deletes exports a crash or restart left behind, older than 30 minutes.
 *
 * The site waits for register() before it answers anyone, so the sweep is fire-and-forget (coordinator-1206): register()
 * returns at once, the sweep runs after, and anything that goes wrong is one log line, never thrown.
 */
export function register(): void {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  void import('./app/lib/export/export-boot')
    .then(({ sweepExportsAtStart }) => sweepExportsAtStart())
    .catch(() => console.error('[export] start-up sweep skipped: it could not run'));
}
