import type { commonFr } from '@/i18n/fr/common';

export const commonEn: typeof commonFr = {
  continue: 'Continue',
  splashTagline: 'Your medicines, delivered',
  splashStatus: 'STARTING UP…',
  pleaseWait: 'One moment…',
  retry: 'Try again',
  cancel: 'Cancel',
  close: 'Close',
  none: 'None',
  loading: 'Loading…',

  tabs: {
    orders: 'Orders',
    network: 'Network',
    pharmacy: 'Pharmacy',
    consult: 'Consult',
    profile: 'Profile',
  },

  screenTitles: {
    newOrder: 'New prescription',
    prescriptionReview: 'Check the prescription',
    cart: 'Your basket',
    history: 'History',
    directOrder: 'Order without a prescription',
    newConsultation: 'Describe my symptoms',
    consultation: 'My consultation',
    voucher: 'Care voucher',
    orderTracking: 'Order tracking',
    quote: 'Your quote',
    payment: 'Payment',
    reception: 'Handover',
    pharmacyChoice: 'Choose the pharmacy',
    checkout: 'Pickup and payment',
    retrait: 'Counter pickup',
  },

  orderStatus: {
    EN_ATTENTE: 'Waiting for the pharmacy to review it',
    EN_ATTENTE_ACCORD: 'Waiting for your insurer’s approval',
    PREPARE: 'Prepared — a courier is being assigned',
    EN_COURS_DE_LIVRAISON: 'Courier on the way',
    LIVRE: 'Delivered',
    REJETEE_PHARMACIE: 'Refused by the pharmacy',
    ANNULEE_PATIENT: 'Cancelled',
    EXPIREE: 'Expired',
    ECHEC_PAIEMENT: 'Payment failed',
    LIVRAISON_ECHOUEE: 'Delivery not completed',
    RETOURNEE: 'Returned to the pharmacy',
  },

  orderBadge: {
    EN_ATTENTE: 'Pending',
    EN_ATTENTE_ACCORD: 'Insurer approval',
    PREPARE: 'Prepared',
    EN_COURS_DE_LIVRAISON: 'Out for delivery',
    LIVRE: 'Delivered',
    REJETEE_PHARMACIE: 'Refused',
    ANNULEE_PATIENT: 'Cancelled',
    EXPIREE: 'Expired',
    ECHEC_PAIEMENT: 'Payment failed',
    LIVRAISON_ECHOUEE: 'Not completed',
    RETOURNEE: 'Returned',
  },

  consultationStatus: {
    ENVOYEE: 'Sent — waiting for a doctor',
    EN_EXAMEN: 'A doctor is reviewing your request',
    REPONDUE: 'Reply received',
    ORDONNANCE_EMISE: 'Prescription issued',
    ORIENTEE_URGENCE: 'Needs emergency care',
    CLOTUREE: 'Closed',
  },

  consultationBadge: {
    ENVOYEE: 'Sent',
    EN_EXAMEN: 'Under review',
    REPONDUE: 'Replied',
    ORDONNANCE_EMISE: 'Prescription issued',
    ORIENTEE_URGENCE: 'Emergency',
    CLOTUREE: 'Closed',
  },

  severity: {
    legere: 'Mild',
    moderee: 'Moderate',
    severe: 'Severe',
  },

  dispensing: {
    libre: 'No prescription needed',
    liste_i: 'Prescription required',
    liste_ii: 'Prescription required — schedule II',
  },

  form: {
    comprimé: 'Tablet',
    gélule: 'Capsule',
    sirop: 'Syrup',
    sachet: 'Sachet',
    injectable: 'Injectable',
    pommade: 'Ointment',
    dispositif: 'Device',
  },

  prescriptionRequired: (label: string) => `${label} cannot be sold without a prescription`,

  location: {
    useCurrent: 'Use my current location',
    title: 'Your location',
    locating: 'Finding your location…',
    resolving: 'Looking up the address…',
    dragHint: 'Move the pin if your door is a little further away.',
    unknownAddress: 'Address not found — you can complete it by hand.',
    denied: 'DÔCTÔLI can’t access your location. Allow it in Settings, or type the address by hand.',
    failed: 'We couldn’t find your location. Try again or type the address by hand.',
    confirm: 'Confirm this address',
  },
};
