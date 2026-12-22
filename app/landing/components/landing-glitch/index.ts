export interface LandingGlitchProps {
  /** The picture that is always there. */
  base: string;
  /** The other look of the same picture, seen through the glitches. */
  over: string;
  alt: string;
}

export { default as LandingGlitch } from './LandingGlitch.vue';
