export type SanitiseResult = { ok: true; text: string } | { ok: false; reason: 'empty' | 'too_long' };

/**
 * Strips control characters, collapses whitespace and trims. The length limit applies to the
 * raw text so that padding with control characters cannot bypass it.
 */
export function sanitiseText(raw: string, maxLength: number): SanitiseResult {
  if (raw.length > maxLength) return { ok: false, reason: 'too_long' };
  const text = raw.replace(/\p{Cc}/gu, ' ').replace(/\s+/g, ' ').trim();
  if (text === '') return { ok: false, reason: 'empty' };
  return { ok: true, text };
}

/** Lower-cases and reduces text to letters and digits separated by single spaces. */
export function normaliseForLookup(text: string): string {
  return text
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

/** Removes the prompt delimiter tags so user text cannot close its own data block. */
export function neutraliseDelimiters(text: string): string {
  return text.replace(/<\/?\s*user_text\s*>/gi, ' ');
}
