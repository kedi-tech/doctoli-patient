import type { authFr } from '@/i18n/fr/auth';

export const authEn: typeof authFr = {
  phone: {
    tagline: 'healthcare',
    title: 'Welcome',
    intro:
      'Enter your phone number. We’ll send you a code by SMS to check that it’s really you.',
    label: 'Phone number',
    placeholder: '6XX XX XX XX',
    invalid: 'Enter a 9-digit Guinean mobile number, starting with 6.',
    sendFailed: 'We couldn’t send the code. Check your connection and try again.',
    sending: 'Sending the code…',
    submit: 'Send me the OTP code',
    consent:
      'By continuing, you agree that DÔCTÔLI may process your health data to prepare and deliver your orders. Your prescriptions are never visible to the courier.',
  },

  otp: {
    title: 'Your code',
    sentTo: (phone: string) => `We sent a 6-digit code to +224 ${phone}.`,
    verifying: 'Checking…',
    submit: 'Confirm',
    resend: 'Send the code again',
    resendIn: (seconds: number) => `Send again in ${seconds}s`,
    demoHint: (code: string) => `Demo mode — use the code ${code}`,
    failures: {
      invalid_code: 'Wrong code. Check the SMS and try again.',
      expired: 'That code has expired. Ask for a new one.',
      too_many_attempts: 'Too many attempts. Ask for a new code.',
    },
    verifyFailed: 'We couldn’t check the code. Check your connection.',
    renewed: 'That code was no longer valid, so we sent you a new one. Enter it again.',
    changeNumber: 'Change number',
  },


  profile: {
    step: 'Step 1 of 2',
    title: 'Your profile',
    intro:
      'The pharmacy needs these details to approve your prescription. The courier only ever sees your first name.',
    fullName: 'Full name',
    fullNamePlaceholder: 'As written on your ID document',
    dateOfBirth: 'Date of birth',
    dateOfBirthPlaceholder: 'DD/MM/YYYY',
    dateOfBirthInvalid: 'That date isn’t valid.',
    dateOfBirthHint:
      'The year can be two or four digits — 12/04/85 works as well as 12/04/1985.',
    address: 'Delivery address',
    addressPlaceholder: 'e.g. Kaloum, Bella building, 3rd floor, blue gate',
    addressHint:
      'Describe the landmarks around you — that’s what lets the courier find you.',
    secondaryPhone: 'Second contact (optional)',
    secondaryPhonePlaceholder: '6XX XX XX XX',
    secondaryPhoneInvalid: 'Not a valid Guinean mobile number.',
    saving: 'Saving…',
  },

  consent: {
    title: 'Your consent',
    body: 'I agree to the processing of my health data by DÔCTÔLI and my insurer, to manage my coverage.',
    checkbox: 'I agree',
    submit: 'Continue',
    saving: 'Saving…',
  },

  enrol: {
    title: 'Your insurance',
    intro: 'Add your card so your insurer can cover your purchases.',
    photo: 'Photograph my card (recommended)',
    manual: 'Enter manually',
    resume: 'Resume my saved card',
    later: 'Later',
    laterNote:
      'Without a card you can still see a doctor and buy over-the-counter items at your own cost.',
    photoTitle: 'Photograph my card',
    front: 'Front of the card',
    back: 'Back of the card',
    frontHint: 'Frame the front of the card, flat and readable.',
    backHint: 'Now the back of the card.',
    takePhoto: 'Take the photo',
    retake: 'Retake',
    permissionDenied:
      'Camera access is denied. Allow it in your phone settings, or enter your card manually.',
    switchToManual: 'Enter manually',
    reading: 'Reading in progress…',
    readFailed: 'Reading failed. Retake the photos or enter the card manually.',
    reviewTitle: 'Check your card',
    reviewIntro: 'Read each field and correct it if needed.',
    manualTitle: 'Enter my card',
    toCheck: 'To check',
    lastName: 'Last name',
    firstName: 'First name',
    insurer: 'Insurer',
    company: 'Company',
    companyOptional: 'Company (optional)',
    memberNumber: 'Member number',
    rate: 'Coverage rate (%)',
    validUntil: 'Valid until (YYYY-MM-DD)',
    errors: {
      required: 'Required field.',
      rate: 'Enter a rate between 0 and 100.',
      dateFormat: 'Invalid date (YYYY-MM-DD).',
      datePast: 'The date cannot be in the past.',
    },
    submit: 'Send to my insurer',
    submitting: 'Sending…',
    submittedTitle: 'Card sent',
    submittedBody:
      'Your insurer is checking your rights. You can continue; the status updates automatically.',
    status: {
      en_attente: 'Awaiting verification',
      verifie: 'Rights verified',
      refuse: 'Rights refused',
      expire: 'Rights expired',
    },
    continue: 'Continue',
  },
};
