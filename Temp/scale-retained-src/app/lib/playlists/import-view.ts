/** Small words the IMPORT window shows (pure). */

/** `3:45`, or `1:02:03` past an hour. */
export function clock(seconds: number): string {
  const whole = Math.max(0, Math.round(seconds));
  const h = Math.floor(whole / 3600);
  const m = Math.floor((whole % 3600) / 60);
  const s = String(whole % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}

/** `MATCHED 34 OF 120`, with `· LOOKING` while songs are still being asked about. */
export function progressWords(progress: { matched: number; asked: number; total: number }): string {
  const still = progress.total - progress.asked;
  return `MATCHED ${progress.matched} OF ${progress.total}${still > 0 ? ` · LOOKING FOR ${still}` : ''}`;
}
