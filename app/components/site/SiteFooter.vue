<script setup lang="ts">
import { GITHUB_URL } from '~/constants/links';

const { t } = useI18n();
</script>

<template>
  <footer
    class="gap-md border-line px-md py-xx-lg text-body-sm text-on-surface-dim lg:px-xx-lg flex flex-col border-t sm:flex-row sm:items-center sm:justify-between"
  >
    <p>{{ t('site.footer.credit') }}</p>
    <a
      :href="GITHUB_URL"
      class="text-on-surface hover:text-accent focus-visible:ring-accent focus-visible:ring-offset-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
    >
      {{ t('site.footer.github') }}
    </a>
  </footer>
</template>
