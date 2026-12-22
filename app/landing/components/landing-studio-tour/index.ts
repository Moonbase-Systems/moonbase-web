import type { StudioStage } from '../../constants/studio';

export interface LandingStudioTourProps {
  /** The interface that comes apart beside the descriptions. */
  stage: StudioStage;
  /** One description for each part of the stage. */
  parts: { title: string; text: string }[];
  /** What the picture of the interface shows. */
  alt: string;
  /** The interface on the left and the descriptions on the right. */
  mirrored?: boolean;
}

export { default as LandingStudioTour } from './LandingStudioTour.vue';
