'use client';

import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { activeFilter, suggestFilterValues, type FilterKey } from './web-filters';

/** One value the list offers for the filter word being typed (`in:you` -> YOUTUBE). */
export type FilterSuggestion = { word: string; label: string };

/** How long typing must pause before the list is asked (ms): suggestions only; the search itself still runs on submit. */
export const SUGGEST_DELAY_MS = 150;

/**
 * The suggestions under a MEDIA search box as a filter's value is typed (`in:you` offers YOUTUBE, `from:` the creators on
 * screen): which filter the caret is in, what is offered, which one is lit, and the keys. Shared by the MEDIA page
 * (WebStream.tsx) and the MEDIA window (MediaWindow.tsx), so the two never drift apart (R1205-10 stage 3); the list itself is
 * `FilterSuggestions.tsx`.
 *
 * Arrows move, Tab or a click fills the value in, Enter fills it in and searches (so one Enter always searches), Esc shuts it.
 */
export function useFilterSuggestions({
  draft,
  setDraft,
  creators,
  onSearch,
  focus,
}: {
  draft: string;
  setDraft: (box: string) => void;
  /** The creators on screen, asked only while a `from:` value is being typed. */
  creators: () => readonly string[];
  /** Runs the search for a box (Enter on a suggestion). */
  onSearch: (box: string) => void;
  /** Puts the keyboard back in the box after a choice. */
  focus: () => void;
}) {
  const [caret, setCaret] = useState(0);
  const [suggesting, setSuggesting] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stopTimer = () => {
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = null;
  };
  useEffect(() => stopTimer, []);

  const active: { key: FilterKey; partial: string; start: number; end: number } | null = suggesting ? activeFilter(draft, caret) : null;
  const suggestions: FilterSuggestion[] = active === null ? [] : suggestFilterValues(active.key, active.partial, active.key === 'from' ? creators() : []);

  const choose = (word: string, search = false) => {
    if (active === null) return;
    const next = `${draft.slice(0, active.start)}${word}${draft.slice(active.end)}`;
    setDraft(next.endsWith(' ') ? next : `${next} `);
    stopTimer();
    setSuggesting(false);
    if (search) onSearch(next);
    focus();
  };

  /** The box typed in: its words and where the caret is, and the list asked again from its first value. */
  const typed = (value: string, at: number) => {
    setDraft(value);
    setCaret(at);
    setHighlight(0);
    // The list waits for a pause in typing, so it does not flicker or work on every key.
    setSuggesting(false);
    stopTimer();
    timer.current = setTimeout(() => setSuggesting(true), SUGGEST_DELAY_MS);
  };

  /** The keys while the list shows. True when the key was the list's (the box's own keys then leave it alone). */
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>): boolean => {
    if (suggestions.length === 0) return false;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setHighlight((current) => (current + step + suggestions.length) % suggestions.length);
      return true;
    }
    if (event.key === 'Enter' || event.key === 'Tab') {
      event.preventDefault();
      choose(suggestions[Math.min(highlight, suggestions.length - 1)].word, event.key === 'Enter');
      return true;
    }
    if (event.key === 'Escape') {
      // The list shuts and the words stay (coordinator-1206, 2026-12-06): a type="search" box would be emptied by the browser.
      // With the list already shut, Esc is the box's own again.
      event.preventDefault();
      stopTimer();
      setSuggesting(false);
      return true;
    }
    return false;
  };

  return { active, suggestions, highlight, setHighlight, choose, typed, setCaret, close: () => {
      stopTimer();
      setSuggesting(false);
    }, onKeyDown };
}

/** The search box's combobox words for the list with `id` (WAI-ARIA's combobox pattern). */
export function comboboxProps(id: string, suggestions: readonly FilterSuggestion[], highlight: number) {
  return {
    role: 'combobox',
    'aria-expanded': suggestions.length > 0,
    'aria-controls': id,
    'aria-autocomplete': 'list',
    'aria-activedescendant': suggestions.length > 0 ? `${id}-${Math.min(highlight, suggestions.length - 1)}` : undefined,
  } as const;
}
