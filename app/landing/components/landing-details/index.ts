export interface LandingDetailsRow {
  term: string;
  value: string;
}

export interface LandingDetailsProps {
  rows: LandingDetailsRow[];
  open?: boolean;
}

export { default as LandingDetails } from './LandingDetails.vue';
