<script setup lang="ts">
import { besideColumn } from '../../utils/stars.utils';
import LandingSection from '../landing-section/LandingSection.vue';
import LandingStars from '../landing-stars/LandingStars.vue';

const { t } = useI18n();

const STARS = { seed: 2, count: 34, width: 1440, height: 1100, avoid: besideColumn };
const STEPS = ['scenes', 'sound', 'quality', 'broadcast'] as const;
</script>

<template>
  <LandingSection
    id="system"
    :title="t('landing.system.title')"
    :lead="t('landing.system.lead')"
    width="narrow"
  >
    <template #background>
      <LandingStars :field="STARS" />
      <!-- Only where nothing moves: elsewhere LandingSky has a satellite that flies. -->
      <img
        class="landing-sky-still pointer-events-none absolute right-[calc(50%-64rem)] top-[0.8rem] hidden w-[30rem] lg:block"
        src="/landing/satellite.webp"
        width="600"
        height="600"
        alt=""
        loading="lazy"
        decoding="async"
      />
    </template>
    <ol class="gap-xxxx-lg pt-xxx-sm flex list-none flex-wrap">
      <li
        v-for="step in STEPS"
        :key="step"
        class="gap-x-sm pt-xx-lg border-accent flex min-w-0 flex-[1_1_24rem] flex-col border-t"
      >
        <h3 class="text-title text-on-surface">{{ t(`landing.system.steps.${step}.title`) }}</h3>
        <p class="text-body-md text-on-surface-dim">{{ t(`landing.system.steps.${step}.text`) }}</p>
      </li>
    </ol>
  </LandingSection>
</template>
