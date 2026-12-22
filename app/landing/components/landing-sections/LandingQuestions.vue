<script setup lang="ts">
import LandingSection from '../landing-section/LandingSection.vue';

const { t } = useI18n();

const QUESTIONS = ['install', 'account', 'projects', 'destinations', 'systems', 'warning', 'commander'] as const;
</script>

<template>
  <LandingSection
    id="pytania"
    :title="t('landing.questions.title')"
  >
    <div class="border-line border-b">
      <details
        v-for="question in QUESTIONS"
        :key="question"
        class="border-line border-t"
      >
        <summary
          class="py-x-lg text-on-surface marker:text-accent hover:text-accent cursor-pointer text-landing-subtitle"
        >
          {{ t(`landing.questions.items.${question}.question`) }}
        </summary>
        <p class="pb-xxx-lg text-on-surface-dim max-w-[76rem] text-landing-lead">
          {{ t(`landing.questions.items.${question}.answer`) }}
        </p>
      </details>
    </div>
  </LandingSection>
</template>
