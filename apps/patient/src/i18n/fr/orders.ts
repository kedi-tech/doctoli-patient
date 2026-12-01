export const ordersFr = {
  list: {
    title: 'Vos commandes',
    subtitle: 'Suivez l’état de vos ordonnances et de vos achats en pharmacie.',
    emptyTitle: 'Aucune commande en cours',
    emptyWithHistory:
      'Tout est livré. Vos commandes passées restent dans l’historique, sous Profil.',
    emptyFirstTime:
      'Photographiez votre ordonnance papier et recevez vos médicaments à domicile.',
    newOrder: 'Nouvelle ordonnance',
  },

  row: {
    yourShare: 'Votre part',
  },

  history: {
    finishedCount: (count: number) =>
      `${count} commande${count > 1 ? 's' : ''} terminée${count > 1 ? 's' : ''}`,
    spentNote:
      'Total réglé de votre poche sur les commandes livrées, hors part prise en charge par votre assurance.',
    emptyTitle: 'Rien dans l’historique',
    emptyBody:
      'Vos commandes livrées, annulées ou refusées apparaîtront ici, avec ce que vous avez payé.',
  },

  /** The pharmacy catalogue tab. */
  catalogue: {
    title: 'Pharmacie',
    subtitle:
      'Commandez sans ordonnance ce qui peut l’être. Le reste passe par une ordonnance — c’est la loi, et c’est ce qui protège votre traitement.',
    searchPlaceholder: 'Paracétamol, test palu, SRO…',
    outOfStock: 'En rupture',
    add: 'Ajouter',
    addA11y: (label: string) => `Ajouter ${label}`,
    sendPrescription: 'Envoyer une ordonnance',
    noResultsTitle: 'Aucun résultat',
    noResultsBody: (query: string) =>
      `Aucun produit ne correspond à « ${query} ». Si c’est un médicament sur ordonnance, photographiez votre ordonnance : la pharmacie s’en occupe.`,
    viewBasket: (count: number) => `Voir le panier · ${count} article${count > 1 ? 's' : ''}`,
    indicativeTotal: (amount: string) => `Total indicatif ${amount}`,
    basketA11y: (count: number, total: string) =>
      `Voir le panier, ${count} article${count > 1 ? 's' : ''}, total ${total}`,
    stepperRemove: (label: string) => `Retirer un ${label}`,
    stepperAdd: (label: string) => `Ajouter un ${label}`,
  },

  cart: {
    emptyTitle: 'Votre panier est vide',
    emptyBody: 'Ajoutez des produits sans ordonnance depuis la pharmacie.',
    emptyAction: 'Voir la pharmacie',
    perUnit: (amount: string) => `${amount} l’unité`,
    indicativeTotal: 'Total indicatif',
    confirmNote:
      'La pharmacie confirme les prix et les disponibilités avant que vous ne payiez. La livraison est ajoutée au devis.',
    clear: 'Vider le panier',
  },

  direct: {
    stepBasket: '1. Votre panier',
    indicativeTotal: 'Total indicatif',
    notReimbursable:
      'Achat sans ordonnance : il n’est pas remboursable, vous réglez la totalité. La pharmacie confirme les prix avant le paiement.',
    stepPharmacy: '2. Pharmacie',
    stepAddress: '3. Adresse de livraison',
    addressPlaceholder: 'Ex : Kaloum, immeuble Bella, 3e étage',
    courierNotePlaceholder: 'Note pour le coursier (optionnel)',
    sending: 'Envoi…',
    submit: 'Envoyer à la pharmacie',
    back: 'Retour',
  },

  new: {
    stepPrescription: '1. Votre ordonnance',
    cameraTitle: 'Accès à l’appareil photo',
    cameraBody:
      'Nous avons besoin de l’appareil photo pour prendre une photo de votre ordonnance papier. La photo est chiffrée et n’est visible que par la pharmacie que vous choisissez.',
    cameraGrant: 'Autoriser l’appareil photo',
    capture: 'Photographier l’ordonnance',
    captureMore: 'Ajouter une photo',
    maxPhotos: (max: number) => `Maximum ${max} photos.`,
    removePhoto: 'Supprimer cette photo',
    stepClinic: '2. Clinique qui a prescrit',
    clinicOtherPlaceholder: 'Autre clinique ou cabinet — tapez son nom',
    clinicRequired:
      'Obligatoire : votre assurance rembourse sur présentation d’une ordonnance émise par un établissement identifié.',
    clinicOptional: 'Optionnel si vous ne demandez pas de prise en charge.',
    stepPharmacy: '3. Pharmacie',
    stepAddress: '4. Adresse de livraison',
    choosePharmacy: 'Choisir la pharmacie',
    addressPlaceholder: 'Ex : Kaloum, immeuble Bella, 3e étage',
    courierNotePlaceholder:
      'Note pour le coursier (optionnel) — ex : appelez en arrivant, portail bleu',
    sending: 'Envoi…',
    submit: 'Envoyer à la pharmacie',
    cancel: 'Annuler',
    footnote:
      'La pharmacie vérifie votre ordonnance et vous envoie un devis. Vous ne payez rien avant d’avoir vu le montant exact de votre part.',
  },

  prescription: {
    read: 'Lire l’ordonnance',
    reading: 'Lecture en cours…',
    readFailed: 'Lecture impossible. Réessayez avec une photo plus nette.',
    reviewIntro: 'Vérifiez ce que nous avons lu sur votre ordonnance. Vous pouvez tout corriger.',
    doctor: 'Médecin prescripteur',
    date: 'Date de l’ordonnance (AAAA-MM-JJ)',
    dateInvalid: 'Date non valide. Format : AAAA-MM-JJ.',
    lines: 'Médicaments',
    lineText: 'Médicament tel qu’écrit',
    lineDosage: 'Posologie',
    unmatched: 'Médicament non reconnu — choisissez-le dans le catalogue',
    matchedWith: (label: string) => `Catalogue : ${label}`,
    pickCatalogue: 'Choisir dans le catalogue',
    changeCatalogue: 'Changer',
    issues: {
      expiree: 'Ordonnance expirée',
      prescripteur_non_partenaire: 'Prescripteur hors réseau de votre assureur',
      doublon: 'Ordonnance déjà utilisée',
    },
    prescribingEstablishment: (name: string) => `Établissement prescripteur : ${name}`,
    prescribingDoctor: (name: string) => `Médecin : ${name}`,
    toCheck: 'À vérifier',
    removeLine: 'Retirer ce médicament',
    confirm: 'Confirmer l’ordonnance',
    confirmBlocked: 'Associez chaque médicament au catalogue pour continuer.',
    checksTitle: 'Vérifications',
    expired: (label: string) => `${label}. Elle ne peut plus être utilisée : demandez-en une nouvelle à votre médecin.`,
    insurerWillReview: 'Votre assureur examinera cette ordonnance.',
    checksOk: 'Ordonnance valide.',
    editPrescription: 'Modifier l’ordonnance',
    retake: 'Reprendre la photo',
  },

  preAuth: {
    title: 'Votre prise en charge estimée',
    beneficiary: 'Pour',
    covered: 'Couvert',
    notCovered: 'Non couvert',
    priorAuth: 'Accord préalable requis',
    insurerShare: 'Part assureur',
    patientShare: 'Part patient',
    insurerTotal: 'Part assureur estimée',
    youPay: (amount: string) => `Vous paierez : ${amount}`,
    footnote: 'Estimation — le montant définitif est confirmé par la pharmacie.',
    continue: 'Continuer vers la pharmacie',
  },

  /** Choosing the pharmacy a prescription goes to. */
  pharmacy: {
    intro:
      'Pharmacies partenaires, classées par disponibilité de votre ordonnance puis par distance.',
    introUninsured: 'Pharmacies classées par disponibilité de votre ordonnance puis par distance.',
    availability: {
      complete: 'Complète',
      partial: (missing: number) => `Partielle (${missing} manquant${missing > 1 ? 's' : ''})`,
      none: 'Aucune',
    },
    availabilityLabel: 'Disponibilité de l’ordonnance',
    away: (distance: string) => `à ${distance}`,
    noneConfirmTitle: 'Aucun médicament en stock',
    noneConfirm:
      'Cette pharmacie n’a aucun médicament de l’ordonnance en stock. Continuer quand même ?',
    noneConfirmYes: 'Continuer',
    noneConfirmNo: 'Choisir une autre pharmacie',
    empty: 'Aucune pharmacie partenaire disponible pour le moment.',
    locating: 'Recherche de votre position…',
    fallbackNotice: 'Position indisponible : distances calculées depuis le centre de Conakry.',
    noPrescription: 'Commencez par photographier et vérifier votre ordonnance.',
  },

  /** Pickup or delivery, and how the patient share is paid. */
  checkout: {
    pharmacyLabel: 'Pharmacie choisie',
    change: 'Changer',
    fulfilmentTitle: 'Retrait ou livraison',
    retrait: 'Retrait sur place',
    retraitDetail: (pharmacy: string) => `Vous récupérez vos médicaments au comptoir de ${pharmacy}.`,
    livraison: 'Livraison express',
    livraisonDetail: 'Un coursier vous apporte vos médicaments.',
    deliveryFee: 'Frais de livraison (à la charge du patient)',
    noFee: 'Sans frais',
    addressTitle: 'Adresse de livraison',
    paymentTitle: 'Paiement de votre part',
    mobileMoney: 'Mobile Money',
    mobileMoneyDetail: 'Orange Money ou MTN MoMo, une fois le devis accepté.',
    especes: 'Espèces à la remise',
    especesDetail: (when: string) => `Vous payez en espèces ${when}.`,
    especesWhenRetrait: 'au comptoir',
    especesWhenLivraison: 'au coursier',
    summaryTitle: 'Estimation',
    patientShare: 'Votre part estimée',
    total: 'Total estimé',
    estimateNote: 'Estimation — la pharmacie confirme le montant exact dans son devis.',
    submit: 'Envoyer à la pharmacie',
    sending: 'Envoi…',
    missing: 'Il manque des informations : revenez à l’ordonnance.',
  },

  /** Picking up a prepared order at the counter. */
  retrait: {
    title: 'Votre commande est prête',
    intro: (pharmacy: string) => `Présentez ce QR ou ce code au comptoir de ${pharmacy}.`,
    qrLabel: 'Votre QR d’adhérent',
    qrUnavailable: 'QR indisponible : donnez le code ci-dessous au pharmacien.',
    rotatesIn: (seconds: number) => `Le QR se renouvelle dans ${seconds} s`,
    codeLabel: 'Code de retrait',
    notReadyTitle: 'Pas encore prête',
    notReadyBody:
      'Votre code de retrait s’affichera ici dès que la pharmacie aura préparé votre commande.',
    doneTitle: 'Commande retirée',
    doneBody: 'Vos médicaments vous ont été remis au comptoir.',
    payCash: (amount: string) => `Vous paierez ${amount} en espèces au comptoir.`,
    doNotShare:
      'Ne partagez ce code avec personne : il prouve que vous avez retiré vos médicaments.',
  },

  /**
   * Payment wording per payment method and fulfilment, chosen with
   * `paymentCopyKey`. Cash orders never claim "nothing to pay"; pickup orders
   * never mention delivery.
   */
  paymentCopy: {
    mobileMoneyLivraison: {
      approveNote:
        'En acceptant, vous bloquez ces prix. Vous ne réglerez que votre part par Mobile Money ; votre assurance rembourse la pharmacie directement.',
      yourShare: 'Votre part (ticket modérateur + livraison)',
      shareBreakdown: (medicines: string, delivery: string, _total: string) =>
        `${medicines} de médicaments + ${delivery} de livraison. Rien à payer à la livraison.`,
      escrowNote:
        'Votre paiement est conservé par DÔCTÔLI jusqu’à la livraison. Si la livraison échoue, vous êtes remboursé intégralement.',
      receptionNote: (id: string, _amount: string) =>
        `Commande ${id}. Vous n’avez rien à payer au coursier.`,
    },
    mobileMoneyRetrait: {
      approveNote:
        'En acceptant, vous bloquez ces prix. Vous ne réglerez que votre part par Mobile Money ; votre assurance rembourse la pharmacie directement.',
      yourShare: 'Votre part (ticket modérateur)',
      shareBreakdown: (medicines: string, _delivery: string, _total: string) =>
        `${medicines} de médicaments, retrait au comptoir. Rien à payer au comptoir.`,
      escrowNote:
        'Votre paiement est conservé par DÔCTÔLI jusqu’à la remise au comptoir. Si la commande n’est pas retirée, vous êtes remboursé intégralement.',
      receptionNote: (id: string, _amount: string) => `Commande ${id}.`,
    },
    especesLivraison: {
      approveNote:
        'En acceptant, vous bloquez ces prix. Vous paierez votre part en espèces à la remise. Votre assurance rembourse la pharmacie directement.',
      yourShare: 'Votre part (ticket modérateur + livraison)',
      shareBreakdown: (medicines: string, delivery: string, total: string) =>
        `${medicines} de médicaments + ${delivery} de livraison. À régler en espèces à la livraison : ${total}`,
      escrowNote: 'Rien n’est débité dans l’application : vous payez en espèces à la remise.',
      receptionNote: (id: string, amount: string) =>
        `Commande ${id}. Remettez ${amount} en espèces au coursier.`,
    },
    especesRetrait: {
      approveNote:
        'En acceptant, vous bloquez ces prix. Vous paierez votre part en espèces à la remise. Votre assurance rembourse la pharmacie directement.',
      yourShare: 'Votre part (ticket modérateur)',
      shareBreakdown: (medicines: string, _delivery: string, total: string) =>
        `${medicines} de médicaments. À régler en espèces au comptoir : ${total}`,
      escrowNote: 'Rien n’est débité dans l’application : vous payez en espèces au comptoir.',
      receptionNote: (id: string, amount: string) =>
        `Commande ${id}. Remettez ${amount} en espèces au comptoir.`,
    },
  },

  tracking: {
    notFound: 'Commande introuvable.',
    steps: {
      RECUE: 'Reçue par la pharmacie',
      EN_ATTENTE: 'Devis',
      PREPARE: 'Préparation',
      EN_COURS_DE_LIVRAISON: 'Livraison',
      LIVRE: 'Reçue par vous',
    },
    stepDetails: {
      RECUE: 'Votre demande est arrivée au comptoir.',
      EN_ATTENTE: 'La pharmacie chiffre votre ordonnance.',
      PREPARE: 'Vos médicaments sont en cours d’emballage.',
      EN_COURS_DE_LIVRAISON: 'Un coursier a récupéré votre sac scellé.',
      LIVRE: 'Remise contre votre code de réception.',
    },
    paidDetail: 'Payé. La pharmacie prépare votre commande.',
    paymentPendingDetail: 'Paiement en attente de confirmation.',
    quoteAcceptedDetail: 'Devis accepté. Il reste votre part à régler.',
    inProgress: (detail: string) => `${detail} En cours…`,
    pharmacy: 'Pharmacie',
    courier: 'Votre coursier',
    yourShare: 'Votre part',
    coveredByInsurer: (amount: string) => `${amount} pris en charge par votre assurance`,
    deliveryAddress: 'Adresse de livraison',
    deliveredTitle: '✅ Livraison confirmée',
    deliveredBody: 'Votre reçu est disponible et vous a été envoyé par SMS.',
    seeQuote: 'Voir le devis',
    paymentPendingTitle: 'Paiement en cours de confirmation',
    paymentPendingBody: (reference: string) =>
      `Validez le message Mobile Money sur votre téléphone. Référence ${reference}.`,
    paymentConfirmedTitle: 'Paiement confirmé',
    paymentConfirmedBody: 'La pharmacie prépare votre commande. Vous n’avez plus rien à faire.',
    payMyShare: 'Payer ma part',
    showReceptionQr: 'Afficher mon QR de réception',
    backHome: 'Retour à l’accueil',
    nothingToPayCourier: 'Vous n’avez rien à payer au coursier à la livraison.',
    /** Labels that differ for a pickup order; the courier step is not shown. */
    retraitSteps: {
      PREPARE: 'Prête au comptoir',
      LIVRE: 'Retirée par vous',
    },
    retraitStepDetails: {
      PREPARE: 'Vos médicaments vous attendent à la pharmacie.',
      LIVRE: 'Remise au comptoir contre votre QR ou votre code.',
    },
    readyForPickup: 'Votre commande est prête : présentez ce code au comptoir',
    pickedUpTitle: '✅ Commande retirée',
    pickedUpBody: 'Vos médicaments vous ont été remis au comptoir.',
    cashDueTitle: 'Paiement en espèces',
    cashDue: (amount: string) => `Vous paierez ${amount} en espèces à la remise.`,
    pickupAt: 'Retrait au comptoir',
    simulateHandover: 'Simuler la remise au comptoir',
    nothingToPayCounter: 'Présentez votre QR ou votre code au comptoir pour retirer vos médicaments.',
  },

  quote: {
    preparingTitle: 'Devis en préparation',
    preparingBody: (pharmacy: string) =>
      `${pharmacy} vérifie votre ordonnance. Vous recevrez une notification dès que le devis est prêt.`,
    fallbackPharmacy: 'La pharmacie',
    expiredTitle: 'Ce devis a expiré',
    expiredBody:
      'Les prix ne sont plus garantis. Demandez un nouveau devis à la pharmacie.',
    blockedTitle: 'Accord préalable en attente',
    blockedBody:
      'Un médicament nécessite l’accord de votre assurance. En attendant, il est compté entièrement à votre charge dans le total ci-dessous.',
    locked: 'Devis accepté. Les prix sont bloqués.',
    approve: 'Accepter et payer',
    back: 'Retour',
  },

  breakdown: {
    substitution: (prescribed: string) => `Substitution générique — prescrit : ${prescribed}`,
    awaitingAuthorisation: 'En attente de l’accord de votre assurance',
    uncovered: 'Non couvert — à votre charge',
    refuseLine: 'Retirer cette ligne',
    refused: 'Retirée de la commande',
    medicinesTotal: 'Total médicaments',
    deliveryFee: 'Frais de livraison',
    coveredBy: (percent: number) => `Pris en charge par votre assurance (${percent}%)`,
    totalToPay: 'Total à payer',
  },

  pay: {
    amountLabel: 'Montant à payer maintenant',
    amountBreakdown: (share: string, delivery: string) =>
      `${share} de ticket modérateur + ${delivery} de livraison`,
    amountShareOnly: (share: string) => `${share} de ticket modérateur, retrait au comptoir`,
    walletLabel: 'Portefeuille Mobile Money',
    walletPlaceholder: 'Numéro du portefeuille — ex : 622 00 00 00',
    walletTooShort: (min: number) => `Le numéro du portefeuille doit comporter au moins ${min} chiffres.`,
    submit: (amount: string) => `Payer ${amount}`,
    confirmOnPhoneTitle: 'Confirmez sur votre téléphone',
    confirmOnPhoneBody: (provider: string, amount: string) =>
      `Un message ${provider} vient de vous être envoyé. Validez-le pour payer ${amount}.`,
    reference: (reference: string) => `Référence ${reference}`,
    refusedTitle: 'Paiement refusé',
    refusedBody:
      'Aucun montant n’a été débité. Vérifiez le solde de votre portefeuille et réessayez.',
    cashTitle: 'Paiement en espèces',
    cashBody: (amount: string) => `Vous paierez ${amount} en espèces à la remise.`,
    cashBack: 'Suivre ma commande',
  },

  reception: {
    notYetTitle: 'Pas encore disponible',
    notYetBody:
      'Votre code de réception s’affichera ici dès que le coursier aura récupéré votre colis à la pharmacie.',
    showToCourier: 'Montrez ce code au coursier',
    rotatesIn: (seconds: number) => `Le code se renouvelle dans ${seconds} s`,
    fallbackLabel: 'Si le scan ne fonctionne pas, dictez ce code',
    doNotShare:
      'Ne partagez ce code avec personne : il confirme la réception de vos médicaments.',
  },
};
