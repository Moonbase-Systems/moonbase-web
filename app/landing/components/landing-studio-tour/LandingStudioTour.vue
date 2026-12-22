<script setup lang="ts">
import LandingStudioStage from '../landing-studio-stage/LandingStudioStage.vue';
import type { LandingStudioTourProps } from '.';

const props = defineProps<LandingStudioTourProps>();
const active = defineModel<number>('active', { required: true });
</script>

<template>
  <!-- On a wide screen the stage stays in the window while the descriptions go by. -->
  <div
    class="gap-xxx-huge flex flex-wrap lg:flex-nowrap lg:items-start"
    :class="{ 'lg:flex-row-reverse': props.mirrored }"
  >
    <div class="flex min-w-0 flex-[1_1_30rem] flex-col">
      <div
        v-for="({ title, text }, index) in props.parts"
        :key="title"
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
            {{ title }}
          </button>
        </h3>
        <p class="text-body-md text-on-surface-dim">{{ text }}</p>
      </div>
    </div>
    <div class="min-w-0 flex-[999_1_64rem] max-lg:basis-full lg:sticky lg:top-[max(9.6rem,calc(50svh-22rem))]">
      <LandingStudioStage
        v-model:active="active"
        :stage="props.stage"
        :alt="props.alt"
      />
    </div>
  </div>
</template>
