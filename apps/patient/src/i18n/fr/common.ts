import type { CatalogueItem, DispensingClass } from '@doctoli/domain/catalogue';
import type { ConsultationStatus, Severity } from '@doctoli/domain/consultation';
import type { OrderStatus } from '@doctoli/domain/order';

/**
 * The words shared across screens, plus the labels for the domain's own
 * enumerations.
 *
 * Status labels live here rather than in `@/domain` on purpose: a status is a
 * fact about an order, but its wording is a fact about the reader. Keeping the
 * two apart is what lets the same `LIVRE` render as "Livrée" or "Delivered"
 * without the state machine knowing either word exists.
 */
export const commonFr = {
  continue: 'Continuer',
  splashTagline: 'Vos médicaments, livrés',
  splashStatus: 'INITIALISATION…',
  pleaseWait: 'Patientez…',
  retry: 'Réessayer',
  cancel: 'Annuler',
  close: 'Fermer',
  none: 'Aucun',
  loading: 'Chargement…',

  tabs: {
    orders: 'Commandes',
    network: 'Réseau',
    pharmacy: 'Pharmacie',
    consult: 'Consulter',
    profile: 'Profil',
  },

  /** Stack headers, which the navigator draws rather than a screen. */
  screenTitles: {
    newOrder: 'Nouvelle ordonnance',
    prescriptionReview: 'Vérifier l’ordonnance',
    cart: 'Votre panier',
    history: 'Historique',
    directOrder: 'Commande sans ordonnance',
    newConsultation: 'Décrire mes symptômes',
    consultation: 'Ma consultation',
    voucher: 'Prise en charge',
    orderTracking: 'Suivi de commande',
    quote: 'Votre devis',
    payment: 'Paiement',
    reception: 'Réception',
    pharmacyChoice: 'Choisir la pharmacie',
    checkout: 'Retrait et paiement',
    retrait: 'Retrait au comptoir',
  },

  /** The sentence-length status of an order, for a line of its own. */
  orderStatus: {
    EN_ATTENTE: 'En attente de validation par la pharmacie',
    EN_ATTENTE_ACCORD: 'En attente de l’accord de votre assurance',
    PREPARE: 'Préparation terminée, coursier en cours d’affectation',
    EN_COURS_DE_LIVRAISON: 'Coursier en route',
    LIVRE: 'Livrée',
    REJETEE_PHARMACIE: 'Refusée par la pharmacie',
    ANNULEE_PATIENT: 'Annulée',
    EXPIREE: 'Expirée',
    ECHEC_PAIEMENT: 'Paiement échoué',
    LIVRAISON_ECHOUEE: 'Livraison non aboutie',
    RETOURNEE: 'Retournée à la pharmacie',
  } as Record<OrderStatus, string>,

  /**
   * The same statuses, short enough for a badge beside an order number on a
   * 360dp phone. A separate map rather than the sentence truncated at render
   * time, because "En attente de validation par la ph…" is not a shorter
   * label, it is a broken one.
   */
  orderBadge: {
    EN_ATTENTE: 'En attente',
    EN_ATTENTE_ACCORD: 'Accord assurance',
    PREPARE: 'Préparée',
    EN_COURS_DE_LIVRAISON: 'En livraison',
    LIVRE: 'Livrée',
    REJETEE_PHARMACIE: 'Refusée',
    ANNULEE_PATIENT: 'Annulée',
    EXPIREE: 'Expirée',
    ECHEC_PAIEMENT: 'Paiement échoué',
    LIVRAISON_ECHOUEE: 'Non aboutie',
    RETOURNEE: 'Retournée',
  } as Record<OrderStatus, string>,

  consultationStatus: {
    ENVOYEE: 'Envoyée — en attente d’un médecin',
    EN_EXAMEN: 'Un médecin examine votre demande',
    REPONDUE: 'Réponse reçue',
    ORDONNANCE_EMISE: 'Ordonnance délivrée',
    ORIENTEE_URGENCE: 'À traiter en urgence',
    CLOTUREE: 'Clôturée',
  } as Record<ConsultationStatus, string>,

  consultationBadge: {
    ENVOYEE: 'Envoyée',
    EN_EXAMEN: 'En examen',
    REPONDUE: 'Réponse reçue',
    ORDONNANCE_EMISE: 'Ordonnance émise',
    ORIENTEE_URGENCE: 'Urgence',
    CLOTUREE: 'Clôturée',
  } as Record<ConsultationStatus, string>,

  severity: {
    legere: 'Légère',
    moderee: 'Modérée',
    severe: 'Sévère',
  } as Record<Severity, string>,

  dispensing: {
    libre: 'Sans ordonnance',
    liste_i: 'Sur ordonnance',
    liste_ii: 'Sur ordonnance — liste II',
  } as Record<DispensingClass, string>,

  /** The form printed on the box, for a catalogue row. */
  form: {
    comprimé: 'Comprimé',
    gélule: 'Gélule',
    sirop: 'Sirop',
    sachet: 'Sachet',
    injectable: 'Injectable',
    pommade: 'Pommade',
    dispositif: 'Dispositif',
  } as Record<CatalogueItem['form'], string>,

  prescriptionRequired: (label: string) => `${label} ne peut pas être vendu sans ordonnance`,

  location: {
    useCurrent: 'Utiliser ma position actuelle',
    title: 'Votre position',
    locating: 'Recherche de votre position…',
    resolving: 'Recherche de l’adresse…',
    dragHint: 'Déplacez le repère si votre porte est un peu plus loin.',
    unknownAddress: 'Adresse introuvable — vous pourrez la compléter à la main.',
    denied: 'DÔCTÔLI n’a pas accès à votre position. Autorisez-la dans les réglages, ou saisissez l’adresse à la main.',
    failed: 'Impossible de trouver votre position. Réessayez ou saisissez l’adresse à la main.',
    confirm: 'Confirmer cette adresse',
  },
};
