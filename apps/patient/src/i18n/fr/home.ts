export const homeFr = {
  card: {
    title: 'Ma carte d’assuré',
    memberNumber: 'N° adhérent',
    qrLabel: (name: string) => `Code QR de la carte d’assuré de ${name}`,
    renewsIn: (time: string) => `Code renouvelé dans ${time}`,
    newCode: 'Nouveau code…',
    switcher: 'Bénéficiaire',
    selected: 'sélectionné',
    scanHint: 'Présentez ce code à l’accueil de l’établissement partenaire.',
    inactive: {
      en_attente: 'Votre carte sera active dès que votre assureur aura vérifié vos droits.',
      verifie: '',
      refuse: 'Vos droits ont été refusés. Contactez votre assureur.',
      expire: 'Votre couverture a expiré.',
    },
  },
  relation: {
    titulaire: 'Titulaire',
    conjoint: 'Conjoint(e)',
    enfant: 'Enfant',
  },
  coverage: {
    title: 'Ma couverture',
    insurer: 'Assureur',
    company: 'Entreprise',
    policy: 'N° de police',
    validUntil: 'Valable jusqu’au',
    ceiling: (remaining: string, total: string) => `Plafond restant : ${remaining} sur ${total}`,
    used: (percent: number) => `${percent} % du plafond utilisé`,
    beneficiaries: 'Bénéficiaires',
    rate: 'taux de prise en charge',
  },
  noInsurance: {
    title: 'Ajoutez votre assurance pour être pris en charge sans papier',
    action: 'Ajouter mon assurance',
  },
};
