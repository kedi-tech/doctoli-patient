import type { ordersFr } from '@/i18n/fr/orders';

export const ordersEn: typeof ordersFr = {
  list: {
    title: 'Your orders',
    subtitle: 'Follow your prescriptions and your pharmacy purchases.',
    emptyTitle: 'No orders in progress',
    emptyWithHistory:
      'Everything has arrived. Past orders stay in your history, under Profile.',
    emptyFirstTime:
      'Photograph your paper prescription and get your medicines delivered to your door.',
    newOrder: 'New prescription',
  },

  row: {
    yourShare: 'Your share',
  },

  history: {
    finishedCount: (count: number) => `${count} finished order${count > 1 ? 's' : ''}`,
    spentNote:
      'Total paid out of your own pocket on delivered orders, excluding what your insurer covered.',
    emptyTitle: 'Nothing in your history',
    emptyBody:
      'Orders that were delivered, cancelled or refused will appear here, with what you paid.',
  },

  catalogue: {
    title: 'Pharmacy',
    subtitle:
      'Order what can be sold without a prescription. Everything else needs one — that’s the law, and it’s what protects your treatment.',
    searchPlaceholder: 'Paracetamol, malaria test, ORS…',
    outOfStock: 'Out of stock',
    add: 'Add',
    addA11y: (label: string) => `Add ${label}`,
    sendPrescription: 'Send a prescription',
    noResultsTitle: 'No results',
    noResultsBody: (query: string) =>
      `Nothing matches “${query}”. If it’s a prescription medicine, photograph your prescription — the pharmacy takes it from there.`,
    viewBasket: (count: number) => `View basket · ${count} item${count > 1 ? 's' : ''}`,
    indicativeTotal: (amount: string) => `Indicative total ${amount}`,
    basketA11y: (count: number, total: string) =>
      `View basket, ${count} item${count > 1 ? 's' : ''}, total ${total}`,
    stepperRemove: (label: string) => `Remove one ${label}`,
    stepperAdd: (label: string) => `Add one ${label}`,
  },

  cart: {
    emptyTitle: 'Your basket is empty',
    emptyBody: 'Add over-the-counter products from the pharmacy.',
    emptyAction: 'Go to the pharmacy',
    perUnit: (amount: string) => `${amount} each`,
    indicativeTotal: 'Indicative total',
    confirmNote:
      'The pharmacy confirms prices and availability before you pay. Delivery is added to the quote.',
    clear: 'Empty the basket',
  },

  direct: {
    stepBasket: '1. Your basket',
    indicativeTotal: 'Indicative total',
    notReimbursable:
      'Over-the-counter purchase: it isn’t reimbursable, so you pay in full. The pharmacy confirms prices before payment.',
    stepPharmacy: '2. Pharmacy',
    stepAddress: '3. Delivery address',
    addressPlaceholder: 'e.g. Kaloum, Bella building, 3rd floor',
    courierNotePlaceholder: 'Note for the courier (optional)',
    sending: 'Sending…',
    submit: 'Send to the pharmacy',
    back: 'Back',
  },

  new: {
    stepPrescription: '1. Your prescription',
    cameraTitle: 'Camera access',
    cameraBody:
      'We need the camera to take a photo of your paper prescription. The photo is encrypted and is only visible to the pharmacy you choose.',
    cameraGrant: 'Allow the camera',
    capture: 'Photograph the prescription',
    captureMore: 'Add a photo',
    maxPhotos: (max: number) => `${max} photos maximum.`,
    removePhoto: 'Remove this photo',
    stepClinic: '2. Prescribing clinic',
    clinicOtherPlaceholder: 'Another clinic or practice — type its name',
    clinicRequired:
      'Required: your insurer reimburses against a prescription issued by an identified establishment.',
    clinicOptional: 'Optional if you are not claiming cover.',
    stepPharmacy: '3. Pharmacy',
    stepAddress: '4. Delivery address',
    choosePharmacy: 'Choose the pharmacy',
    addressPlaceholder: 'e.g. Kaloum, Bella building, 3rd floor',
    courierNotePlaceholder:
      'Note for the courier (optional) — e.g. call when you arrive, blue gate',
    sending: 'Sending…',
    submit: 'Send to the pharmacy',
    cancel: 'Cancel',
    footnote:
      'The pharmacy checks your prescription and sends you a quote. You pay nothing until you have seen exactly what your share is.',
  },

  prescription: {
    read: 'Read the prescription',
    reading: 'Reading…',
    readFailed: 'Could not read it. Try again with a sharper photo.',
    reviewIntro: 'Check what we read on your prescription. You can correct anything.',
    doctor: 'Prescribing doctor',
    date: 'Prescription date (YYYY-MM-DD)',
    dateInvalid: 'Invalid date. Format: YYYY-MM-DD.',
    lines: 'Medicines',
    lineText: 'Medicine as written',
    lineDosage: 'Dosage',
    unmatched: 'Medicine not recognised — choose it from the catalogue',
    matchedWith: (label: string) => `Catalogue: ${label}`,
    pickCatalogue: 'Choose from the catalogue',
    changeCatalogue: 'Change',
    issues: {
      expiree: 'Prescription expired',
      prescripteur_non_partenaire: 'Prescriber outside your insurer’s network',
      doublon: 'Prescription already used',
    },
    prescribingEstablishment: (name: string) => `Prescribing establishment: ${name}`,
    prescribingDoctor: (name: string) => `Doctor: ${name}`,
    toCheck: 'Please check',
    removeLine: 'Remove this medicine',
    confirm: 'Confirm the prescription',
    confirmBlocked: 'Match every medicine to the catalogue to continue.',
    checksTitle: 'Checks',
    expired: (label: string) => `${label}. It can no longer be used: ask your doctor for a new one.`,
    insurerWillReview: 'Your insurer will review this prescription.',
    checksOk: 'Prescription is valid.',
    editPrescription: 'Edit the prescription',
    retake: 'Retake the photo',
  },

  preAuth: {
    title: 'Your estimated coverage',
    beneficiary: 'For',
    covered: 'Covered',
    notCovered: 'Not covered',
    priorAuth: 'Prior authorisation required',
    insurerShare: 'Insurer share',
    patientShare: 'Your share',
    insurerTotal: 'Estimated insurer share',
    youPay: (amount: string) => `You will pay: ${amount}`,
    footnote: 'Estimate — the final amount is confirmed by the pharmacy.',
    continue: 'Continue to the pharmacy',
  },

  /** Choosing the pharmacy a prescription goes to. */
  pharmacy: {
    intro: 'Partner pharmacies, sorted by how much of your prescription they stock, then by distance.',
    introUninsured: 'Pharmacies sorted by how much of your prescription they stock, then by distance.',
    availability: {
      complete: 'Complete',
      partial: (missing: number) => `Partial (${missing} missing)`,
      none: 'None',
    },
    availabilityLabel: 'Prescription availability',
    away: (distance: string) => `${distance} away`,
    noneConfirmTitle: 'Nothing in stock',
    noneConfirm: 'This pharmacy has none of the prescribed medicines in stock. Continue anyway?',
    noneConfirmYes: 'Continue',
    noneConfirmNo: 'Choose another pharmacy',
    empty: 'No partner pharmacy is available right now.',
    locating: 'Finding your position…',
    fallbackNotice: 'Position unavailable: distances are measured from central Conakry.',
    noPrescription: 'Start by photographing and checking your prescription.',
  },

  /** Pickup or delivery, and how the patient share is paid. */
  checkout: {
    pharmacyLabel: 'Chosen pharmacy',
    change: 'Change',
    fulfilmentTitle: 'Pickup or delivery',
    retrait: 'Pick up in store',
    retraitDetail: (pharmacy: string) => `You collect your medicines at the ${pharmacy} counter.`,
    livraison: 'Express delivery',
    livraisonDetail: 'A courier brings your medicines to you.',
    deliveryFee: 'Delivery fee (paid by the patient)',
    noFee: 'Free',
    addressTitle: 'Delivery address',
    paymentTitle: 'Paying your share',
    mobileMoney: 'Mobile Money',
    mobileMoneyDetail: 'Orange Money or MTN MoMo, once you accept the quote.',
    especes: 'Cash on handover',
    especesDetail: (when: string) => `You pay in cash ${when}.`,
    especesWhenRetrait: 'at the counter',
    especesWhenLivraison: 'to the courier',
    summaryTitle: 'Estimate',
    patientShare: 'Your estimated share',
    total: 'Estimated total',
    estimateNote: 'Estimate — the pharmacy confirms the exact amount in its quote.',
    submit: 'Send to the pharmacy',
    sending: 'Sending…',
    missing: 'Some details are missing: go back to the prescription.',
  },

  /** Picking up a prepared order at the counter. */
  retrait: {
    title: 'Your order is ready',
    intro: (pharmacy: string) => `Show this QR or this code at the ${pharmacy} counter.`,
    qrLabel: 'Your member QR',
    qrUnavailable: 'QR unavailable: give the code below to the pharmacist.',
    rotatesIn: (seconds: number) => `The QR renews in ${seconds} s`,
    codeLabel: 'Pickup code',
    notReadyTitle: 'Not ready yet',
    notReadyBody:
      'Your pickup code will appear here as soon as the pharmacy has prepared your order.',
    doneTitle: 'Order collected',
    doneBody: 'Your medicines were handed to you at the counter.',
    payCash: (amount: string) => `You will pay ${amount} in cash at the counter.`,
    doNotShare: 'Do not share this code with anyone: it proves you collected your medicines.',
  },

  /**
   * Payment wording per payment method and fulfilment, chosen with
   * `paymentCopyKey`. Cash orders never claim "nothing to pay"; pickup orders
   * never mention delivery.
   */
  paymentCopy: {
    mobileMoneyLivraison: {
      approveNote:
        'Accepting locks these prices. You pay only your own share by Mobile Money; your insurer reimburses the pharmacy directly.',
      yourShare: 'Your share (co-payment + delivery)',
      shareBreakdown: (medicines: string, delivery: string, _total: string) =>
        `${medicines} of medicines + ${delivery} delivery. Nothing to pay at the door.`,
      escrowNote:
        'DÔCTÔLI holds your payment until delivery. If the delivery fails, you are refunded in full.',
      receptionNote: (id: string, _amount: string) => `Order ${id}. There is nothing to pay the courier.`,
    },
    mobileMoneyRetrait: {
      approveNote:
        'Accepting locks these prices. You pay only your own share by Mobile Money; your insurer reimburses the pharmacy directly.',
      yourShare: 'Your share (co-payment)',
      shareBreakdown: (medicines: string, _delivery: string, _total: string) =>
        `${medicines} of medicines, collected at the counter. Nothing to pay at the counter.`,
      escrowNote:
        'DÔCTÔLI holds your payment until the counter handover. If the order is not collected, you are refunded in full.',
      receptionNote: (id: string, _amount: string) => `Order ${id}.`,
    },
    especesLivraison: {
      approveNote:
        'Accepting locks these prices. You will pay your share in cash on handover. Your insurer reimburses the pharmacy directly.',
      yourShare: 'Your share (co-payment + delivery)',
      shareBreakdown: (medicines: string, delivery: string, total: string) =>
        `${medicines} of medicines + ${delivery} delivery. To pay in cash on delivery: ${total}`,
      escrowNote: 'Nothing is debited in the app: you pay in cash on handover.',
      receptionNote: (id: string, amount: string) => `Order ${id}. Hand ${amount} in cash to the courier.`,
    },
    especesRetrait: {
      approveNote:
        'Accepting locks these prices. You will pay your share in cash on handover. Your insurer reimburses the pharmacy directly.',
      yourShare: 'Your share (co-payment)',
      shareBreakdown: (medicines: string, _delivery: string, total: string) =>
        `${medicines} of medicines. To pay in cash at the counter: ${total}`,
      escrowNote: 'Nothing is debited in the app: you pay in cash at the counter.',
      receptionNote: (id: string, amount: string) => `Order ${id}. Hand ${amount} in cash at the counter.`,
    },
  },

  tracking: {
    notFound: 'Order not found.',
    steps: {
      RECUE: 'Received by the pharmacy',
      EN_ATTENTE: 'Quote',
      PREPARE: 'Preparation',
      EN_COURS_DE_LIVRAISON: 'Delivery',
      LIVRE: 'Received by you',
    },
    stepDetails: {
      RECUE: 'Your request reached the counter.',
      EN_ATTENTE: 'The pharmacy is pricing your prescription.',
      PREPARE: 'Your medicines are being packed.',
      EN_COURS_DE_LIVRAISON: 'A courier has collected your sealed bag.',
      LIVRE: 'Handed over against your reception code.',
    },
    paidDetail: 'Paid. The pharmacy is preparing your order.',
    paymentPendingDetail: 'Payment awaiting confirmation.',
    quoteAcceptedDetail: 'Quote accepted. Your share is still to be paid.',
    inProgress: (detail: string) => `${detail} In progress…`,
    pharmacy: 'Pharmacy',
    courier: 'Your courier',
    yourShare: 'Your share',
    coveredByInsurer: (amount: string) => `${amount} covered by your insurer`,
    deliveryAddress: 'Delivery address',
    deliveredTitle: '✅ Delivery confirmed',
    deliveredBody: 'Your receipt is available and has been sent to you by SMS.',
    seeQuote: 'See the quote',
    paymentPendingTitle: 'Payment being confirmed',
    paymentPendingBody: (reference: string) =>
      `Approve the Mobile Money message on your phone. Reference ${reference}.`,
    paymentConfirmedTitle: 'Payment confirmed',
    paymentConfirmedBody: 'The pharmacy is preparing your order. There is nothing left to do.',
    payMyShare: 'Pay my share',
    showReceptionQr: 'Show my reception QR',
    backHome: 'Back to my orders',
    nothingToPayCourier: 'There is nothing to pay the courier on delivery.',
    /** Labels that differ for a pickup order; the courier step is not shown. */
    retraitSteps: {
      PREPARE: 'Ready at the counter',
      LIVRE: 'Collected by you',
    },
    retraitStepDetails: {
      PREPARE: 'Your medicines are waiting for you at the pharmacy.',
      LIVRE: 'Handed over at the counter against your QR or code.',
    },
    readyForPickup: 'Your order is ready: show this code at the counter',
    pickedUpTitle: '✅ Order collected',
    pickedUpBody: 'Your medicines were handed to you at the counter.',
    cashDueTitle: 'Cash payment',
    cashDue: (amount: string) => `You will pay ${amount} in cash on handover.`,
    pickupAt: 'Pickup at the counter',
    simulateHandover: 'Simulate the counter handover',
    nothingToPayCounter: 'Show your QR or code at the counter to collect your medicines.',
  },

  quote: {
    preparingTitle: 'Quote in preparation',
    preparingBody: (pharmacy: string) =>
      `${pharmacy} is checking your prescription. You’ll get a notification as soon as the quote is ready.`,
    fallbackPharmacy: 'The pharmacy',
    expiredTitle: 'This quote has expired',
    expiredBody: 'The prices are no longer guaranteed. Ask the pharmacy for a new quote.',
    blockedTitle: 'Prior authorisation pending',
    blockedBody:
      'One medicine needs your insurer’s approval. Until it lands, it is counted entirely as your own share in the total below.',
    locked: 'Quote accepted. The prices are locked.',
    approve: 'Accept and pay',
    back: 'Back',
  },

  breakdown: {
    substitution: (prescribed: string) => `Generic substitution — prescribed: ${prescribed}`,
    awaitingAuthorisation: 'Waiting for your insurer’s approval',
    uncovered: 'Not covered — your own share',
    refuseLine: 'Remove this line',
    refused: 'Removed from the order',
    medicinesTotal: 'Medicines total',
    deliveryFee: 'Delivery fee',
    coveredBy: (percent: number) => `Covered by your insurer (${percent}%)`,
    totalToPay: 'Total to pay',
  },

  pay: {
    amountLabel: 'Amount to pay now',
    amountBreakdown: (share: string, delivery: string) =>
      `${share} co-payment + ${delivery} delivery`,
    amountShareOnly: (share: string) => `${share} co-payment, collected at the counter`,
    walletLabel: 'Mobile Money wallet',
    walletPlaceholder: 'Wallet number — e.g. 622 00 00 00',
    walletTooShort: (min: number) => `The wallet number must have at least ${min} digits.`,
    submit: (amount: string) => `Pay ${amount}`,
    confirmOnPhoneTitle: 'Confirm on your phone',
    confirmOnPhoneBody: (provider: string, amount: string) =>
      `A ${provider} message has just been sent to you. Approve it to pay ${amount}.`,
    reference: (reference: string) => `Reference ${reference}`,
    refusedTitle: 'Payment declined',
    refusedBody: 'Nothing was debited. Check your wallet balance and try again.',
    cashTitle: 'Cash payment',
    cashBody: (amount: string) => `You will pay ${amount} in cash on handover.`,
    cashBack: 'Track my order',
  },

  reception: {
    notYetTitle: 'Not available yet',
    notYetBody:
      'Your reception code will appear here as soon as the courier has collected your package from the pharmacy.',
    showToCourier: 'Show this code to the courier',
    rotatesIn: (seconds: number) => `The code renews in ${seconds}s`,
    fallbackLabel: 'If the scan doesn’t work, read out this code',
    doNotShare:
      'Don’t share this code with anyone: it confirms that you received your medicines.',
  },
};
