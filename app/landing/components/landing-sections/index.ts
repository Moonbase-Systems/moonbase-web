import type { BridgeRelease } from '../../models/bridge-release.domain';

export interface LandingBridgeDownloadProps {
  release: BridgeRelease;
}

export interface LandingBridgeMetricsProps {
  /** 0..1 of the way from zero to the values. */
  progress: number;
}

export { default as LandingBridge } from './LandingBridge.vue';
export { default as LandingBridgeDownload } from './LandingBridgeDownload.vue';
export { default as LandingBridgeMetrics } from './LandingBridgeMetrics.vue';
export { default as LandingCommander } from './LandingCommander.vue';
export { default as LandingCourse } from './LandingCourse.vue';
export { default as LandingFinale } from './LandingFinale.vue';
export { default as LandingOpening } from './LandingOpening.vue';
export { default as LandingSeparation } from './LandingSeparation.vue';
export { default as LandingStudio } from './LandingStudio.vue';
