<script setup lang="ts">
import LandingContainer from '../landing-container/LandingContainer.vue';
import { LANDING_HEADING_WIDTHS, type LandingSectionProps } from '.';

const props = withDefaults(defineProps<LandingSectionProps>(), { lead: undefined, width: 'default' });
</script>

<template>
  <section
    :id="props.id"
    class="border-line relative border-t"
    :aria-labelledby="`${props.id}-title`"
  >
    <slot name="background" />
    <!-- Above the things that fly over the page (LandingSky). -->
    <LandingContainer class="relative z-10 flex flex-col gap-landing-gap py-landing-deep lg:py-landing-block">
      <div
        class="gap-xx-lg flex flex-col"
        :class="LANDING_HEADING_WIDTHS[props.width]"
      >
        <h2
          :id="`${props.id}-title`"
          class="text-on-surface text-balance text-landing-heading"
        >
          {{ props.title }}
        </h2>
        <p
          v-if="props.lead"
          class="text-on-surface-dim text-pretty text-landing-lead"
        >
          {{ props.lead }}
        </p>
      </div>
      <slot />
    </LandingContainer>
  </section>
</template>
