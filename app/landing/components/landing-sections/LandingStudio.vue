<script setup lang="ts">
import { STUDIO_APP_URL } from '../../constants/links';
import LandingButton from '../landing-button/LandingButton.vue';
import LandingContainer from '../landing-container/LandingContainer.vue';
import LandingDetails from '../landing-details/LandingDetails.vue';
import LandingStudioStage from '../landing-studio-stage/LandingStudioStage.vue';

const { t } = useI18n();

/* In the order of the parts of the stage. */
const PARTS = ['sources', 'preview', 'mixer', 'broadcast'] as const;
const DETAILS = ['elements', 'transitions', 'layers', 'formats', 'pace', 'project', 'offline', 'setup'] as const;

const active = ref(1);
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
    <LandingContainer class="flex flex-col gap-landing-gap py-landing-deep lg:py-landing-block">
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
      <!-- On a wide screen the stage stays in the window while the descriptions go by. -->
      <div class="gap-xxx-huge flex flex-wrap lg:flex-nowrap lg:items-start">
        <div class="flex min-w-0 flex-[1_1_30rem] flex-col">
          <div
            v-for="(part, index) in PARTS"
            :key="part"
            data-studio-part
            class="gap-xxx-sm py-xx-lg pl-xx-lg relative flex flex-col justify-center border-l transition-colors lg:min-h-[44svh]"
            :class="active === index ? 'border-accent' : 'border-line'"
          >
            <h3 class="text-on-surface text-landing-card font-normal">
              <!-- The button stretches over the whole description. -->
              <button
                type="button"
                class="hover:text-accent text-left after:absolute after:inset-0"
                :aria-pressed="active === index"
                @click="active = index"
              >
                {{ t(`landing.studio.parts.${part}.title`) }}
              </button>
            </h3>
            <p class="text-body-md text-on-surface-dim">{{ t(`landing.studio.parts.${part}.text`) }}</p>
          </div>
        </div>
        <div class="min-w-0 flex-[999_1_64rem] max-lg:basis-full lg:sticky lg:top-[max(9.6rem,calc(50svh-22rem))]">
          <LandingStudioStage
            v-model:active="active"
            :alt="t('landing.studio.alt')"
          />
        </div>
      </div>
      <LandingDetails
        :rows="rows"
        open
      />
    </LandingContainer>
  </section>
</template>
