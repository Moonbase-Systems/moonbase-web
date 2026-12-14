<script setup lang="ts">
const head = useLocaleHead();

useHead(() => ({
  htmlAttrs: {
    lang: head.value.htmlAttrs.lang,
    dir: head.value.htmlAttrs.dir,
    class: 'theme-dark',
  },
  link: head.value.link,
  meta: head.value.meta,
  titleTemplate: (title) => (title ? `${title} · Moonbase` : 'Moonbase'),
}));
</script>

<template>
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
</template>
