<script setup lang="ts">
import { usePageMeta } from '~/composables/usePageMeta';
import { CREDITS } from '~/data/credits';

const { t } = useI18n();

usePageMeta({
  title: () => t('credits.title'),
  description: () => t('credits.description'),
  share: 'home',
  shareAlt: () => t('commander.rowAlt'),
});

const linkClass =
  'underline underline-offset-4 hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface';
const labelClass = 'font-mono text-label uppercase text-on-surface-dim';
</script>

<template>
  <div class="gap-xx-lg px-md py-xxx-huge lg:px-xx-lg flex flex-col">
    <h1 class="text-numeric-lg text-balance font-light">{{ t('credits.title') }}</h1>
    <p class="text-body-lg max-w-prose">{{ t('credits.lead') }}</p>
    <section
      v-for="{ id, title, author, source, licence, licenceUrl } in CREDITS"
      :key="id"
      class="gap-md border-line p-md flex max-w-prose flex-col border"
    >
      <h2 class="text-title font-light">{{ t(`credits.items.${id}.part`) }}</h2>
      <dl class="gap-md text-body-md grid grid-cols-1 sm:grid-cols-[1fr_3fr]">
        <dt :class="labelClass">{{ t('credits.source') }}</dt>
        <dd>
          <a
            :href="source"
            :class="linkClass"
            lang="en"
            >{{ title }}</a
          >
        </dd>
        <dt :class="labelClass">{{ t('credits.author') }}</dt>
        <dd>{{ author }}</dd>
        <dt :class="labelClass">{{ t('credits.licence') }}</dt>
        <dd>
          <a
            :href="licenceUrl"
            :class="linkClass"
            >{{ licence }}</a
          >
        </dd>
        <dt :class="labelClass">{{ t('credits.changes') }}</dt>
        <dd>{{ t(`credits.items.${id}.changes`) }}</dd>
      </dl>
    </section>
  </div>
</template>
