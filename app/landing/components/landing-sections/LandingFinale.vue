<script setup lang="ts">
import { GITHUB_ORG_URL, STUDIO_APP_URL } from '../../constants/links';
import { FILM_LENGTH } from '../../constants/motion';
import type { ChapterBuild } from '../../models/journey.domain';
import { drift, play, show, wipe } from '../../motion/beats';
import LandingButton from '../landing-button/LandingButton.vue';
import LandingChapter from '../landing-chapter/LandingChapter.vue';
import LandingContainer from '../landing-container/LandingContainer.vue';
import LandingFilm from '../landing-film/LandingFilm.vue';
import LandingLabel from '../landing-label/LandingLabel.vue';
import LandingViewfinder from '../landing-viewfinder/LandingViewfinder.vue';
import LandingWipe from '../landing-wipe/LandingWipe.vue';

const { t } = useI18n();

const OVERLAP = 0.3;
const PIN = FILM_LENGTH.finale;

const build: ChapterBuild = (context) => {
  const { film, find, stage, timeline } = context;
  const astronaut = film('finale');
  timeline.fromTo(stage, { opacity: 0 }, { opacity: 1, duration: OVERLAP }, 0);
  // Not before the picture is half there: the jump off the ground comes first in the film
  play(context, astronaut, [
    [OVERLAP / 2, 0],
    [PIN, 1],
  ]);
  if (astronaut.frames === 1) drift(context, astronaut, { scale: [1.12, 1], origin: '60% 100%' });

  // Early on purpose: nobody should have to scroll for the buttons
  const text = find('[data-text]');
  show(context, text, 0.16, null);
  wipe(context, text, 0.16);
};
</script>

<template>
  <!-- One height of the window more than the pin: the picture stays while the footer comes up over it. -->
  <LandingChapter
    labelledby="finale-title"
    :length="PIN + 1"
    :overlap="OVERLAP"
    :build="build"
  >
    <LandingFilm
      film="finale"
      :alt="t('landing.finale.alt')"
    />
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
