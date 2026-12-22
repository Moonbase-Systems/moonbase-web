<script setup lang="ts">
import { useBridgeRelease } from '../../composables/useBridgeRelease';
import { FILM_LENGTH } from '../../constants/motion';
import type { ChapterBuild } from '../../models/journey.domain';
import { drift, play, reveal, show } from '../../motion/beats';
import { clamp } from '../../utils/film.utils';
import LandingButton from '../landing-button/LandingButton.vue';
import LandingChapter from '../landing-chapter/LandingChapter.vue';
import LandingContainer from '../landing-container/LandingContainer.vue';
import LandingFilm from '../landing-film/LandingFilm.vue';
import LandingLabel from '../landing-label/LandingLabel.vue';
import LandingWipe from '../landing-wipe/LandingWipe.vue';
import LandingBridgeDownload from './LandingBridgeDownload.vue';
import LandingBridgeMetrics from './LandingBridgeMetrics.vue';

const { t } = useI18n();
const { release } = useBridgeRelease();

const ROWS = ['sourceLoss', 'studioClosed', 'encoder'] as const;

/*
 * The film flies out of the nozzle, then the engine runs by itself for as long as there is something to read, and goes
 * out at the end. Times are in heights of the window.
 */
const { flyOut: FLY_OUT, shutDown: SHUT_DOWN } = FILM_LENGTH.engine;
const OVERLAP = 0.28;
const TITLE = FLY_OUT - 0.1;
const FACTS = TITLE + 1.05;
const DOWNLOAD = FACTS + 0.8;
const DARK = DOWNLOAD + 0.9;
const LENGTH = DARK + SHUT_DOWN;
const FADE = 0.4;

/* 1 shows the values of the translations, as in the plain page. */
const readout = ref(1);

const build: ChapterBuild = (context) => {
  const { film, find, stage, timeline, onStep } = context;
  // The last picture of the separation stays underneath and gives way to the engine
  timeline.fromTo(stage, { opacity: 0 }, { opacity: 1, duration: OVERLAP }, 0);
  const engine = film('engine');
  if (engine.loop) {
    play(context, engine, [
      [0, 0],
      [FLY_OUT, engine.loop[0]],
      [DARK, engine.loop[1]],
      [LENGTH, 1],
    ]);
  }
  drift(context, engine, { scale: [1.12, 1], origin: '70% 60%' });

  // The camera never stops: down to the nozzle for the facts, back up to the name for the download
  const picture = find('[data-picture]');
  timeline
    .fromTo(
      picture,
      { scale: 1, xPercent: 0, yPercent: 0, transformOrigin: '40% 50%' },
      { scale: 1.3, yPercent: -13, duration: DOWNLOAD - FLY_OUT - 0.3, ease: 'sine.inOut' },
      FLY_OUT,
    )
    .to(
      picture,
      { scale: 1.14, xPercent: 4, yPercent: 5, duration: DARK - DOWNLOAD + 0.3, ease: 'sine.inOut' },
      DOWNLOAD - 0.3,
    );

  const title = find('[data-title]');
  show(context, title, TITLE, FACTS);
  reveal(context, title, TITLE);
  onStep((time) => {
    readout.value = clamp((time - TITLE - 0.2) / 0.6);
  });
  show(context, find('[data-facts]'), FACTS, DOWNLOAD);
  show(context, find('[data-download]'), DOWNLOAD, DARK + 0.1);

  // The engine goes out before the quiet flight
  timeline.to(picture, { opacity: 0, duration: FADE }, LENGTH - FADE);
};

onBeforeUnmount(() => {
  readout.value = 1;
});
</script>

<template>
  <LandingChapter
    labelledby="bridge-title"
    :length="LENGTH"
    :overlap="OVERLAP"
    :anchors="[
      { id: 'bridge', at: TITLE + 0.8 },
      { id: 'download', at: DOWNLOAD + 0.4 },
    ]"
    :build="build"
  >
    <div
      data-picture
      class="journey:absolute journey:inset-0"
    >
      <LandingFilm
        film="engine"
        :alt="t('landing.bridge.alt')"
      />
    </div>
    <LandingContainer
      class="gap-xx-lg py-xx-lg lg:gap-xxx-huge lg:py-xxx-huge relative flex flex-col journey:absolute journey:inset-0 journey:block journey:max-w-none journey:py-0"
    >
      <div
        data-title
        class="gap-xx-lg flex flex-col journey:absolute journey:inset-y-0 journey:max-w-[31vw] journey:justify-center"
      >
        <LandingLabel tone="bright">{{ t('landing.bridge.label') }}</LandingLabel>
        <h2
          id="bridge-title"
          class="text-on-surface text-landing-heading journey:whitespace-nowrap lg:text-landing-heading-lg"
        >
          <LandingWipe :text="t('landing.bridge.title')" />
        </h2>
        <p class="text-body-md text-on-surface-dim lg:text-body-lg journey:max-w-[26vw] lg:max-w-[64rem]">
          {{ t('landing.bridge.text') }}
        </p>
        <LandingBridgeMetrics
          class="bg-surface journey:max-w-[26vw]"
          :progress="readout"
        />
        <div class="hidden lg:block">
          <LandingButton href="#download">{{ t('landing.common.downloadBridge') }}</LandingButton>
        </div>
      </div>
      <ul
        data-facts
        class="gap-xx-lg journey:gap-xxx-huge flex flex-col journey:absolute journey:inset-y-0 journey:max-w-[26vw] journey:flex-col journey:justify-center lg:flex-row"
      >
        <li
          v-for="row in ROWS"
          :key="row"
          class="gap-xxx-sm border-accent pl-xx-lg flex flex-1 flex-col border-l journey:flex-none"
        >
          <h3 class="text-title text-on-surface">{{ t(`landing.bridge.rows.${row}.title`) }}</h3>
          <p class="text-body-md text-on-surface-dim lg:text-body-lg">{{ t(`landing.bridge.rows.${row}.text`) }}</p>
        </li>
      </ul>
      <div
        data-download
        class="journey:absolute journey:inset-y-0 journey:flex journey:w-[27vw] journey:items-center"
      >
        <LandingBridgeDownload :release="release" />
      </div>
    </LandingContainer>
  </LandingChapter>
</template>
