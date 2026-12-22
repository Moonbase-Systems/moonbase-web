<script setup lang="ts">
import { VIRTUAL_STUDIO_STAGE } from '../../constants/studio';
import LandingContainer from '../landing-container/LandingContainer.vue';
import LandingDetails from '../landing-details/LandingDetails.vue';
import LandingStudioTour from '../landing-studio-tour/LandingStudioTour.vue';

const { t } = useI18n();

/* In the order of the parts of the stage. */
const PARTS = ['plan', 'monitors', 'race', 'signals'] as const;
const DETAILS = ['room', 'camera', 'target', 'layouts', 'keys', 'needs'] as const;

const active = ref(1);
const parts = computed(() =>
  PARTS.map((id) => ({
    title: t(`landing.virtualStudio.parts.${id}.title`),
    text: t(`landing.virtualStudio.parts.${id}.text`),
  })),
);
const rows = computed(() =>
  DETAILS.map((id) => ({
    term: t(`landing.virtualStudio.details.${id}.term`),
    value: t(`landing.virtualStudio.details.${id}.value`),
  })),
);
</script>

<template>
  <section
    id="wirtualne-studio"
    class="border-line border-t"
    aria-labelledby="wirtualne-studio-title"
  >
    <!-- Above the things that fly over the page (LandingSky). -->
    <LandingContainer class="relative z-10 flex flex-col gap-landing-gap py-landing-deep lg:py-landing-block">
      <div class="gap-y-xx-lg flex flex-wrap items-end justify-between gap-x-landing-wide">
        <h2
          id="wirtualne-studio-title"
          class="text-on-surface max-w-[64rem] flex-[1_1_52rem] text-balance text-landing-heading"
        >
          {{ t('landing.virtualStudio.title') }}
        </h2>
        <p class="text-on-surface-dim flex-[0_1_38rem] text-pretty text-landing-lead">
          {{ t('landing.virtualStudio.lead') }}
        </p>
      </div>
      <LandingStudioTour
        v-model:active="active"
        :stage="VIRTUAL_STUDIO_STAGE"
        :parts="parts"
        :alt="t('landing.virtualStudio.alt')"
        mirrored
      />
      <LandingDetails :rows="rows" />
    </LandingContainer>
  </section>
</template>
