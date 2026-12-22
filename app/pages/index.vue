<script setup lang="ts">
import { usePageMeta } from '~/composables/usePageMeta';

import LandingAnomaly from '../landing/components/landing-anomaly/LandingAnomaly.vue';
import LandingGlints from '../landing/components/landing-glints/LandingGlints.vue';
import LandingRail from '../landing/components/landing-rail/LandingRail.vue';
import LandingBridge from '../landing/components/landing-sections/LandingBridge.vue';
import LandingCommander from '../landing/components/landing-sections/LandingCommander.vue';
import LandingComparison from '../landing/components/landing-sections/LandingComparison.vue';
import LandingDirector from '../landing/components/landing-sections/LandingDirector.vue';
import LandingDownload from '../landing/components/landing-sections/LandingDownload.vue';
import LandingFinale from '../landing/components/landing-sections/LandingFinale.vue';
import LandingHero from '../landing/components/landing-sections/LandingHero.vue';
import LandingOutage from '../landing/components/landing-sections/LandingOutage.vue';
import LandingQuestions from '../landing/components/landing-sections/LandingQuestions.vue';
import LandingReasons from '../landing/components/landing-sections/LandingReasons.vue';
import LandingSound from '../landing/components/landing-sections/LandingSound.vue';
import LandingStudio from '../landing/components/landing-sections/LandingStudio.vue';
import LandingSystem from '../landing/components/landing-sections/LandingSystem.vue';
import LandingVirtualStudio from '../landing/components/landing-sections/LandingVirtualStudio.vue';
import LandingSky from '../landing/components/landing-sky/LandingSky.vue';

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
    <LandingGlints />
    <LandingSky />
    <LandingHero />
    <LandingAnomaly
      :alt="t('landing.anomaly.alt')"
      :title="t('landing.anomaly.title')"
      :reply="t('landing.anomaly.reply')"
    />
    <LandingReasons />
    <LandingSystem />
    <LandingStudio />
    <LandingVirtualStudio />
    <LandingDirector />
    <LandingSound />
    <LandingBridge />
    <LandingOutage />
    <LandingDownload />
    <LandingCommander />
    <LandingComparison />
    <LandingQuestions />
    <LandingFinale />
    <LandingRail />
  </div>
</template>
