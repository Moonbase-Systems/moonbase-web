<script setup lang="ts">
import { DOCKING_NOTES } from '../../constants/media';
import type { ChapterBuild } from '../../models/journey.domain';
import { play, show, wipe } from '../../motion/beats';
import { filmLength } from '../../utils/chapter.utils';
import { landingButtonVariants } from '../landing-button';
import LandingCallout from '../landing-callout/LandingCallout.vue';
import LandingChapter from '../landing-chapter/LandingChapter.vue';
import LandingContainer from '../landing-container/LandingContainer.vue';
import LandingFilm from '../landing-film/LandingFilm.vue';
import LandingLabel from '../landing-label/LandingLabel.vue';
import LandingWipe from '../landing-wipe/LandingWipe.vue';

const { t } = useI18n();
const localePath = useLocalePath();

/* The points come with the film; the lines are as long as the picture leaves room for the texts. */
const MODULES = [
  { id: 'strip', point: DOCKING_NOTES.points['1-channel'] ?? [], rise: 0.2, side: 'right' },
  { id: 'core', point: DOCKING_NOTES.points['3-core'] ?? [], rise: 0.22, side: 'right' },
  { id: 'deck', point: DOCKING_NOTES.points['4-encoder-deck'] ?? [], rise: 0.24, side: 'left' },
] as const;

/* The camera stands still for the texts, much longer than those few frames would take. */
const PAUSE = 1.7;
const FILM = filmLength('docking');
const [holdFrom, holdTo] = DOCKING_NOTES.hold;
const ARRIVED = FILM * holdFrom;
const LEAVES = ARRIVED + PAUSE;
const LENGTH = LEAVES + FILM * (1 - holdTo);

const build: ChapterBuild = (context) => {
  const { film, find, stage, timeline } = context;
  play(context, film('docking'), [
    [0, 0],
    [ARRIVED, holdFrom],
    [LEAVES, holdTo],
    [LENGTH, 1],
  ]);

  const text = find('[data-text]');
  show(context, text, ARRIVED - 0.35, LEAVES);
  wipe(context, text, ARRIVED - 0.35);

  stage.querySelectorAll<HTMLElement>('[data-callout]').forEach((callout, index) => {
    const start = ARRIVED + index * 0.2;
    timeline
      .fromTo(callout.querySelector('[data-callout-point]'), { scale: 0 }, { scale: 1, duration: 0.08 }, start)
      .fromTo(
        callout.querySelector('[data-callout-line]'),
        { scaleY: 0 },
        { scaleY: 1, duration: 0.2, ease: 'power2.out' },
        start,
      )
      .fromTo(
        callout.querySelector('[data-callout-text]'),
        { opacity: 0 },
        { opacity: 1, duration: 0.15 },
        start + 0.15,
      )
      .to(callout, { opacity: 0, duration: 0.14 }, LEAVES - 0.14);
  });
};
</script>

<template>
  <LandingChapter
    labelledby="commander-title"
    :length="LENGTH"
    :anchors="[{ id: 'commander', at: ARRIVED + 0.75 }]"
    :build="build"
  >
    <LandingFilm
      film="docking"
      :alt="t('landing.commander.alt')"
    >
      <LandingCallout
        v-for="{ id, point, rise, side } in MODULES"
        :key="id"
        :label="t(`landing.commander.modules.${id}.label`)"
        :title="t(`landing.commander.modules.${id}.title`)"
        :point="point"
        :rise="rise"
        :side="side"
        aria-hidden="true"
      />
    </LandingFilm>
    <LandingContainer
      data-text
      class="gap-xx-lg py-xx-lg lg:py-xxx-huge relative flex flex-col journey:absolute journey:inset-0 journey:max-w-none journey:justify-end journey:pb-[max(4.8rem,8svh)]"
    >
      <div class="gap-x-xx-lg gap-y-xxx-sm flex flex-wrap">
        <LandingLabel tone="bright">{{ t('landing.commander.label') }}</LandingLabel>
        <LandingLabel tone="warning">{{ t('landing.common.comingSoon') }}</LandingLabel>
      </div>
      <h2
        id="commander-title"
        class="text-on-surface text-landing-heading lg:text-landing-heading-lg"
      >
        <LandingWipe :text="t('landing.commander.title')" />
      </h2>
      <p class="text-body-md text-on-surface-dim lg:text-body-lg journey:max-w-[30vw] lg:max-w-[52rem]">
        {{ t('landing.commander.text') }}
      </p>
      <!-- In the journey the same words stand next to the modules, but only for the eye. -->
      <ul class="gap-x-xxxx-lg gap-y-xxx-sm flex flex-wrap journey:sr-only">
        <li
          v-for="{ id } in MODULES"
          :key="id"
        >
          <LandingLabel>{{ t(`landing.commander.modules.${id}.label`) }}</LandingLabel>
          {{ ' ' }}
          <span class="text-body-md block">{{ t(`landing.commander.modules.${id}.title`) }}</span>
        </li>
      </ul>
      <div class="gap-md lg:gap-x-xx-lg flex flex-col lg:flex-row lg:items-center">
        <!-- Prefetched on pointer or focus only: the Commander page brings GSAP, which this page loads on demand. -->
        <NuxtLink
          :to="localePath('/commander')"
          prefetch-on="interaction"
          :class="landingButtonVariants({ variant: 'secondary', visibility: 'always', fullWidthOnMobile: true })"
        >
          {{ t('landing.commander.link') }}
        </NuxtLink>
        <LandingLabel
          as="p"
          class="lg:max-w-[32rem]"
        >
          {{ t('landing.commander.render') }}
        </LandingLabel>
      </div>
    </LandingContainer>
  </LandingChapter>
</template>
