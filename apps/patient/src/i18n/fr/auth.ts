export const authFr = {
  phone: {
    tagline: 'healthcare',
    title: 'Bienvenue',
    intro:
      'Entrez votre numéro de téléphone. Nous vous enverrons un code par SMS pour vérifier que c’est bien vous.',
    label: 'Numéro de téléphone',
    placeholder: '6XX XX XX XX',
    invalid: 'Entrez un numéro mobile guinéen à 9 chiffres, commençant par 6.',
    sendFailed: 'Impossible d’envoyer le code. Vérifiez votre connexion et réessayez.',
    sending: 'Envoi du code…',
    submit: 'Recevoir le code OTP',
    consent:
      'En continuant, vous acceptez que DÔCTÔLI traite vos données de santé pour préparer et livrer vos commandes. Vos ordonnances ne sont jamais visibles par le coursier.',
  },

  otp: {
    title: 'Votre code',
    sentTo: (phone: string) => `Nous avons envoyé un code à 6 chiffres au +224 ${phone}.`,
    verifying: 'Vérification…',
    submit: 'Valider',
    resend: 'Renvoyer le code',
    resendIn: (seconds: number) => `Renvoyer le code dans ${seconds} s`,
    demoHint: (code: string) => `Mode démo — utilisez le code ${code}`,
    failures: {
      invalid_code: 'Code incorrect. Vérifiez le SMS et réessayez.',
      expired: 'Ce code a expiré. Demandez-en un nouveau.',
      too_many_attempts: 'Trop de tentatives. Demandez un nouveau code.',
    },
    verifyFailed: 'Vérification impossible. Vérifiez votre connexion.',
    renewed: 'Ce code n’était plus valable : nous vous en avons envoyé un nouveau. Saisissez-le à nouveau.',
    changeNumber: 'Changer de numéro',
  },


  profile: {
    step: 'Étape 1 sur 2',
    title: 'Votre profil',
    intro:
      'La pharmacie a besoin de ces informations pour valider votre ordonnance. Le coursier, lui, ne verra que votre prénom.',
    fullName: 'Nom complet',
    fullNamePlaceholder: 'Tel qu’il figure sur votre pièce d’identité',
    dateOfBirth: 'Date de naissance',
    dateOfBirthPlaceholder: 'JJ/MM/AAAA',
    dateOfBirthInvalid: 'Cette date n’est pas valide.',
    dateOfBirthHint:
      'L’année peut s’écrire sur deux ou quatre chiffres — 12/04/85 comme 12/04/1985.',
    address: 'Adresse de livraison',
    addressPlaceholder: 'Ex : Kaloum, immeuble Bella, 3e étage, portail bleu',
    addressHint:
      'Décrivez les repères autour de chez vous — c’est ce qui permet au coursier de vous trouver.',
    secondaryPhone: 'Second contact (optionnel)',
    secondaryPhonePlaceholder: '6XX XX XX XX',
    secondaryPhoneInvalid: 'Numéro mobile guinéen invalide.',
    saving: 'Enregistrement…',
  },

  consent: {
    title: 'Votre consentement',
    body: "J'accepte le traitement de mes données de santé par DÔCTÔLI et mon assureur, pour la gestion de ma prise en charge.",
    checkbox: "J'accepte",
    submit: 'Continuer',
    saving: 'Enregistrement…',
  },

  enrol: {
    title: 'Votre assurance',
    intro: 'Ajoutez votre carte pour que votre assureur prenne en charge vos achats.',
    photo: 'Photographier ma carte (recommandé)',
    manual: 'Saisir manuellement',
    resume: 'Reprendre ma carte enregistrée',
    later: 'Plus tard',
    laterNote:
      'Sans carte, vous pouvez quand même consulter un médecin et acheter en vente libre, à vos frais.',
    photoTitle: 'Photographier ma carte',
    front: 'Recto de la carte',
    back: 'Verso de la carte',
    frontHint: 'Cadrez le recto de la carte, bien à plat et lisible.',
    backHint: 'Maintenant le verso de la carte.',
    takePhoto: 'Prendre la photo',
    retake: 'Reprendre',
    permissionDenied:
      "L'accès à l'appareil photo est refusé. Autorisez-le dans les réglages du téléphone, ou saisissez votre carte manuellement.",
    switchToManual: 'Saisir manuellement',
    reading: 'Lecture en cours…',
    readFailed: 'La lecture a échoué. Reprenez les photos ou saisissez manuellement.',
    reviewTitle: 'Vérifiez votre carte',
    reviewIntro: 'Relisez chaque champ et corrigez-le si besoin.',
    manualTitle: 'Saisir ma carte',
    toCheck: 'À vérifier',
    lastName: 'Nom',
    firstName: 'Prénom',
    insurer: 'Assureur',
    company: 'Entreprise',
    companyOptional: 'Entreprise (optionnel)',
    memberNumber: "Numéro d'adhérent",
    rate: 'Taux de prise en charge (%)',
    validUntil: 'Valable jusqu’au (AAAA-MM-JJ)',
    errors: {
      required: 'Champ obligatoire.',
      rate: 'Entrez un taux entre 0 et 100.',
      dateFormat: 'Date invalide (AAAA-MM-JJ).',
      datePast: 'La date ne peut pas être dans le passé.',
    },
    submit: 'Envoyer à mon assureur',
    submitting: 'Envoi…',
    submittedTitle: 'Carte envoyée',
    submittedBody:
      'Votre assureur vérifie vos droits. Vous pouvez continuer, le statut se mettra à jour automatiquement.',
    status: {
      en_attente: 'En attente de vérification',
      verifie: 'Droits vérifiés',
      refuse: 'Droits refusés',
      expire: 'Droits expirés',
    },
    continue: 'Continuer',
  },
};
