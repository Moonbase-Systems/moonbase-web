<script setup lang="ts">
import { STUDIO_APP_URL } from '../../constants/links';
import { STUDIO_NOTES } from '../../constants/studio';
import type { ChapterBuild } from '../../models/journey.domain';
import { reveal, show } from '../../motion/beats';
import { playStudioLayers } from '../../motion/studio-layers';
import LandingButton from '../landing-button/LandingButton.vue';
import LandingChapter from '../landing-chapter/LandingChapter.vue';
import LandingContainer from '../landing-container/LandingContainer.vue';
import LandingLabel from '../landing-label/LandingLabel.vue';
import LandingStudioLayers from '../landing-studio-layers/LandingStudioLayers.vue';
import LandingWipe from '../landing-wipe/LandingWipe.vue';

const { t, locale } = useI18n();

/*
 * In heights of the window: the interface lights up, comes apart, is introduced, steps aside for the title and flies
 * away.
 */
const TIMES = { apart: 0.4, notes: 1.5, noteStep: 0.45, aside: 3.5, title: 4.1, away: 5, end: 5.6 } as const;
const TITLE = 3.8;
const LENGTH = 5.6;

const build: ChapterBuild = (context) => {
  const { timeline, find } = context;
  // The film of the desk has just flown into its screen and ended in the color of this page
  timeline.fromTo(find('[data-interface]'), { opacity: 0 }, { opacity: 1, duration: 0.25 }, 0);
  playStudioLayers(context, locale.value, TIMES);

  const text = find('[data-text]');
  show(context, text, TITLE, TIMES.away + 0.35);
  reveal(context, text, TITLE);
};
</script>

<template>
  <LandingChapter
    labelledby="studio-title"
    :length="LENGTH"
    :anchors="[{ id: 'studio', at: TIMES.title + 0.3 }]"
    :build="build"
  >
    <LandingContainer
      data-text
      class="gap-xx-lg py-xx-lg lg:py-xxx-huge relative flex flex-col journey:absolute journey:inset-0 journey:max-w-none journey:justify-center"
    >
      <LandingLabel tone="bright">{{ t('landing.studio.label') }}</LandingLabel>
      <h2
        id="studio-title"
        class="text-on-surface text-landing-heading journey:text-landing-heading-xl lg:text-landing-heading-lg"
      >
        <LandingWipe :text="t('landing.studio.title')" />
      </h2>
      <p class="text-body-md text-on-surface-dim journey:max-w-[34vw] lg:max-w-[64rem] lg:text-landing-lead">
        {{ t('landing.studio.text') }}
      </p>
      <div>
        <LandingButton
          :href="STUDIO_APP_URL"
          variant="primary"
          full-width-on-mobile
        >
          {{ t('landing.common.openStudio') }}
        </LandingButton>
      </div>
    </LandingContainer>
    <div
      data-interface
      class="relative journey:pointer-events-none journey:absolute journey:inset-0 journey:flex journey:items-center journey:justify-center"
    >
      <div class="journey:w-[min(100vw,177.78svh)] journey:shrink-0">
        <LandingStudioLayers />
      </div>
    </div>
    <ul
      class="gap-xx-lg p-xx-lg lg:px-xxxx-lg grid journey:pointer-events-none journey:absolute journey:inset-0 journey:block journey:p-0 sm:grid-cols-2 lg:grid-cols-4"
    >
      <li
        v-for="(id, index) in STUDIO_NOTES"
        :key="id"
      >
        <span
          :data-note-line="id"
          class="bg-on-surface absolute left-0 top-0 hidden h-px w-[100px] origin-left journey:block"
          aria-hidden="true"
        />
        <span
          :data-note-point="id"
          class="bg-accent -left-tiny -top-tiny size-xxx-sm absolute hidden journey:block"
          aria-hidden="true"
        />
        <div
          :data-note="id"
          class="gap-tiny flex flex-col journey:absolute journey:left-0 journey:top-0 journey:w-max"
        >
          <LandingLabel tone="accent">{{ String(index + 1).padStart(2, '0') }}</LandingLabel>
          <h3 class="text-title text-on-surface">{{ t(`landing.studio.notes.${id}.title`) }}</h3>
          <p class="text-body-md text-on-surface-dim">{{ t(`landing.studio.notes.${id}.text`) }}</p>
        </div>
      </li>
    </ul>
  </LandingChapter>
</template>
