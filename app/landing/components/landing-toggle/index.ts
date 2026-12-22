export interface LandingToggleProps {
  label: string;
  /** The word that says whether it is on. */
  state: string;
  pressed: boolean;
}

export { default as LandingToggle } from './LandingToggle.vue';
