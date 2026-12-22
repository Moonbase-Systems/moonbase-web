<script setup lang="ts">
import { STUDIO_APP_URL } from '../../constants/links';
import LandingAstronaut from '../landing-astronaut/LandingAstronaut.vue';
import LandingButton from '../landing-button/LandingButton.vue';

const { t } = useI18n();
</script>

<template>
  <LandingAstronaut
    id="baza"
    :alt="t('landing.finale.alt')"
  >
    <div class="gap-xxxx-lg flex flex-col items-start">
      <h2 class="text-on-surface max-w-[56rem] text-balance text-landing-heading">{{ t('landing.finale.title') }}</h2>
      <div class="gap-md flex flex-wrap">
        <LandingButton
          :href="STUDIO_APP_URL"
          variant="primary"
        >
          {{ t('landing.common.openStudio') }}
        </LandingButton>
        <LandingButton href="#download">{{ t('landing.common.downloadBridge') }}</LandingButton>
      </div>
    </div>
  </LandingAstronaut>
</template>
