export const consultationsFr = {
  list: {
    title: 'Consulter',
    subtitle:
      'Décrivez ce que vous ressentez. Un médecin d’une clinique partenaire vous répond, et peut vous délivrer une ordonnance sans que vous vous déplaciez.',
    start: 'Décrire mes symptômes',
    emptyTitle: 'Aucune consultation',
    emptyBody:
      'Utile quand vous hésitez à vous déplacer, ou quand vous voulez un avis avant d’acheter quoi que ce soit.',
    prescriptionIssued: (lines: number) => `Ordonnance délivrée — ${lines} ligne(s)`,
  },

  new: {
    emergencyTitle: 'En cas d’urgence, ne passez pas par ici',
    emergencyBody:
      'Douleur à la poitrine, difficulté à respirer, saignement abondant, perte de connaissance : appelez le 115 ou allez aux urgences.',
    stepDescription: '1. Ce que vous ressentez',
    descriptionPlaceholder:
      'Décrivez vos symptômes avec vos mots : où, depuis quand, ce qui aggrave ou soulage.',
    charactersLeft: (remaining: number) =>
      `Encore ${remaining} caractères pour qu’un médecin puisse répondre utilement.`,
    descriptionOk: 'Merci — c’est assez précis pour être examiné.',
    stepDuration: '2. Depuis combien de temps',
    oneDay: '1 jour',
    days: (count: number) => `${count} jours`,
    monthPlus: '1 mois +',
    stepSeverity: '3. Intensité',
    stepExtras: '4. Informations utiles (optionnel)',
    temperaturePlaceholder: 'Température, si vous l’avez prise — ex : 38.4',
    allergiesPlaceholder: 'Allergies connues',
    treatmentsPlaceholder: 'Traitements en cours',
    stepClinic: '5. Clinique',
    sending: 'Envoi…',
    submit: 'Envoyer au médecin',
    cancel: 'Annuler',
    privacyNote:
      'Votre description n’est lue que par le médecin de la clinique choisie. Elle n’est jamais transmise à une pharmacie ni à votre assureur.',
  },

  vouchers: {
    title: 'Prises en charge',
    empty:
      'Aucune prise en charge pour le moment. Présentez votre carte d’assuré à l’accueil d’un établissement partenaire.',
    youPay: (amount: string) => `Vous paierez : ${amount}`,
    status: { issued: 'Émis', used: 'Utilisé', cancelled: 'Annulé' },
    detail: {
      establishment: 'Établissement',
      act: 'Acte',
      date: 'Date',
      beneficiary: 'Bénéficiaire',
      tariff: 'Tarif',
      insurerShare: 'Part assureur',
      youPay: 'Vous paierez',
      youPayHint: 'Ticket modérateur, à régler vous-même à l’établissement.',
      number: 'N° de prise en charge',
      status: 'Statut',
      notFound: 'Prise en charge introuvable.',
      back: 'Retour',
      at: (date: string, time: string) => `${date} à ${time}`,
    },
  },

  detail: {
    yourRequest: 'Votre demande',
    since: (days: number, severity: string) =>
      `Depuis ${days} jour${days > 1 ? 's' : ''} · gêne ${severity}`,
    temperature: (celsius: string) => ` · ${celsius} °C`,
    waitingTitle: 'En attente',
    waitingOpened: 'Un médecin a ouvert votre demande. Vous recevrez sa réponse ici.',
    waitingQueued: 'Votre demande est dans la file de la clinique.',
    urgentTitle: 'À traiter en urgence',
    replyFrom: (author: string) => `Réponse de ${author}`,
    yourPrescription: 'Votre ordonnance',
    prescriptionFallback: 'Ordonnance',
    posology: (posology: string, days: number) => `${posology} · ${days} jours`,
    validUntil: (prescriber: string, date: string) => `${prescriber} · valable jusqu’au ${date}`,
    sentTo: (pharmacy: string) => `Envoyée à ${pharmacy}`,
    seeOrder: 'Voir la commande',
    sendToPharmacy: 'Envoyer à une pharmacie',
    addressPlaceholder: 'Adresse de livraison — ex : Kaloum, immeuble Bella, 3e étage',
    sending: 'Envoi…',
    submit: 'Envoyer à la pharmacie',
  },
};
