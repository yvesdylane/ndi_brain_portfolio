import { z } from 'zod';
import { multiLine, oneLine } from './sanitize.js';

/**
 * Form handling shared by every form on the site:
 * 1. each field is first cleaned into a plain string (anything that is not a
 *    string, such as an array or object a crafted request sends, becomes '');
 * 2. the cleaned values are checked against a Zod schema whose messages are
 *    error codes the page translates.
 * The cleaned values come back either way, so a page can show the form again.
 */
export type Cleaner = (value: unknown) => string;

/** One line of text: control characters and line breaks removed, spaces collapsed. */
export const line: Cleaner = (v) => oneLine(v);
/** Several lines of text: paragraphs kept, other invisible characters removed. */
export const lines: Cleaner = (v) => multiLine(v);
/** Exactly what was typed (passwords), but only if it is a string. */
export const raw: Cleaner = (v) => (typeof v === 'string' ? v : '');

/** A field's length counted as people see it (an emoji is one character). */
export const length = (s: string) => [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(s)].length;

/** Required text of at most `max` characters. */
export const required = (max: number) =>
  z
    .string()
    .min(1, 'required')
    .refine((s) => length(s) <= max, 'tooLong');

/** Optional text of at most `max` characters. */
export const optional = (max: number) => z.string().refine((s) => length(s) <= max, 'tooLong');

/** A pragmatic email check: one @, no spaces, a dot in the domain. */
export const EMAIL = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;

export type FormResult<K extends string, T> =
  | { ok: true; data: T; values: Record<K, string> }
  | { ok: false; values: Record<K, string>; errors: Partial<Record<K, string>> };

export function parseForm<K extends string, S extends z.ZodType>(
  cleaners: Record<K, Cleaner>,
  schema: S,
  body: unknown,
): FormResult<K, z.infer<S>> {
  const input = body && typeof body === 'object' ? (body as Record<string, unknown>) : {};
  const values = Object.fromEntries(Object.entries<Cleaner>(cleaners).map(([k, clean]) => [k, clean(input[k])])) as Record<K, string>;
  const parsed = schema.safeParse(values);
  if (parsed.success) return { ok: true, data: parsed.data, values };
  const errors: Partial<Record<K, string>> = {};
  for (const issue of parsed.error.issues) {
    const key = issue.path[0] as K;
    errors[key] ??= issue.message;
  }
  return { ok: false, values, errors };
}
