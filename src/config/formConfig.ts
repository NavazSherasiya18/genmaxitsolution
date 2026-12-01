import type { QuoteContact } from '../utils/websiteQuote';
import type { Currency } from '../data/websitePricing';

export type FormFields = {
  contact: { name: string; email: string; phone: string; service: string; message: string };
  quickAudit: { websiteUrl: string; email: string };
  freeAudit: { websiteUrl: string; fullName: string; email: string; phone: string; serviceInterest: string; targetGoal: string; planId: string };
  verifyDetails: { name: string; email: string; phone: string };
  websiteQuote: QuoteContact & { currency: Currency; selection: string };
};

export type FormType = keyof FormFields;

export const SUBMISSION_SUCCESS = 'Thank you! Your request has been submitted successfully. Our team will contact you shortly.';
export const SUBMISSION_ERROR = 'Unable to confirm your submission. Please try again.';

export const FORM_LIMITS = { name: 120, email: 254, phone: 32, websiteUrl: 500, message: 3000 } as const;

export function isLeadEmail(value: string) {
  return value.length <= FORM_LIMITS.email && /^[a-z\d.!#$%&'*+/=?^_`{|}~-]+@[a-z\d](?:[a-z\d-]*[a-z\d])?(?:\.[a-z\d](?:[a-z\d-]*[a-z\d])?)+$/i.test(value);
}

export function isLeadPhone(value: string) {
  return value.length <= FORM_LIMITS.phone && /^\+?[\d(). \-]+$/.test(value) && /^\d{7,15}$/.test(value.replace(/\D/g, ''));
}

export function isLeadWebsite(value: string) {
  return value.length <= FORM_LIMITS.websiteUrl && /^(?:https?:\/\/)?(?:[\p{L}\d](?:[\p{L}\d-]*[\p{L}\d])?\.)+[\p{L}\d](?:[\p{L}\d-]*[\p{L}\d])?(?::\d{1,5})?(?:[/?#][^\s]*)?$/iu.test(value);
}
