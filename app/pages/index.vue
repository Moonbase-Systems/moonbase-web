<script setup lang="ts">
import { usePageMeta } from '~/composables/usePageMeta';

import LandingBridge from '../landing/components/landing-sections/LandingBridge.vue';
import LandingCommander from '../landing/components/landing-sections/LandingCommander.vue';
import LandingFinale from '../landing/components/landing-sections/LandingFinale.vue';
import LandingHero from '../landing/components/landing-sections/LandingHero.vue';
import LandingLaunch from '../landing/components/landing-sections/LandingLaunch.vue';
import LandingStudio from '../landing/components/landing-sections/LandingStudio.vue';
import LandingSystem from '../landing/components/landing-sections/LandingSystem.vue';
import LandingTransition from '../landing/components/landing-sections/LandingTransition.vue';

const { t } = useI18n();

definePageMeta({ layout: 'landing' });

// The template keeps one root node, without even a comment beside it: the page transition of the core needs it.

usePageMeta({
  title: () => t('landing.meta.title'),
  description: () => t('landing.meta.description'),
  share: 'home',
  shareAlt: () => t('commander.rowAlt'),
});

// The title already names the site, so the template of app.vue must not add the name again.
useHead({ titleTemplate: (title) => title ?? 'Moonbase' });
</script>

<template>
  <div>
    <LandingHero />
    <LandingLaunch />
    <LandingSystem />
    <LandingStudio />
    <LandingTransition
      media="separation"
      scene="separation"
      :label="t('landing.separation.label')"
      :line="t('landing.separation.line')"
      :alt="t('landing.separation.alt')"
    />
    <LandingBridge />
    <LandingTransition
      media="translunar"
      scene="translunar"
      :label="t('landing.translunar.label')"
      :line="t('landing.translunar.line')"
      :alt="t('landing.translunar.alt')"
    />
    <LandingCommander />
    <LandingFinale />
  </div>
</template>
