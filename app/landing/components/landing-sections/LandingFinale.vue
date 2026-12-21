<script setup lang="ts">
import type { ComponentPublicInstance } from 'vue';

import { useScrollScene } from '../../composables/useScrollScene';
import { GITHUB_ORG_URL, STUDIO_APP_URL } from '../../constants/links';
import type { ScrollSceneContext } from '../../models/motion.domain';
import LandingButton from '../landing-button/LandingButton.vue';
import LandingContainer from '../landing-container/LandingContainer.vue';
import LandingLabel from '../landing-label/LandingLabel.vue';
import LandingMedia from '../landing-media/LandingMedia.vue';

const { t } = useI18n();

const section = useTemplateRef<HTMLElement>('section');
const photo = useTemplateRef<ComponentPublicInstance>('photo');

/* The camera settles on the horizon and stops exactly at the frame of the photo. */
const settle = ({ gsap, root }: ScrollSceneContext, scale: number) => {
  gsap.from((photo.value?.$el as HTMLElement | undefined) ?? [], {
    scale,
    transformOrigin: '50% 100%',
    ease: 'sine.out',
    scrollTrigger: { trigger: root, start: 'top bottom', end: 'bottom bottom', scrub: true },
  });
};

useScrollScene(section, {
  desktop: (context) => settle(context, 1.08),
  mobile: (context) => settle(context, 1.04),
});
</script>

<template>
  <section
    ref="section"
    aria-labelledby="finale-title"
    class="border-line relative min-h-[70rem] overflow-hidden border-t lg:min-h-[76rem]"
  >
    <LandingMedia
      ref="photo"
      media="landing"
      :alt="t('landing.finale.alt')"
      position="bottom"
      position-lg="top"
      class="absolute inset-0"
    />
    <LandingContainer
      class="gap-md lg:gap-xx-lg relative flex flex-col py-[5.6rem] lg:items-center lg:py-[9.6rem] lg:text-center"
    >
      <LandingLabel tone="bright">{{ t('landing.finale.label') }}</LandingLabel>
      <h2
        id="finale-title"
        class="text-on-surface text-landing-heading lg:text-landing-heading-xl"
      >
        {{ t('landing.finale.title') }}
      </h2>
      <div class="gap-md flex flex-col lg:flex-row lg:flex-wrap lg:justify-center">
        <LandingButton
          :href="STUDIO_APP_URL"
          variant="primary"
          full-width-on-mobile
        >
          {{ t('landing.common.openStudio') }}
        </LandingButton>
        <LandingButton
          href="#download"
          visibility="desktop"
          full-width-on-mobile
        >
          {{ t('landing.common.downloadBridge') }}
        </LandingButton>
        <LandingButton
          :href="GITHUB_ORG_URL"
          full-width-on-mobile
        >
          {{ t('landing.common.github') }}
        </LandingButton>
      </div>
      <LandingLabel tone="bright">{{ t('landing.finale.license') }}</LandingLabel>
    </LandingContainer>
  </section>
</template>
