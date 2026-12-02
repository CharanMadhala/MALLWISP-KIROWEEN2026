export interface FloorDetection {
  floorId: string | undefined;
  /** The text with the floor phrase removed. */
  rest: string;
}

// Longest phrases first so "lower ground" is not read as "ground".
const PHRASES: readonly (readonly [string, string])[] = [
  ['food court floor', 'TF'],
  ['lower ground floor', 'LGF'],
  ['upper ground floor', 'UGF'],
  ['lower ground', 'LGF'],
  ['upper ground', 'UGF'],
  ['ground floor', 'UGF'],
  ['basement', 'LGF'],
  ['top floor', 'TF'],
  ['third floor', 'TF'],
  ['second floor', 'SF'],
  ['first floor', 'FF'],
  ['lgf', 'LGF'],
  ['ugf', 'UGF'],
  ['ground', 'UGF'],
  ['third', 'TF'],
  ['second', 'SF'],
  ['first', 'FF'],
  ['tf', 'TF'],
  ['sf', 'SF'],
  ['ff', 'FF'],
];

/** Finds a floor word in normalised text. The first phrase that matches wins; its words are removed. */
export function detectFloor(normalised: string): FloorDetection {
  const padded = ` ${normalised} `;
  for (const [phrase, floorId] of PHRASES) {
    const needle = ` ${phrase} `;
    const at = padded.indexOf(needle);
    if (at >= 0) {
      const rest = (padded.slice(0, at) + ' ' + padded.slice(at + needle.length)).replace(/\s+/g, ' ').trim();
      return { floorId, rest };
    }
  }
  return { floorId: undefined, rest: normalised };
}
