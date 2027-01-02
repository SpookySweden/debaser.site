/** The lines under a search with new ones added, each said once: a source that fails again on its next page is not named twice. */
export function withProblems<Line extends { platform: string; problem: string }>(said: readonly Line[], more: readonly Line[]): Line[] {
  const lines = [...said];
  for (const line of more) if (!lines.some((one) => one.platform === line.platform && one.problem === line.problem)) lines.push(line);
  return lines;
}
