export interface LandingCommanderModelProps {
  /** Positions of the three faders, 0-100. */
  levels: number[];
  /** Which of the six scenes is on the air, from 0. */
  scene: number;
  /** The three switches: microphone, media, pause. */
  toggles: boolean[];
  /** The faders move by themselves, so they glide instead of following a hand. */
  moving: boolean;
  labels: {
    keys: string[];
    faders: string[];
    scenes: string[];
    manual: string;
    /** What a hand can do with the 3D model. */
    hint: string;
    /** The name of the 3D model, with the keys that turn it. */
    turn: string;
  };
  alt: string;
}

export interface LandingCommanderModelEmits {
  level: [index: number, value: number];
  key: [index: number];
}

export { default as LandingCommanderModel } from './LandingCommanderModel.vue';
