export interface LandingPoint {
  title: string;
  text: string;
}

export interface LandingPointsProps {
  points: LandingPoint[];
}

export { default as LandingPoints } from './LandingPoints.vue';
