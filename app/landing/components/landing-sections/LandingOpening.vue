<script setup lang="ts">
import { useBridgeRelease } from '../../composables/useBridgeRelease';
import { STUDIO_APP_URL } from '../../constants/links';
import type { ChapterBuild } from '../../models/journey.domain';
import { play, show, wipe } from '../../motion/beats';
import { filmLength } from '../../utils/chapter.utils';
import LandingButton from '../landing-button/LandingButton.vue';
import LandingChapter from '../landing-chapter/LandingChapter.vue';
import LandingContainer from '../landing-container/LandingContainer.vue';
import LandingFilm from '../landing-film/LandingFilm.vue';
import LandingLabel from '../landing-label/LandingLabel.vue';
import LandingLetters from '../landing-letters/LandingLetters.vue';
import LandingWipe from '../landing-wipe/LandingWipe.vue';

const { t } = useI18n();
const { release } = useBridgeRelease();

const platform = computed(() => {
  const [asset] = release.value.assets;
  return asset
    ? t('landing.hero.platform', {
        platform: `${t(`landing.bridge.os.${asset.os}`)} ${asset.arch}`,
        version: release.value.tag,
      })
    : release.value.tag;
});

/* The camera hardly moves while the title is on the screen: this share of the film takes that long. */
const TITLE = { length: 0.45, share: 0.07 } as const;
const KEY = TITLE.length + filmLength('commander') * (1 - TITLE.share);
const LAUNCH = filmLength('launch');

/* The key goes down in the last part of its film, and the count runs with it. */
const COUNT_FROM = 3;
const seconds = ref(COUNT_FROM);

const build: ChapterBuild = (context) => {
  const { film, find, timeline, onStep } = context;
  play(context, film('commander'), [
    [0, 0],
    [TITLE.length, TITLE.share],
    [KEY, 1],
  ]);
  // Both films are pure white here, so this cut cannot be seen
  timeline.fromTo(find('[data-launch]'), { visibility: 'hidden' }, { visibility: 'visible', duration: 0.001 }, KEY);
  play(context, film('launch'), [
    [KEY, 0],
    [KEY + LAUNCH, 1],
  ]);

  show(context, find('[data-hero]'), null, 0.55);
  show(context, find('[data-count]'), KEY * 0.52, KEY - 0.12);
  onStep((time) => {
    const share = (time - KEY * 0.6) / (KEY * 0.36);
    seconds.value = Math.min(COUNT_FROM, Math.max(0, Math.ceil(COUNT_FROM * (1 - share))));
  });

  const parts = find('[data-parts]');
  show(context, parts, KEY + LAUNCH * 0.52, KEY + LAUNCH * 0.97);
  wipe(context, parts, KEY + LAUNCH * 0.52);
};
</script>

<template>
  <LandingChapter
    labelledby="hero-title"
    :length="KEY + LAUNCH"
    :build="build"
  >
    <LandingFilm
      film="commander"
      :alt="t('landing.hero.alt')"
      eager
    />
    <LandingContainer
      data-hero
      class="gap-xx-lg py-xx-lg lg:py-xxx-huge relative flex flex-col journey:absolute journey:inset-0 journey:justify-end journey:pb-[max(4.8rem,9svh)]"
    >
      <div class="gap-md lg:gap-xx-lg flex flex-col journey:max-w-[38vw]">
        <LandingLabel tone="bright">{{ t('landing.hero.label') }}</LandingLabel>
        <h1
          id="hero-title"
          class="text-on-surface text-landing-hero lg:text-landing-hero-lg"
        >
          <LandingLetters :text="t('landing.hero.title')" />
        </h1>
        <p class="text-body-lg text-on-surface-dim journey:max-w-[32vw] lg:max-w-[62rem] lg:text-landing-lead">
          {{ t('landing.hero.lead') }}
        </p>
      </div>
      <div class="lg:gap-md flex flex-col gap-[1.2rem] lg:flex-row lg:flex-wrap lg:items-center">
        <LandingButton
          :href="STUDIO_APP_URL"
          variant="primary"
          full-width-on-mobile
        >
          {{ t('landing.common.openStudio') }}
        </LandingButton>
        <LandingButton
          href="#download"
          full-width-on-mobile
        >
          {{ t('landing.common.downloadBridge') }}
        </LandingButton>
        <LandingLabel class="hidden lg:block">{{ platform }}</LandingLabel>
      </div>
    </LandingContainer>

    <div
      data-count
      class="left-xxxx-lg bottom-xxxx-lg gap-xxx-sm absolute hidden flex-col journey:flex"
      aria-hidden="true"
    >
      <p class="text-display text-on-surface tabular-nums">
        {{ t('landing.launch.countdown', { seconds: String(seconds).padStart(2, '0') }) }}
      </p>
      <LandingLabel tone="bright">{{ t('landing.launch.line') }}</LandingLabel>
    </div>

    <div
      data-launch
      class="relative journey:invisible journey:absolute journey:inset-0"
    >
      <LandingFilm
        film="launch"
        :alt="t('landing.launch.alt')"
      />
      <LandingContainer
        data-parts
        class="gap-xx-lg py-xx-lg lg:py-xxx-huge relative flex flex-col journey:absolute journey:inset-0 journey:max-w-none journey:py-[12svh]"
      >
        <h2 class="text-on-surface text-landing-heading lg:text-landing-heading-lg">
          <LandingWipe :text="t('landing.launch.title')" />
        </h2>
        <p
          class="text-body-md text-on-surface journey:right-xxxx-lg journey:absolute journey:top-[12svh] journey:max-w-[24vw] lg:max-w-[52rem] lg:text-landing-lead"
        >
          {{ t('landing.launch.text') }}
        </p>
      </LandingContainer>
    </div>
  </LandingChapter>
</template>
