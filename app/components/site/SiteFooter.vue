<script setup lang="ts">
import { GITHUB_URL } from '~/constants/links';

const { t } = useI18n();
const localePath = useLocalePath();

const linkClass =
  'text-on-surface hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface';
</script>

<template>
  <footer
    class="gap-md border-line px-md py-xx-lg text-body-sm text-on-surface-dim lg:px-xx-lg flex flex-col border-t sm:flex-row sm:items-center sm:justify-between"
  >
    <p class="text-pretty">{{ t('site.footer.credit') }}</p>
    <ul class="gap-xx-lg flex flex-wrap sm:shrink-0">
      <li>
        <NuxtLink
          :to="localePath('/credits')"
          :class="linkClass"
        >
          {{ t('site.footer.credits') }}
        </NuxtLink>
      </li>
      <li>
        <NuxtLink
          :to="localePath('/security')"
          :class="linkClass"
        >
          {{ t('security.title') }}
        </NuxtLink>
      </li>
      <li>
        <a
          :href="GITHUB_URL"
          :class="linkClass"
        >
          {{ t('site.footer.github') }}
        </a>
      </li>
    </ul>
  </footer>
</template>
