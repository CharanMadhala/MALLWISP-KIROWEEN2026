export const MAX_LOCATION_TEXT = 1000;

/** Lower case, no control characters or punctuation, single spaces, spelled-out ordinals. */
export function normalise(text: string): string {
  const cleaned = text
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .toLowerCase()
    .replace(/['\u2019`]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
  return cleaned
    .split(' ')
    .map((word) => ORDINALS[word] ?? word)
    .join(' ');
}

const ORDINALS: Readonly<Record<string, string>> = { '1st': 'first', '2nd': 'second', '3rd': 'third' };

/** Words that carry no place information. */
export const FILLER = new Set([
  'i', 'im', 'am', 'in', 'at', 'near', 'by', 'next', 'to', 'the', 'a', 'an', 'close', 'outside', 'beside', 'around',
  'standing', 'is', 'on', 'of', 'my', 'now', 'right', 'currently', 'are', 'we', 'inside', 'opposite', 'front', 'here',
  'floor', 'level', 'near', 'nearby', 'u', 'ill', 'just', 'there',
]);
