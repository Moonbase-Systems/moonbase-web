<script setup lang="ts">
import { besideColumn } from '../../utils/stars.utils';
import LandingButton from '../landing-button/LandingButton.vue';
import LandingContainer from '../landing-container/LandingContainer.vue';
import LandingDetails from '../landing-details/LandingDetails.vue';
import LandingEngine from '../landing-engine/LandingEngine.vue';
import LandingPoints from '../landing-points/LandingPoints.vue';
import LandingStars from '../landing-stars/LandingStars.vue';

const { t } = useI18n();

const STARS = { seed: 3, count: 30, width: 1440, height: 1100, avoid: besideColumn };
const POINTS = ['encoders', 'recording', 'web'] as const;
const DETAILS = ['sources', 'picture', 'encoders', 'output', 'recording', 'connection', 'updates', 'code'] as const;

const points = computed(() =>
  POINTS.map((id) => ({
    title: t(`landing.bridge.points.${id}.title`),
    text: t(`landing.bridge.points.${id}.text`),
  })),
);
const rows = computed(() =>
  DETAILS.map((id) => ({
    term: t(`landing.bridge.details.${id}.term`),
    value: t(`landing.bridge.details.${id}.value`),
  })),
);
</script>

<template>
  <!-- `clip`, not `hidden`: the film of the engine sticks while the page scrolls. -->
  <section
    id="bridge"
    class="border-line relative overflow-clip border-t"
    aria-labelledby="bridge-title"
  >
    <LandingStars :field="STARS" />
    <LandingEngine :alt="t('landing.bridge.alt')">
      <div class="gap-xx-lg flex max-w-[42rem] flex-col items-start">
        <h2
          id="bridge-title"
          class="text-on-surface text-balance text-landing-heading-bridge"
        >
          {{ t('landing.bridge.title') }}
        </h2>
        <p class="text-on-surface-dim text-pretty text-landing-lead">{{ t('landing.bridge.text') }}</p>
        <LandingButton
          href="#download"
          variant="primary"
        >
          {{ t('landing.common.downloadBridge') }}
        </LandingButton>
      </div>
    </LandingEngine>
    <LandingContainer class="relative flex flex-col gap-landing-gap pb-landing-deep lg:pb-landing-block">
      <LandingPoints :points="points" />
      <LandingDetails :rows="rows" />
    </LandingContainer>
  </section>
</template>
