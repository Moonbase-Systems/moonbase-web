import type { Size } from '~/data/commander';

/** Width × depth × height (or width × depth) in millimetres, with the decimal mark of the language. */
export function useSizeFormat() {
  const { n } = useI18n();

  return ({ width, depth, height }: Omit<Size, 'height'> & Partial<Size>) => {
    const sides = [width, depth, height].filter((side) => side !== undefined);

    return `${sides.map((side) => n(side, { maximumFractionDigits: 2 })).join(' × ')} mm`;
  };
}
