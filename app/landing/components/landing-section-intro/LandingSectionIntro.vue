<script setup lang="ts">
import { useScrollScene } from '../../composables/useScrollScene';
import type { ScrollSceneSetup } from '../../models/motion.domain';
import { revealOnScroll } from '../../motion/reveal';
import LandingLabel from '../landing-label/LandingLabel.vue';
import type { LandingSectionIntroProps } from '.';

const props = withDefaults(defineProps<LandingSectionIntroProps>(), { state: undefined, textWidth: 'default' });

const root = useTemplateRef<HTMLElement>('root');
const reveal: ScrollSceneSetup = (context) =>
  revealOnScroll(context, Array.from(context.root.children) as HTMLElement[]);

useScrollScene(root, { desktop: reveal, mobile: reveal });
</script>

<template>
  <div
    ref="root"
    class="gap-xx-lg flex flex-col"
  >
    <div class="gap-x-xx-lg gap-y-xxx-sm flex flex-wrap">
      <LandingLabel>{{ props.label }}</LandingLabel>
      <LandingLabel
        v-if="props.state"
        tone="warning"
      >
        {{ props.state }}
      </LandingLabel>
    </div>
    <h2
      :id="props.headingId"
      class="text-on-surface text-landing-heading lg:text-landing-heading-lg"
    >
      {{ props.title }}
    </h2>
    <p
      class="text-body-md text-on-surface-dim lg:text-body-lg"
      :class="props.textWidth === 'wide' ? 'lg:max-w-[64rem]' : 'lg:max-w-[52rem]'"
    >
      {{ props.text }}
    </p>
  </div>
</template>
