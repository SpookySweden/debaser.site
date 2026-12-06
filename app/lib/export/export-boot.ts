import { dirname, join } from 'node:path';
import { toolPaths } from '../web/download-tools';
import { sweepExportFolder } from './export-job';

/** The export folder: beside the downloads' tmp folder (never inside it, whose own sweep knows nothing of exports). */
export function exportFolder(env: Record<string, string | undefined> = process.env): { dir: string; tmp: string } {
  const tools = toolPaths(env);
  return { dir: join(/* turbopackIgnore: true */ dirname(tools.tmp), 'export'), tmp: tools.tmp };
}

/**
 * Run once as the site starts (instrumentation.ts; the coordinator's add 2): any export older than 30 minutes left by a
 * crash or a restart goes now, not at the next press. Never stands in the site's way.
 */
export function sweepExportsAtStart(): void {
  try {
    const removed = sweepExportFolder(exportFolder().dir);
    if (removed > 0) console.error(`[export] start-up sweep removed ${removed} old file(s)`);
  } catch {
    // Nothing to sweep, or the folder can't be read: the desk's own sweep tries again.
  }
}
