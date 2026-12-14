<script setup lang="ts">
import { MODULE_IDS } from '~/data/commander';

const { t } = useI18n();
const localePath = useLocalePath();

useSeoMeta({
  title: () => t('commander.title'),
  description: () => t('commander.description'),
});
</script>

<template>
  <section class="gap-xx-lg px-md py-xxx-huge lg:px-xx-lg flex flex-col">
    <h1 class="text-numeric-lg font-light">{{ t('commander.title') }}</h1>
    <ul class="gap-x-sm flex flex-col items-start">
      <li
        v-for="id in MODULE_IDS"
        :key="id"
      >
        <NuxtLink
          :to="localePath(`/commander/${id}`)"
          class="text-body-lg hover:text-accent focus-visible:ring-accent focus-visible:ring-offset-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
        >
          {{ t(`commander.modules.${id}.name`) }}
        </NuxtLink>
      </li>
    </ul>
  </section>
</template>
