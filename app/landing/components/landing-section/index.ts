export interface LandingSectionProps {
  id: string;
  title: string;
  lead?: string;
  /** How long a line of the heading and the lead may be. */
  width?: LandingSectionWidth;
}

export type LandingSectionWidth = 'narrow' | 'default' | 'wide';

export const LANDING_HEADING_WIDTHS: Record<LandingSectionWidth, string> = {
  narrow: 'max-w-[64rem]',
  default: 'max-w-[72rem]',
  wide: 'max-w-[86rem]',
};

export { default as LandingSection } from './LandingSection.vue';
