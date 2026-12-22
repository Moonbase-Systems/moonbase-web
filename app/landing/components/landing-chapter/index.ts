import type { ChapterBuild } from '../../models/journey.domain';

export interface LandingChapterProps {
  /** Scroll through the chapter, in heights of the window. */
  length: number;
  /** Id of the heading that names the section. */
  labelledby: string;
  /** Target of the links to this chapter, and how far into it they lead. */
  anchors?: { id: string; at: number }[];
  /** Heights of the window over which the previous picture stays underneath. */
  overlap?: number;
  build: ChapterBuild;
}

export { default as LandingChapter } from './LandingChapter.vue';
