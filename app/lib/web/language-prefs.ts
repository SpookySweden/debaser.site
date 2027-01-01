import { normaliseLanguage, type LanguageTag } from './language';

/**
 * The sound and subtitle languages a viewer last chose for KINO (SPEC-language-picker.md), so the next episode and the
 * next visit start the same way. Kept in this browser, for everybody; nothing here asks the database or a server.
 *
 * Pure: the storage is handed in, so a check can run it without a browser.
 */

/** `subtitle`: a language, `off` when the viewer switched them off, null when they never said. */
export type LanguagePrefs = {
  audio: LanguageTag;
  subtitle: LanguageTag | 'off' | null;
  /** Subtitles come on by themselves when the sound isn't in `audio`'s language. */
  autoSubOnForeign: boolean;
};

export const DEFAULT_LANGUAGE_PREFS: LanguagePrefs = { audio: 'en', subtitle: null, autoSubOnForeign: true };

export const LANGUAGE_PREFS_KEY = 'debaser.kino.language.v1';

/** What was kept, as preferences; anything missing or unreadable is the default, one field at a time. */
export function parseLanguagePrefs(raw: string | null): LanguagePrefs {
  let kept: unknown = null;
  try {
    kept = JSON.parse(raw ?? 'null');
  } catch {
    // Not ours, or cut short: the defaults.
  }
  if (typeof kept !== 'object' || kept === null) return { ...DEFAULT_LANGUAGE_PREFS };
  const { audio, subtitle, autoSubOnForeign } = kept as Record<string, unknown>;
  return {
    audio: normaliseLanguage(audio) ?? DEFAULT_LANGUAGE_PREFS.audio,
    subtitle: subtitle === 'off' ? 'off' : normaliseLanguage(subtitle),
    autoSubOnForeign: typeof autoSubOnForeign === 'boolean' ? autoSubOnForeign : DEFAULT_LANGUAGE_PREFS.autoSubOnForeign,
  };
}

/**
 * The subtitle language to start a video with, or null for none. A viewer's own pick (a language, or off) holds for every
 * video. Without one, subtitles in their sound language come on when the video is known to be spoken in another.
 */
export function subtitleWanted(prefs: LanguagePrefs, spoken: LanguageTag | null): LanguageTag | null {
  if (prefs.subtitle === 'off') return null;
  if (prefs.subtitle !== null) return prefs.subtitle;
  if (!prefs.autoSubOnForeign || spoken === null) return null;
  return spoken.split('-')[0] === prefs.audio.split('-')[0] ? null : prefs.audio;
}

type Store = Pick<Storage, 'getItem' | 'setItem'>;

/** A browser that refuses storage (a private window, a full disk) still plays: the defaults, and nothing kept. */
export function readLanguagePrefs(store: () => Store): LanguagePrefs {
  try {
    return parseLanguagePrefs(store().getItem(LANGUAGE_PREFS_KEY));
  } catch {
    return { ...DEFAULT_LANGUAGE_PREFS };
  }
}

/** Keeps a change and gives back the preferences as they now stand. */
export function rememberLanguagePrefs(store: () => Store, change: Partial<LanguagePrefs>): LanguagePrefs {
  const next = { ...readLanguagePrefs(store), ...change };
  try {
    store().setItem(LANGUAGE_PREFS_KEY, JSON.stringify(next));
  } catch {
    // Kept for this visit only.
  }
  return next;
}
