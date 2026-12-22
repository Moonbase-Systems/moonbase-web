<script setup lang="ts">
import LandingSection from '../landing-section/LandingSection.vue';

const { t } = useI18n();

const REASONS = [
  { id: 'closeTab', href: '#awarie' },
  { id: 'noInstall', href: '#studio' },
  { id: 'noServer', href: '#bridge' },
  { id: 'sameSound', href: '#dzwiek' },
  { id: 'autoShot', href: '#realizator' },
  { id: 'measured', href: '#system' },
] as const;
</script>

<template>
  <LandingSection
    id="dlaczego"
    :title="t('landing.reasons.title')"
    width="wide"
  >
    <div class="gap-x-xxx-huge gap-y-xx-lg flex flex-wrap">
      <a
        v-for="{ id, href } in REASONS"
        :key="id"
        :href="href"
        class="gap-x-sm pb-x-huge pt-xxx-lg border-accent text-on-surface group flex min-w-0 flex-[1_1_48rem] flex-col border-t"
      >
        <h3 class="text-landing-reason">{{ t(`landing.reasons.items.${id}.title`) }}</h3>
        <p class="text-on-surface-dim max-w-[46rem] text-landing-lead">
          {{ t(`landing.reasons.items.${id}.text`) }}
        </p>
        <span class="text-body-md text-accent group-hover:underline">{{ t(`landing.reasons.items.${id}.link`) }}</span>
      </a>
    </div>
  </LandingSection>
</template>
