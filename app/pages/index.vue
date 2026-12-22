<script setup lang="ts">
import { usePageMeta } from '~/composables/usePageMeta';

import LandingBridge from '../landing/components/landing-sections/LandingBridge.vue';
import LandingCommander from '../landing/components/landing-sections/LandingCommander.vue';
import LandingCourse from '../landing/components/landing-sections/LandingCourse.vue';
import LandingFinale from '../landing/components/landing-sections/LandingFinale.vue';
import LandingOpening from '../landing/components/landing-sections/LandingOpening.vue';
import LandingSeparation from '../landing/components/landing-sections/LandingSeparation.vue';
import LandingStudio from '../landing/components/landing-sections/LandingStudio.vue';
import { useJourney } from '../landing/composables/useJourney';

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

const root = useTemplateRef<HTMLElement>('root');
useJourney(root);
</script>

<template>
  <div ref="root">
    <LandingOpening />
    <LandingCommander />
    <LandingStudio />
    <LandingSeparation />
    <LandingBridge />
    <LandingCourse />
    <LandingFinale />
  </div>
</template>
