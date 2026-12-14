<script setup lang="ts">
const { t } = useI18n();

useSeoMeta({
  title: () => t('home.title'),
  description: () => t('home.description'),
});
</script>

<template>
  <section class="px-md py-xxx-huge lg:px-xx-lg">
    <h1 class="text-numeric-lg font-light">{{ t('home.title') }}</h1>
  </section>
</template>
