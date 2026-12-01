import type { profileFr } from '@/i18n/fr/profile';

export const profileEn: typeof profileFr = {
  title: 'My profile',

  personal: {
    section: 'Personal details',
    fullName: 'Full name',
    dateOfBirth: 'Date of birth',
    address: 'Delivery address',
    secondaryPhone: 'Second contact',
  },

  health: {
    section: 'Health and insurance',
    covered: (percent: number) => `${percent}% covered`,
    holder: 'Policyholder',
    policy: 'Policy',
    member: 'Member',
    remainingCeiling: 'Annual ceiling remaining',
    noneTitle: 'No insurance linked',
    noneBody:
      'You’ll pay for your medicines in full until a policy is verified. Contact support to attach a card to your account.',
    howTitle: 'How direct billing works',
    howBody:
      'You pay only your own share, by Mobile Money or in cash at handover. Your insurer reimburses the pharmacy directly.',
    rateNote:
      'The rate applied can differ from one medicine to another. The exact breakdown is on every quote before you pay.',
  },

  history: {
    section: 'History',
    row: 'Order history',
    count: (finished: number) => `${finished} finished order${finished > 1 ? 's' : ''}`,
    empty: 'Nothing finished yet',
  },

  settings: {
    section: 'Settings',
    theme: 'Appearance',
    themeOptions: {
      system: 'Automatic',
      light: 'Light',
      dark: 'Dark',
    },
    themeHint: 'Automatic follows your phone’s light/dark setting.',
    language: 'Language',
    languageHint: 'Changes the language of the whole app, straight away.',
    notifications: 'Notifications',
    notificationsValue: 'Managed in your phone’s settings',
  },

  account: {
    section: 'Account',
    signOut: 'Sign out',
  },
};
