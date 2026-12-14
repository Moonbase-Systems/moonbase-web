<!-- eslint-disable vue/multi-word-component-names -->
<script setup lang="ts">
const { t } = useI18n();
</script>

<template>
  <div class="flex min-h-[100svh] flex-col font-sans">
    <a
      href="#main"
      class="bg-surface px-md py-x-sm text-body-md text-on-surface focus:ring-accent sr-only focus:not-sr-only focus:absolute focus:z-50 focus:outline-none focus:ring-2"
    >
      {{ t('site.skipToContent') }}
    </a>
    <SiteStatusBanner />
    <SiteHeader />
    <main
      id="main"
      tabindex="-1"
      class="flex-1 focus:outline-none"
    >
      <slot />
    </main>
    <SiteFooter />
  </div>
</template>
