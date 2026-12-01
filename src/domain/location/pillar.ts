export interface PillarMatch {
  column: string;
  row: number;
  /** True when the pattern is a real grid position: column A-H, row 1-14. */
  valid: boolean;
}

const PILLAR = /(?:^| )(?:pillar |pole |column )?([a-z]) ?(\d{1,2})(?= |$)/;
const PILLAR_WORD = /(?:^| )(?:pillar|pole|column) ([a-z]) ?(\d{1,3})(?= |$)/;

/**
 * Reads a pillar from normalised text: `b12`, `b 12`, `pillar b 12`. A bare letter-digit pair only counts
 * when its letter is a grid column (A-H); with the word "pillar" any letter is read so "pillar z99" is reported invalid.
 */
export function parsePillar(normalised: string): PillarMatch | undefined {
  const withWord = PILLAR_WORD.exec(normalised);
  const bare = PILLAR.exec(normalised);
  const found = withWord ?? (bare !== null && /^[a-h]$/.test(bare[1] ?? '') ? bare : null);
  if (found === null) return undefined;
  const column = (found[1] ?? '').toUpperCase();
  const row = Number(found[2]);
  return { column, row, valid: /^[A-H]$/.test(column) && row >= 1 && row <= 14 };
}
