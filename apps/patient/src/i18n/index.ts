/**
 * What the app says, in each language it says it in.
 *
 * The dictionary is a plain nested object rather than a `t('some.key')`
 * lookup, and every string that takes a value is a function. That buys two
 * things a key-string API cannot: a typo is a compile error rather than a
 * screen reading `orders.empty.title`, and a sentence that needs a count or a
 * price gets to put it where its own grammar wants it, which is not the same
 * place in French as in English.
 *
 * French is the source of truth — it is the language the product is designed
 * in, and `Copy` is derived from it — so an English file that falls behind
 * fails the typecheck instead of silently falling back.
 */

import { commonEn } from '@/i18n/en/common';
import { authEn } from '@/i18n/en/auth';
import { consultationsEn } from '@/i18n/en/consultations';
import { ordersEn } from '@/i18n/en/orders';
import { profileEn } from '@/i18n/en/profile';
import { homeEn } from '@/i18n/en/home';
import { networkEn } from '@/i18n/en/network';
import { commonFr } from '@/i18n/fr/common';
import { authFr } from '@/i18n/fr/auth';
import { consultationsFr } from '@/i18n/fr/consultations';
import { ordersFr } from '@/i18n/fr/orders';
import { profileFr } from '@/i18n/fr/profile';
import { homeFr } from '@/i18n/fr/home';
import { networkFr } from '@/i18n/fr/network';

import type { Language } from '@/i18n/language';

export { LANGUAGES, LANGUAGE_NAMES, isLanguage, type Language } from '@/i18n/language';

const fr = {
  common: commonFr,
  auth: authFr,
  orders: ordersFr,
  consultations: consultationsFr,
  profile: profileFr,
  home: homeFr,
  network: networkFr,
};

export type Copy = typeof fr;

const en: Copy = {
  common: commonEn,
  auth: authEn,
  orders: ordersEn,
  consultations: consultationsEn,
  profile: profileEn,
  home: homeEn,
  network: networkEn,
};

export const dictionaries: Record<Language, Copy> = { fr, en };
