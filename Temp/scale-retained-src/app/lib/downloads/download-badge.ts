import type { DownloadLine } from './download-log';

/**
 * What the side panel's DOWNLOADS key shows beside its word while the server is making a file (R1204-14): with the figure
 * on the key, nobody needs the window open while a download runs.
 *
 * Nothing while nothing runs. One running: its figure, "42%", or "…" before the server knows it. Two or more: how many, and
 * the slowest one's figure, "2 · 42%" (one that has no figure yet is the slowest: "2 · …"). Pure, so a check can ask it.
 */
export function downloadBadge(lines: readonly DownloadLine[]): string | null {
  const working = lines.filter((line) => line.state === 'working');
  if (working.length === 0) return null;
  const figures = working.map((line) => (typeof line.percent === 'number' && Number.isFinite(line.percent) ? line.percent : null));
  const slowest = figures.includes(null) ? null : Math.min(...(figures as number[]));
  const figure = slowest === null ? '…' : `${Math.max(0, Math.min(100, Math.floor(slowest)))}%`;
  return working.length === 1 ? figure : `${working.length} · ${figure}`;
}
