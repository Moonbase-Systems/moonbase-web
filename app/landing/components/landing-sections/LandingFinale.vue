<script setup lang="ts">
import { GITHUB_ORG_URL, STUDIO_APP_URL } from '../../constants/links';
import { FILM_LENGTH } from '../../constants/motion';
import type { ChapterBuild } from '../../models/journey.domain';
import { play, show, wipe } from '../../motion/beats';
import LandingButton from '../landing-button/LandingButton.vue';
import LandingChapter from '../landing-chapter/LandingChapter.vue';
import LandingContainer from '../landing-container/LandingContainer.vue';
import LandingFilm from '../landing-film/LandingFilm.vue';
import LandingLabel from '../landing-label/LandingLabel.vue';
import LandingViewfinder from '../landing-viewfinder/LandingViewfinder.vue';
import LandingWipe from '../landing-wipe/LandingWipe.vue';

const { t } = useI18n();

const PIN = FILM_LENGTH.finale;
const FADE = 0.2;
const TITLE = 0.42;

/* Where the Earth stands in the still picture, in percent. */
const EARTH = { x: 58.4, y: 22 } as const;

const build: ChapterBuild = (context) => {
  const { film, find, timeline } = context;
  const astronaut = film('finale');
  timeline.fromTo(find('[data-picture]'), { opacity: 0 }, { opacity: 1, duration: FADE }, 0);
  if (astronaut.frames > 1) {
    play(context, astronaut, [
      [0, 0],
      [PIN, 1],
    ]);
  } else {
    // The move of the film to come: from the Earth in the middle of the window back to the whole picture
    timeline.fromTo(
      astronaut.element,
      {
        scale: 3.4,
        xPercent: 50 - EARTH.x,
        yPercent: 50 - EARTH.y,
        transformOrigin: `${EARTH.x}% ${EARTH.y}%`,
      },
      { scale: 1, xPercent: 0, yPercent: 0, duration: PIN, ease: 'power2.inOut' },
      0,
    );
  }

  // Early on purpose: nobody should have to scroll for the buttons
  const text = find('[data-text]');
  show(context, text, TITLE, null);
  wipe(context, text, TITLE);
};
</script>

<template>
  <!-- One height of the window more than the pin: the picture stays while the footer comes up over it. -->
  <LandingChapter
    labelledby="finale-title"
    :length="PIN + 1"
    :build="build"
  >
    <div
      data-picture
      class="journey:absolute journey:inset-0"
    >
      <LandingFilm
        film="finale"
        :alt="t('landing.finale.alt')"
      />
    </div>
    <LandingViewfinder />
    <LandingContainer
      data-text
      class="gap-xx-lg py-xx-lg lg:py-xxx-huge relative flex flex-col journey:absolute journey:inset-0 journey:max-w-none journey:justify-center journey:px-[7vw]"
    >
      <h2
        id="finale-title"
        class="text-on-surface text-landing-heading lg:text-landing-heading-xl"
      >
        <LandingWipe :text="t('landing.finale.title')" />
      </h2>
      <div class="gap-md flex flex-col lg:flex-row lg:flex-wrap">
        <LandingButton
          :href="STUDIO_APP_URL"
          variant="primary"
          full-width-on-mobile
        >
          {{ t('landing.common.openStudio') }}
        </LandingButton>
        <LandingButton
          href="#download"
          visibility="desktop"
        >
          {{ t('landing.common.downloadBridge') }}
        </LandingButton>
        <LandingButton
          :href="GITHUB_ORG_URL"
          full-width-on-mobile
        >
          {{ t('landing.common.github') }}
        </LandingButton>
      </div>
      <LandingLabel tone="bright">{{ t('landing.finale.license') }}</LandingLabel>
    </LandingContainer>
  </LandingChapter>
</template>
