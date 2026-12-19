/**
 * The QUEUE window's search chips (QUEUE overhaul, slice Q1; SPEC-media-redesign.md Phase Q): what is active in the bar, one removable chip each,
 * read through the queue's own plan (blank-screen.ts `queueSearchPlan`) because its TYPE words (`type:music`, `type:books`) are not MEDIA's:
 * the shared MEDIA chips would read them as nothing and rewrite them away. Each chip's `removed` is the bar with just that filter taken out, built from
 * the same `withQueueFilter` the keys use, so a chip, a key and typed words can never disagree. Pure: `scripts/check-queue-chips.cjs` holds it.
 */
import { withoutAuthor } from '../web/web-filters';
import { QUEUE_SOURCES, QUEUE_TYPES, queueSearchPlan, withQueueFilter } from './blank-screen';
import type { SearchChip } from '../web/search-panel';

const TYPE_WORD = /(^|\s)type:\S+/gi;

/** The bar's filters as chips. The words themselves are the bar, not a chip. */
export function queueChips(bar: string): SearchChip[] {
  const plan = queueSearchPlan(bar);
  const chips: SearchChip[] = [];
  if (plan.source !== 'all') {
    const label = QUEUE_SOURCES.find((option) => option.value === plan.source)?.label ?? String(plan.source).toUpperCase();
    chips.push({ id: 'in', label: `FROM ${label}`, removed: withQueueFilter(bar, 'in', 'all') });
  }
  if (plan.preset !== null) {
    const label = QUEUE_TYPES.find((option) => option.value === plan.preset)?.label ?? String(plan.preset).toUpperCase();
    chips.push({ id: 'type', label: `KIND ${label}`, removed: withQueueFilter(bar, 'type', 'all') });
  }
  for (const name of plan.authors) {
    // The bar without the preset word, so the creator comes out without parseWebSearch reading `type:books` as nothing and dropping it.
    const preset = plan.preset === null ? '' : `type:${plan.preset}`;
    const rest = bar.replace(TYPE_WORD, '$1').replace(/\s+/g, ' ').trim();
    const without = withoutAuthor(rest, name);
    chips.push({ id: `from:${name}`, label: `BY ${name.toUpperCase()}`, removed: [preset, without].filter((part) => part.length > 0).join(' ') });
  }
  if (plan.vibe) chips.push({ id: 'vibe', label: 'MOOD SEARCH', removed: withQueueFilter(bar, 'vibe', 'off') });
  if (plan.sort.sort !== 'best') {
    chips.push({ id: 'sort', label: plan.sort.sort === 'popular' ? 'POPULAR' : plan.sort.dir === 'asc' ? 'OLDEST FIRST' : 'NEWEST FIRST', removed: withQueueFilter(bar, 'sort', 'best') });
  }
  return chips;
}

/** The bar with every filter taken out and the words kept (CLEAR ALL). */
export function queueCleared(bar: string): string {
  return queueSearchPlan(bar).words;
}

/** How many filters the bar sets: the number on the ADVANCED key. */
export function queueFiltersOn(bar: string): number {
  return queueChips(bar).length;
}

