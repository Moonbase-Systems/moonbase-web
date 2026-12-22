<script setup lang="ts">
import type { ChapterBuild } from '../../models/journey.domain';
import { drift, play, show, wipe } from '../../motion/beats';
import { filmLength } from '../../utils/chapter.utils';
import LandingChapter from '../landing-chapter/LandingChapter.vue';
import LandingFilm from '../landing-film/LandingFilm.vue';
import LandingWipe from '../landing-wipe/LandingWipe.vue';

const { t } = useI18n();

const LENGTH = Math.max(filmLength('separation'), 2.2);

const build: ChapterBuild = (context) => {
  const { film, find, timeline } = context;
  const rocket = film('separation');
  timeline.fromTo(find('[data-picture]'), { opacity: 0 }, { opacity: 1, duration: 0.3 }, 0);
  play(context, rocket, [
    [0, 0],
    [LENGTH, 1],
  ]);
  drift(context, rocket, { scale: [1, 1.16], origin: '47% 44%' });

  const studio = find('[data-studio]');
  const engine = find('[data-engine]');
  show(context, studio, LENGTH * 0.18, LENGTH * 0.96);
  wipe(context, studio, LENGTH * 0.18);
  show(context, engine, LENGTH * 0.46, LENGTH * 0.96);
  wipe(context, engine, LENGTH * 0.46);
};
</script>

<template>
  <LandingChapter
    labelledby="separation-title"
    :length="LENGTH"
    :build="build"
  >
    <div
      data-picture
      class="journey:absolute journey:inset-0"
    >
      <LandingFilm
        film="separation"
        :alt="t('landing.separation.alt')"
      />
    </div>
    <h2
      id="separation-title"
      class="px-xx-lg py-xx-lg lg:px-xxxx-lg lg:py-xxx-huge text-on-surface relative mx-auto w-full max-w-[120rem] text-landing-heading journey:mx-0 journey:w-auto journey:max-w-none journey:p-0 lg:text-landing-heading-xl"
    >
      <span
        data-studio
        class="journey:left-xxxx-lg block journey:absolute journey:top-[8svh]"
      >
        <LandingWipe :text="t('landing.separation.studio')" />
      </span>
      {{ ' ' }}
      <span
        data-engine
        class="journey:right-xxxx-lg block journey:absolute journey:top-[70svh] journey:text-right"
      >
        <LandingWipe :text="t('landing.separation.engine')" />
      </span>
    </h2>
  </LandingChapter>
</template>
