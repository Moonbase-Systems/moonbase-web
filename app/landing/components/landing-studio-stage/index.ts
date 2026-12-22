import type { StudioStage } from '../../constants/studio';

export interface LandingStudioStageProps {
  /** The interface that comes apart. */
  stage: StudioStage;
  /** What the picture shows. */
  alt: string;
  /** Which of the described parts stands in front, from 0. */
  active: number;
}

export { default as LandingStudioStage } from './LandingStudioStage.vue';
