/* The readouts of the engine count up in the notation of their own language. */

const FIGURE_SPACE = '\u2007';
const PUNCTUATION_SPACE = '\u2008';
const METRIC = /^(\d+)(?:(\D)(\d+))?$/;

const clamp = (value: number) => Math.min(Math.max(value, 0), 1);

/**
 * The value on its way from zero to `source`, a number as it stands in the translations: "6 000", "2,4", "60".
 * Digits that are still missing in front become blanks as wide as they are, so nothing beside them moves.
 */
export const formatMetric = (source: string, progress: number): string => {
  const parts = METRIC.exec(source);
  if (!parts || progress >= 1) return source;

  const [, whole = '', separator = '', rest = ''] = parts;
  const grouped = rest.length === 3;
  const target = Number(whole + rest);
  const digits = String(Math.round(target * clamp(progress)));
  // A fraction always shows its zero: "0,4".
  const shown = grouped ? digits : digits.padStart(rest.length + 1, '0');
  const padded = shown.padStart(whole.length + rest.length, FIGURE_SPACE);
  if (!rest) return padded;

  const isSeparated = shown.length > rest.length;
  const blank = separator.trim() ? PUNCTUATION_SPACE : separator;
  return `${padded.slice(0, whole.length)}${isSeparated ? separator : blank}${padded.slice(whole.length)}`;
};

/** Progress of one of several readouts that start one after another and all arrive by the end. */
export const metricProgress = (progress: number, index: number, count: number): number => {
  const spread = 0.35;
  const start = count > 1 ? (index / (count - 1)) * spread : 0;
  return clamp((progress - start) / (1 - spread));
};
