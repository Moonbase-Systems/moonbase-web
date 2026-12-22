export interface LandingCalloutProps {
  label: string;
  title: string;
  /** Place on the film that the line starts from, as shares of its size. */
  point: readonly number[];
  /** Length of the line, as a share of the height of the film. */
  rise: number;
  /** Side of the line that the text stands on. */
  side: 'left' | 'right';
}

export { default as LandingCallout } from './LandingCallout.vue';
