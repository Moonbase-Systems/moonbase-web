<script setup lang="ts">
import { STUDIO_URL } from '~/constants/links';

const { t } = useI18n();
const route = useRoute();
const localePath = useLocalePath();

const commanderPath = computed(() => localePath('/commander'));
const isCommander = computed(
  () => route.path === commanderPath.value || route.path.startsWith(`${commanderPath.value}/`),
);

const linkClass =
  'border-b py-tiny text-body-md hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface';
</script>

<template>
  <header
    class="gap-x-xx-lg gap-y-xxx-sm border-line px-md py-x-sm lg:px-xx-lg flex flex-wrap items-center justify-between border-b"
  >
    <NuxtLink
      :to="localePath('/')"
      class="text-on-surface focus-visible:ring-accent focus-visible:ring-offset-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
    >
      <BrandLogo :label="t('site.nav.home')" />
    </NuxtLink>

    <nav
      class="gap-xx-lg order-last flex w-full items-center sm:order-none sm:ml-auto sm:w-auto"
      :aria-label="t('site.nav.label')"
    >
      <NuxtLink
        :to="commanderPath"
        :class="[linkClass, isCommander ? 'border-accent text-accent' : 'text-on-surface border-transparent']"
        :aria-current="route.path === commanderPath ? 'page' : undefined"
      >
        {{ t('site.nav.commander') }}
      </NuxtLink>
      <a
        :href="STUDIO_URL"
        :class="[linkClass, 'text-on-surface border-transparent']"
      >
        {{ t('site.nav.openStudio') }}
      </a>
    </nav>

    <SiteLanguageSwitch />
  </header>
</template>
