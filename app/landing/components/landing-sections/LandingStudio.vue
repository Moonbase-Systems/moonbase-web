<script setup lang="ts">
import { STUDIO_APP_URL } from '../../constants/links';
import { EDITOR_STAGE } from '../../constants/studio';
import LandingButton from '../landing-button/LandingButton.vue';
import LandingContainer from '../landing-container/LandingContainer.vue';
import LandingDetails from '../landing-details/LandingDetails.vue';
import LandingStudioTour from '../landing-studio-tour/LandingStudioTour.vue';

const { t } = useI18n();

/* In the order of the parts of the stage. */
const PARTS = ['sources', 'preview', 'mixer', 'broadcast'] as const;
const DETAILS = ['elements', 'transitions', 'layers', 'formats', 'pace', 'project', 'offline', 'setup'] as const;

const active = ref(1);
const parts = computed(() =>
  PARTS.map((id) => ({
    title: t(`landing.studio.parts.${id}.title`),
    text: t(`landing.studio.parts.${id}.text`),
  })),
);
const rows = computed(() =>
  DETAILS.map((id) => ({
    term: t(`landing.studio.details.${id}.term`),
    value: t(`landing.studio.details.${id}.value`),
  })),
);
</script>

<template>
  <section
    id="studio"
    class="border-line border-t"
    aria-labelledby="studio-title"
  >
    <!-- Above the things that fly over the page (LandingSky). -->
    <LandingContainer class="relative z-10 flex flex-col gap-landing-gap py-landing-deep lg:py-landing-block">
      <div class="gap-y-xx-lg flex flex-wrap items-end justify-between gap-x-landing-wide">
        <h2
          id="studio-title"
          class="text-on-surface max-w-[64rem] flex-[1_1_52rem] text-balance text-landing-heading"
        >
          {{ t('landing.studio.title') }}
        </h2>
        <div class="flex-[0_1_38rem]">
          <LandingButton
            :href="STUDIO_APP_URL"
            variant="primary"
          >
            {{ t('landing.common.openStudio') }}
          </LandingButton>
        </div>
      </div>
      <LandingStudioTour
        v-model:active="active"
        :stage="EDITOR_STAGE"
        :parts="parts"
        :alt="t('landing.studio.alt')"
      />
      <LandingDetails
        :rows="rows"
        open
      />
    </LandingContainer>
  </section>
</template>
