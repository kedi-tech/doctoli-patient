/**
 * Every string a screen shows, in the language the patient chose.
 *
 * Screens call `const t = useCopy()` and then reach into the object —
 * `t.orders.list.title` — so a missing or renamed string is a compile error
 * rather than a key printed on a live screen.
 */

import { dictionaries, type Copy } from '@/i18n';
import { usePreferences } from '@/hooks/use-preferences';

export function useCopy(): Copy {
  const { language } = usePreferences();
  return dictionaries[language];
}

/**
 * The locale tag for `toLocaleDateString` and friends.
 *
 * Dates and times follow the app's language rather than the phone's, so an
 * English app does not print "15 mai" halfway down a page of English.
 */
export function useLocaleTag(): string {
  const { language } = usePreferences();
  return language === 'fr' ? 'fr-FR' : 'en-GB';
}
