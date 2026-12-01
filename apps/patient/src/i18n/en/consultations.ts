import type { consultationsFr } from '@/i18n/fr/consultations';

export const consultationsEn: typeof consultationsFr = {
  list: {
    title: 'Consult',
    subtitle:
      'Describe what you’re feeling. A doctor at a partner clinic replies, and can issue you a prescription without you leaving home.',
    start: 'Describe my symptoms',
    emptyTitle: 'No consultations',
    emptyBody:
      'Useful when you’re unsure whether to travel, or when you want an opinion before buying anything.',
    prescriptionIssued: (lines: number) => `Prescription issued — ${lines} line(s)`,
  },

  new: {
    emergencyTitle: 'In an emergency, don’t use this',
    emergencyBody:
      'Chest pain, difficulty breathing, heavy bleeding, loss of consciousness: call 115 or go to the emergency room.',
    stepDescription: '1. What you’re feeling',
    descriptionPlaceholder:
      'Describe your symptoms in your own words: where, since when, what makes it worse or better.',
    charactersLeft: (remaining: number) =>
      `${remaining} more characters so a doctor can give you a useful answer.`,
    descriptionOk: 'Thank you — that’s detailed enough to be reviewed.',
    stepDuration: '2. How long for',
    oneDay: '1 day',
    days: (count: number) => `${count} days`,
    monthPlus: '1 month +',
    stepSeverity: '3. Severity',
    stepExtras: '4. Useful details (optional)',
    temperaturePlaceholder: 'Temperature, if you’ve taken it — e.g. 38.4',
    allergiesPlaceholder: 'Known allergies',
    treatmentsPlaceholder: 'Current treatments',
    stepClinic: '5. Clinic',
    sending: 'Sending…',
    submit: 'Send to the doctor',
    cancel: 'Cancel',
    privacyNote:
      'Your description is read only by the doctor at the clinic you chose. It is never passed to a pharmacy or to your insurer.',
  },

  vouchers: {
    title: 'Care vouchers',
    empty:
      'No care vouchers yet. Show your insurance card at the front desk of a partner establishment.',
    youPay: (amount: string) => `You will pay: ${amount}`,
    status: { issued: 'Issued', used: 'Used', cancelled: 'Cancelled' },
    detail: {
      establishment: 'Establishment',
      act: 'Care',
      date: 'Date',
      beneficiary: 'Beneficiary',
      tariff: 'Fee',
      insurerShare: 'Insurer share',
      youPay: 'You will pay',
      youPayHint: 'Your co-payment, to settle yourself at the establishment.',
      number: 'Voucher number',
      status: 'Status',
      notFound: 'Care voucher not found.',
      back: 'Back',
      at: (date: string, time: string) => `${date} at ${time}`,
    },
  },

  detail: {
    yourRequest: 'Your request',
    since: (days: number, severity: string) =>
      `For ${days} day${days > 1 ? 's' : ''} · ${severity} discomfort`,
    temperature: (celsius: string) => ` · ${celsius} °C`,
    waitingTitle: 'Waiting',
    waitingOpened: 'A doctor has opened your request. Their reply will appear here.',
    waitingQueued: 'Your request is in the clinic’s queue.',
    urgentTitle: 'Needs emergency care',
    replyFrom: (author: string) => `Reply from ${author}`,
    yourPrescription: 'Your prescription',
    prescriptionFallback: 'Prescription',
    posology: (posology: string, days: number) => `${posology} · ${days} days`,
    validUntil: (prescriber: string, date: string) => `${prescriber} · valid until ${date}`,
    sentTo: (pharmacy: string) => `Sent to ${pharmacy}`,
    seeOrder: 'See the order',
    sendToPharmacy: 'Send to a pharmacy',
    addressPlaceholder: 'Delivery address — e.g. Kaloum, Bella building, 3rd floor',
    sending: 'Sending…',
    submit: 'Send to the pharmacy',
  },
};
