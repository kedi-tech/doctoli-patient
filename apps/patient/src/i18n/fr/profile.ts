export const profileFr = {
  title: 'Mon profil',

  personal: {
    section: 'Informations personnelles',
    fullName: 'Nom complet',
    dateOfBirth: 'Date de naissance',
    address: 'Adresse de livraison',
    secondaryPhone: 'Second contact',
  },

  health: {
    section: 'Santé et assurance',
    covered: (percent: number) => `${percent}% couverts`,
    holder: 'Assuré',
    policy: 'Police',
    member: 'Adhérent',
    remainingCeiling: 'Plafond annuel restant',
    noneTitle: 'Aucune assurance liée',
    noneBody:
      'Vous réglerez vos médicaments en totalité jusqu’à ce qu’une police soit vérifiée. Contactez le support pour rattacher une carte à votre compte.',
    howTitle: 'Comment fonctionne le tiers-payant',
    howBody:
      'Vous ne payez que votre part, en Mobile Money ou en espèces à la remise. Votre assurance rembourse la pharmacie directement.',
    rateNote:
      'Le taux appliqué peut varier d’un médicament à l’autre. Le détail exact figure sur chaque devis avant que vous ne payiez.',
  },

  history: {
    section: 'Historique',
    row: 'Historique des commandes',
    count: (finished: number) =>
      `${finished} commande${finished > 1 ? 's' : ''} terminée${finished > 1 ? 's' : ''}`,
    empty: 'Rien de terminé pour l’instant',
  },

  settings: {
    section: 'Paramètres',
    theme: 'Apparence',
    themeOptions: {
      system: 'Automatique',
      light: 'Clair',
      dark: 'Sombre',
    },
    /** Spelled out under the picker, since "Automatique" alone says nothing. */
    themeHint: 'Automatique suit le réglage clair/sombre de votre téléphone.',
    language: 'Langue',
    languageHint: 'Change la langue de toute l’application, immédiatement.',
    notifications: 'Notifications',
    notificationsValue: 'Gérées dans les réglages du téléphone',
  },

  account: {
    section: 'Compte',
    signOut: 'Se déconnecter',
  },
};
