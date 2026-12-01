/**
 * Which languages exist, kept apart from what they say.
 *
 * `use-preferences` needs to validate a stored language on the very first
 * render; pulling the whole dictionary graph in to do that would make the
 * preferences module and the copy modules depend on each other. This file has
 * no imports at all, so both sides can lean on it.
 */

export const LANGUAGES = ['fr', 'en'] as const;

export type Language = (typeof LANGUAGES)[number];

/**
 * Each language names itself in its own language. A patient who has landed in
 * the wrong one cannot read "French" to get out of it, but they can read
 * "Français".
 */
export const LANGUAGE_NAMES: Record<Language, string> = {
  fr: 'Français',
  en: 'English',
};

export function isLanguage(value: string | null): value is Language {
  return value === 'fr' || value === 'en';
}
