'use client';

import { explain } from '../lib/ui/explain';
import type { FilterSuggestion } from '../lib/web/use-filter-suggestions';
import type { FilterKey } from '../lib/web/web-filters';

/**
 * The list of values under a MEDIA search box while a filter's value is typed (`useFilterSuggestions`). Drawn over what is
 * below, not in it, so typing a filter never pushes the cards or rows down; the box it hangs from is `relative`. The MEDIA
 * page (WebStream.tsx) and the MEDIA window (MediaWindow.tsx) both draw it (R1205-10 stage 3).
 */
export default function FilterSuggestions({
  id,
  filterKey,
  suggestions,
  highlight,
  onHighlight,
  onChoose,
}: {
  id: string;
  filterKey: FilterKey | undefined;
  suggestions: readonly FilterSuggestion[];
  highlight: number;
  onHighlight: (index: number) => void;
  onChoose: (word: string) => void;
}) {
  if (suggestions.length === 0) return null;
  return (
    <ul id={id} role="listbox" aria-label="Filter values" className="absolute top-full right-0 left-0 z-menu mt-1 frame bg-paper p-1">
      {suggestions.map((option, index) => (
        <li
          key={option.word}
          id={`${id}-${index}`}
          role="option"
          aria-selected={index === highlight}
          onMouseDown={(event) => event.preventDefault()}
          onMouseMove={() => onHighlight(index)}
          onClick={() => onChoose(option.word)}
          {...explain(`Puts ${filterKey ?? ''}:${option.word} into the search box.`, 'A suggestion for the filter word you are typing. Arrow keys move through them and Enter picks one.')}
          className={`flex cursor-pointer items-center justify-between gap-2 px-1 py-0.5 text-label max-sm:min-h-tap ${index === highlight ? 'bg-ink text-paper' : 'text-ink'}`}
        >
          <span>{`${filterKey ?? ''}:${option.word}`}</span>
          <span className={index === highlight ? '' : 'text-ink-quiet'}>{option.label}</span>
        </li>
      ))}
    </ul>
  );
}
