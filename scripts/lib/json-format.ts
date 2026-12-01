// Stable JSON text for committed data files: two-space indent, one short object per line inside
// arrays. The same function writes every dataset file, so generated files are byte-identical on
// every run.

const MAX_INLINE = 150;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function format(value: unknown, depth: number): string {
  const pad = '  '.repeat(depth);
  const inner = '  '.repeat(depth + 1);
  if (Array.isArray(value)) {
    if (value.length === 0) return '[]';
    const compact = JSON.stringify(value);
    if (value.every((v) => !isPlainObject(v) && !Array.isArray(v)) && compact.length <= MAX_INLINE) return compact;
    if (value.every((v) => Array.isArray(v) && v.every((n) => typeof n === 'number')) && compact.length <= MAX_INLINE) {
      return compact;
    }
    const rows = value.map((v) => {
      const line = JSON.stringify(v);
      return inner + (line.length <= MAX_INLINE ? line : format(v, depth + 1));
    });
    return `[\n${rows.join(',\n')}\n${pad}]`;
  }
  if (isPlainObject(value)) {
    const keys = Object.keys(value);
    if (keys.length === 0) return '{}';
    const rows = keys.map((k) => `${inner}${JSON.stringify(k)}: ${format(value[k], depth + 1)}`);
    return `{\n${rows.join(',\n')}\n${pad}}`;
  }
  return JSON.stringify(value);
}

export function formatJson(value: unknown): string {
  return `${format(value, 0)}\n`;
}
