<script setup lang="ts">
import { isModuleId, type ModuleId } from '~/data/commander';

definePageMeta({
  validate: (route) => isModuleId(route.params.module),
});

const { t } = useI18n();
const route = useRoute();

// `validate` above has already rejected anything else.
const moduleId = computed(() => route.params.module as ModuleId);
const name = computed(() => t(`commander.modules.${moduleId.value}.name`));

useSeoMeta({
  title: () => `${name.value} · ${t('commander.title')}`,
});
</script>

<template>
  <section class="px-md py-xxx-huge lg:px-xx-lg">
    <h1 class="text-numeric-lg font-light">{{ name }}</h1>
  </section>
</template>
