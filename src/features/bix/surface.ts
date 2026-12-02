export interface Rgba {
  r: number;
  g: number;
  b: number;
  a: number;
}

/** Parses `rgb(...)` or `rgba(...)` as browsers return from getComputedStyle (comma or space separated). */
export function parseColor(value: string): Rgba | null {
  const match = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/.exec(value.trim());
  if (match === null) return null;
  const alphaText = match[4];
  const alpha = alphaText === undefined ? 1 : alphaText.endsWith('%') ? Number(alphaText.slice(0, -1)) / 100 : Number(alphaText);
  const parsed = { r: Number(match[1]), g: Number(match[2]), b: Number(match[3]), a: alpha };
  return Object.values(parsed).some((n) => Number.isNaN(n)) ? null : parsed;
}

/** Relative luminance below 0.2 counts as dark (night surfaces are far below, paper and white far above). */
export function isDark(rgb: { r: number; g: number; b: number }): boolean {
  const channel = (value: number) => {
    const v = value / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(rgb.r) + 0.7152 * channel(rgb.g) + 0.0722 * channel(rgb.b) < 0.2;
}

/** 'night' when the first non-transparent background under the point is dark, else 'light'. DOM only. */
export function surfaceAt(x: number, y: number, ignore: Element | null): 'light' | 'night' {
  for (const element of document.elementsFromPoint(x, y)) {
    if (ignore !== null && ignore.contains(element)) continue;
    const color = parseColor(getComputedStyle(element).backgroundColor);
    if (color !== null && color.a >= 0.5) return isDark(color) ? 'night' : 'light';
  }
  return 'light';
}
