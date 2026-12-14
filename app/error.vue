<!-- eslint-disable vue/multi-word-component-names -->
<script setup lang="ts">
import type { NuxtError } from '#app';

const props = defineProps<{ error: NuxtError }>();

const { t } = useI18n();
const localePath = useLocalePath();

const isNotFound = computed(() => props.error.statusCode === 404);
const title = computed(() => t(isNotFound.value ? 'site.error.notFound' : 'site.error.generic'));

// Called from the script: the dev server's type check does not know `clearError` inside a template
const goHome = () => clearError({ redirect: localePath('/') });

useHead({
  htmlAttrs: { class: 'theme-dark' },
  title: () => `${title.value} · Moonbase`,
});
</script>

<template>
  <NuxtLayout>
    <section class="gap-md px-md py-xxx-huge lg:px-xx-lg flex flex-col items-start">
      <p class="text-label text-on-surface-dim font-mono uppercase">{{ error.statusCode }}</p>
      <h1 class="text-numeric-lg font-light">{{ title }}</h1>
      <BaseTextButton
        :text="t('site.error.back')"
        @click="goHome"
      />
    </section>
  </NuxtLayout>
</template>
