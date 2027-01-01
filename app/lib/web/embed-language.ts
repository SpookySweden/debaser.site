import type { LanguageTag } from './language';
import { readLanguagePrefs, subtitleWanted, type LanguagePrefs } from './language-prefs';
import { isVidsrcEmbedUrl } from './vidsrc-embeds';

/**
 * What the viewer's subtitle language does to KINO's sources (SPEC-language-picker.md, "Checked 2027-01-01").
 * Only VidSrc takes a language in its address (`ds_lang`, seen: French drawn on the picture). VidLink carries its own
 * subtitles and can't be told which; NontonGo takes nothing. Browser-safe, no fetching.
 */

/** What the picker offers, by the two-letter code VidSrc takes. No OFF: no source can be told that from outside. */
export const SUBTITLE_CHOICES: readonly { code: LanguageTag; name: string }[] = [
  { code: 'en', name: 'ENGLISH' },
  { code: 'es', name: 'SPANISH' },
  { code: 'fr', name: 'FRENCH' },
  { code: 'de', name: 'GERMAN' },
  { code: 'it', name: 'ITALIAN' },
  { code: 'pt', name: 'PORTUGUESE' },
  { code: 'nl', name: 'DUTCH' },
  { code: 'pl', name: 'POLISH' },
  { code: 'ru', name: 'RUSSIAN' },
  { code: 'tr', name: 'TURKISH' },
  { code: 'ar', name: 'ARABIC' },
  { code: 'hi', name: 'HINDI' },
  { code: 'id', name: 'INDONESIAN' },
  { code: 'zh', name: 'CHINESE' },
  { code: 'ja', name: 'JAPANESE' },
  { code: 'ko', name: 'KOREAN' },
];

/**
 * A player's address as this viewer should open it. Added when the frame is made, never kept in a queue: everyone in a
 * room gets their own language.
 */
export function addressForViewer(url: string, prefs: LanguagePrefs = readLanguagePrefs(() => window.localStorage)): string {
  if (prefs.subtitle === null || prefs.subtitle === 'off' || !isVidsrcEmbedUrl(url)) return url;
  return `${url}?ds_lang=${prefs.subtitle.split('-')[0]}`;
}

/**
 * What a source honestly says about languages BEFORE one presses it (Luke, 2026-12-28: "being sure beforehand what
 * languages are available on each source"). None of the three says which a title has, or takes a sound language, so the
 * words say that. VidSrc alone takes the subtitle picked.
 */
export function sourceLanguageNote(source: string, subtitle: LanguageTag | null): string {
  const picked = SUBTITLE_CHOICES.find((choice) => choice.code === subtitle?.split('-')[0]);
  if (source === 'vidsrc') return picked ? `SUBTITLES: STARTS IN ${picked.name}, IF IT HAS IT. SOUND: NOT SAID.` : 'SUBTITLES: LIST INSIDE ITS PLAYER. SOUND: NOT SAID.';
  if (source === 'vidlink') return 'SUBTITLES: LIST INSIDE ITS PLAYER. SOUND: NOT SAID.';
  return 'SUBTITLES AND SOUND: NOT SAID.';
}

/**
 * VidLink above VidSrc: when English subtitles are wanted, VidLink has them on by itself and plays the next episode
 * without a press. For any other language VidSrc stays first, since only it starts in the one chosen.
 */
export function vidlinkFirst(prefs: LanguagePrefs, spoken: LanguageTag | null): boolean {
  return subtitleWanted(prefs, spoken)?.split('-')[0] === 'en';
}
