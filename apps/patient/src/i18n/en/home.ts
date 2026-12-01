import type { homeFr } from '@/i18n/fr/home';

export const homeEn: typeof homeFr = {
  card: {
    title: 'My insurance card',
    memberNumber: 'Member no.',
    qrLabel: (name) => `Insurance card QR code for ${name}`,
    renewsIn: (time) => `Code renews in ${time}`,
    newCode: 'New code…',
    switcher: 'Beneficiary',
    selected: 'selected',
    scanHint: 'Show this code at the front desk of the partner facility.',
    inactive: {
      en_attente: 'Your card will be active as soon as your insurer has verified your rights.',
      verifie: '',
      refuse: 'Your rights were refused. Contact your insurer.',
      expire: 'Your coverage has expired.',
    },
  },
  relation: {
    titulaire: 'Policyholder',
    conjoint: 'Spouse',
    enfant: 'Child',
  },
  coverage: {
    title: 'My coverage',
    insurer: 'Insurer',
    company: 'Company',
    policy: 'Policy no.',
    validUntil: 'Valid until',
    ceiling: (remaining, total) => `Ceiling remaining: ${remaining} of ${total}`,
    used: (percent) => `${percent} % of the ceiling used`,
    beneficiaries: 'Beneficiaries',
    rate: 'coverage rate',
  },
  noInsurance: {
    title: 'Add your insurance to be covered without paperwork',
    action: 'Add my insurance',
  },
};
