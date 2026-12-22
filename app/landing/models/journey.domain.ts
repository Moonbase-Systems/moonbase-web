import type { gsap as Gsap } from 'gsap';

import type { LandingFilmId } from './landing-media.domain';

/** What a chapter can do with a film inside it. */
export type FilmHandle = {
  id: LandingFilmId;
  frames: number;
  /** The part that repeats by itself, as shares of the film. */
  loop: readonly [number, number] | null;
  element: HTMLElement;
  /** Part of the chapter in which the film is needed; without it, all of it. */
  span: readonly [number, number] | null;
  /** A share of 0..1 of the film. */
  seek: (share: number) => void;
  /** Heights of the window from the visitor to the film; also says whether the film is on the screen. */
  place: (distance: number, onScreen: boolean, seconds: number) => void;
};

export type ChapterContext = {
  gsap: typeof Gsap;
  /** One unit of its time is the scroll of one height of the window. */
  timeline: gsap.core.Timeline;
  length: number;
  /** The fixed picture of the chapter. */
  stage: HTMLElement;
  film: (id: LandingFilmId) => FilmHandle;
  find: (selector: string) => HTMLElement;
  /** Runs with every step of the scroll while the chapter is on the screen. */
  onStep: (step: (time: number) => void) => void;
  /** Undoes what the timeline does not know about. */
  onEnd: (cleanup: () => void) => void;
  /** When the links of an element can be seen, so that the keyboard can take the page there. */
  setVisible: (element: HTMLElement, from: number, to: number) => void;
};

export type ChapterBuild = (context: ChapterContext) => void;

export type JourneyChapter = {
  root: HTMLElement;
  /** Heights of the window over which the previous picture stays underneath. */
  overlap: number;
  films: ReadonlySet<FilmHandle>;
  build: ChapterBuild;
};
