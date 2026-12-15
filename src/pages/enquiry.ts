import { z } from 'zod';
import { SERVICES } from '../content/data.js';
import { EMAIL, length, line, lines, optional, parseForm, required } from '../site/form.js';
import { LANGS } from '../site/i18n.js';

/** What the enquiry form sends. Every field is optional on the wire. */
export interface EnquiryInput {
  name?: unknown;
  email?: unknown;
  organisation?: unknown;
  service?: unknown;
  timeline?: unknown;
  message?: unknown;
  /** Website or reference link (optional). */
  reference?: unknown;
  /** Approximate budget, in the visitor's own words (optional). */
  budget?: unknown;
  /** Honeypot: hidden from people, filled in by simple bots. */
  website?: unknown;
}

export interface Enquiry {
  name: string;
  email: string;
  organisation: string;
  service: string;
  timeline: string;
  message: string;
  reference: string;
  budget: string;
}

export type EnquiryField = keyof Enquiry;
export type EnquiryError = 'required' | 'email' | 'tooLong' | 'tooShort' | 'choice';

export const TIMELINES = ['flexible', 'asap', 'month', 'quarter'] as const;
export const LIMITS = { name: 120, email: 200, organisation: 160, message: 4000, messageMin: 10, reference: 300, budget: 120 } as const;

/** Service values the form offers: every service title, plus "other". */
export const SERVICE_VALUES = new Set<string>(['other', ...SERVICES.flatMap((s) => LANGS.map((l) => s.title[l]))]);

const CLEAN = { name: line, email: line, organisation: line, service: line, timeline: line, message: lines, reference: line, budget: line, website: line };

const SCHEMA = z.object({
  name: required(LIMITS.name),
  email: required(LIMITS.email).pipe(z.string().regex(EMAIL, 'email')),
  organisation: optional(LIMITS.organisation),
  service: z.string().refine((s) => s === '' || SERVICE_VALUES.has(s), 'choice'),
  timeline: z.union([z.literal(''), z.enum(TIMELINES)], { error: 'choice' }),
  message: required(LIMITS.message).refine((s) => length(s) >= LIMITS.messageMin, 'tooShort'),
  reference: optional(LIMITS.reference),
  budget: optional(LIMITS.budget),
  website: z.string(),
});

export type EnquiryResult =
  | { ok: true; enquiry: Enquiry; bot: boolean }
  | { ok: false; values: Enquiry; errors: Partial<Record<EnquiryField, EnquiryError>> };

/**
 * Checks an enquiry (see site/form.ts): every field is cleaned to one plain
 * line (the message keeps its paragraphs), then checked. Returns the cleaned
 * values, or the values with an error code per field.
 */
export function validateEnquiry(input: EnquiryInput): EnquiryResult {
  const r = parseForm(CLEAN, SCHEMA, input);
  const { website, ...values } = r.values;
  if (!r.ok) {
    const { website: _ignored, ...errors } = r.errors;
    return { ok: false, values, errors: errors as Partial<Record<EnquiryField, EnquiryError>> };
  }
  return { ok: true, enquiry: values, bot: website !== '' };
}
