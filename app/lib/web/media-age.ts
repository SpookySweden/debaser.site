/**
 * How old a result is, in two short words for a card's one line (Luke, 2026-12-17: "2 yr"): the full date stays on hover and in
 * DETAILS. Rounded down, never in the future; an unreadable date says nothing.
 */
export function ageWords(publishedAt: string, now: number = Date.now()): string | null {
  const then = Date.parse(publishedAt);
  if (Number.isNaN(then)) return null;
  // A date still to come (a scheduled stream, a premiere) has no age; a minute or so ahead is only a clock a little fast, and reads as now.
  if (then - now > 60_000) return null;
  const minutes = Math.max(0, Math.floor((now - then) / 60000));
  if (minutes < 60) return `${Math.max(1, minutes)} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} d`;
  const months = Math.floor(days / 30.4375);
  if (months < 12) return `${Math.max(1, months)} mo`;
  return `${Math.floor(days / 365.25)} yr`;
}
