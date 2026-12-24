/**
 * SEARCH's tabs (SPEC-search-everything.md: "Section tabs + counts"): which section stands under which tab, and what a tab
 * says beside its name. Pure. The site's own things are counted whole; an outside source says `+` while more can be asked.
 */
import type { Row } from '../../components/search/SearchRow';

export type TabId = 'posts' | 'people' | 'docs' | 'files' | 'books' | 'media' | 'sites' | 'yours';
export type Tab = 'all' | TabId;

export const TABS: readonly { id: Tab; label: string; holds: string }[] = [
  { id: 'all', label: 'ALL', holds: 'a few of everything that matched, section by section' },
  { id: 'posts', label: 'POSTS', holds: 'every post and reply on the board that matched' },
  { id: 'people', label: 'PEOPLE', holds: 'every person with an account that matched' },
  { id: 'docs', label: 'DOCS', holds: 'every doc and lore page that matched' },
  { id: 'files', label: 'FILES', holds: "every one of the site's own files and tracks that matched" },
  { id: 'books', label: 'BOOKS', holds: 'the books you are reading or have read that matched' },
  { id: 'media', label: 'MEDIA', holds: 'videos, sound, pictures, films and shows from outside the site' },
  { id: 'sites', label: 'SITES', holds: 'web pages found by the web search' },
  { id: 'yours', label: 'YOURS', holds: 'drawings, recommendations and the pages you kept in BROWSER' },
];

export type Section = {
  title: string;
  tab: TabId;
  rows: Row[];
  /** Said when it has no rows. Absent: with no rows, the section is not drawn. */
  empty?: string;
  /** Quiet words beside the title. */
  note?: string;
  /** Its source can still be asked for more. */
  more?: boolean;
  /** Its source has not answered yet. */
  asking?: boolean;
};

/** How many more of a section each MORE shows inside its own tab. */
export const TAB_PAGE = 20;

export type Count = { n: number; more: boolean; asking: boolean };

export function countOf(sections: readonly Section[], tab: Tab): Count {
  const under = tab === 'all' ? sections : sections.filter((section) => section.tab === tab);
  return {
    n: under.reduce((sum, section) => sum + section.rows.length, 0),
    more: under.some((section) => section.more === true),
    asking: under.some((section) => section.asking === true),
  };
}

/** `12`, `20+` while more can be asked, and `...` while nothing has come yet. */
export function countWords({ n, more, asking }: Count): string {
  if (asking && n === 0) return '...';
  return `${n}${more || asking ? '+' : ''}`;
}

/** Nothing there and nothing on its way: its tab is greyed, and stays where it is. */
export const isEmpty = ({ n, more, asking }: Count): boolean => n === 0 && !more && !asking;

/** The words on a section's MORE key: how many it holds back, when that is known. */
export function moreWords(held: number, more: boolean): string {
  return held > 0 ? `[ MORE (${held}${more ? '+' : ''}) ]` : '[ MORE ]';
}
