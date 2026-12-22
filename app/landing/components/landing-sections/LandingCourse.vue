<script setup lang="ts">
import type { ChapterBuild } from '../../models/journey.domain';
import { drift, play, show, wipe } from '../../motion/beats';
import { filmLength } from '../../utils/chapter.utils';
import LandingChapter from '../landing-chapter/LandingChapter.vue';
import LandingFilm from '../landing-film/LandingFilm.vue';
import LandingWipe from '../landing-wipe/LandingWipe.vue';

const { t } = useI18n();

const LENGTH = filmLength('course');

const build: ChapterBuild = (context) => {
  const { film, find, timeline } = context;
  const moon = film('course');
  // The engine has gone dark in the chapter before
  timeline.fromTo(find('[data-picture]'), { opacity: 0 }, { opacity: 1, duration: 0.35 }, 0);
  play(context, moon, [
    [0, 0],
    [LENGTH, 1],
  ]);
  drift(context, moon, { scale: [1, 1.3], origin: '65% 40%' });

  const line = find('[data-line]');
  show(context, line, LENGTH * 0.22, LENGTH * 0.78);
  wipe(context, line, LENGTH * 0.22);
};
</script>

<template>
  <LandingChapter
    labelledby="course-title"
    :length="LENGTH"
    :build="build"
  >
    <div
      data-picture
      class="journey:absolute journey:inset-0"
    >
      <LandingFilm
        film="course"
        :alt="t('landing.course.alt')"
      />
    </div>
    <h2
      id="course-title"
      data-line
      class="px-xx-lg py-xx-lg lg:px-xxxx-lg lg:py-xxx-huge text-on-surface relative mx-auto w-full max-w-[120rem] text-landing-heading journey:absolute journey:bottom-0 journey:right-0 journey:mx-0 journey:w-auto journey:max-w-none journey:text-right lg:text-landing-giant"
    >
      <LandingWipe :text="t('landing.course.line')" />
    </h2>
  </LandingChapter>
</template>
