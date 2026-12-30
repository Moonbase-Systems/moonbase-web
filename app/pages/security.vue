<script setup lang="ts">
import { usePageMeta } from '~/composables/usePageMeta';

const { t } = useI18n();

usePageMeta({
  title: () => t('security.title'),
  description: () => t('security.lead'),
  share: 'home',
  shareAlt: () => t('commander.rowAlt'),
});

const sectionClass = 'mt-md gap-md flex flex-col';
const titleClass = 'text-title text-balance font-light';
const textClass = 'max-w-prose text-body-lg text-pretty';
</script>

<template>
  <div class="gap-xx-lg px-md py-xxx-huge lg:px-xx-lg flex flex-col">
    <h1 class="text-numeric-lg text-balance font-light">{{ t('security.title') }}</h1>
    <p :class="textClass">{{ t('security.lead') }}</p>
    <section :class="sectionClass">
      <h2 :class="titleClass">{{ t('security.scope.title') }}</h2>
      <p :class="textClass">{{ t('security.scope.body') }}</p>
    </section>
    <section :class="sectionClass">
      <h2 :class="titleClass">{{ t('security.report.title') }}</h2>
      <i18n-t
        keypath="security.report.cert"
        tag="p"
        scope="global"
        :class="textClass"
      >
        <template #address>
          <a
            :href="t('security.report.certAddress')"
            class="hover:text-accent focus-visible:ring-accent focus-visible:ring-offset-surface underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
            >{{ t('security.report.certAddress') }}</a
          >
        </template>
      </i18n-t>
      <p :class="textClass">{{ t('security.report.later') }}</p>
    </section>
    <section :class="sectionClass">
      <h2 :class="titleClass">{{ t('security.fixed.title') }}</h2>
      <p :class="textClass">{{ t('security.fixed.none') }}</p>
    </section>
  </div>
</template>
