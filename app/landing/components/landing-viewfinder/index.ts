export interface LandingViewfinderProps {
  /** The number of the camera that is on air. */
  camera: 1 | 2;
  /** Whether the camera films now: the time code runs. */
  isFilming: boolean;
}

export { default as LandingViewfinder } from './LandingViewfinder.vue';
