<script setup lang="ts">
import { GITHUB_ORG_URL } from '../../constants/links';
import LandingContainer from '../landing-container/LandingContainer.vue';
import { LANDING_NAV_LINK } from '../landing-header';
import LandingLanguageLink from '../landing-header/LandingLanguageLink.vue';

const { t } = useI18n();
const localePath = useLocalePath();

const SECTIONS = ['studio', 'bridge', 'commander'] as const;
</script>

<template>
  <footer class="border-line border-t">
    <LandingContainer class="gap-x-xxxx-lg gap-y-xxx-sm py-xxxx-lg flex flex-wrap items-center">
      <a
        href="#top"
        class="mr-auto inline-flex min-h-[4.4rem] items-center"
      >
        <BrandLogo size="small" />
      </a>
      <nav
        :aria-label="t('landing.nav.footer')"
        class="gap-x-xxxx-lg gap-y-xxx-sm flex flex-wrap items-center"
      >
        <a
          v-for="section in SECTIONS"
          :key="section"
          :href="`#${section}`"
          class="text-on-surface-dim"
          :class="LANDING_NAV_LINK"
        >
          {{ t(`landing.nav.${section}`) }}
        </a>
        <a
          :href="GITHUB_ORG_URL"
          class="text-on-surface-dim"
          :class="LANDING_NAV_LINK"
        >
          {{ t('landing.nav.github') }}
        </a>
        <NuxtLink
          :to="localePath('/credits')"
          class="text-on-surface-dim"
          :class="LANDING_NAV_LINK"
        >
          {{ t('landing.nav.credits') }}
        </NuxtLink>
        <NuxtLink
          :to="localePath('/security')"
          class="text-on-surface-dim"
          :class="LANDING_NAV_LINK"
        >
          {{ t('security.title') }}
        </NuxtLink>
        <LandingLanguageLink class="-mx-x-sm text-on-surface-dim min-w-[4.4rem]" />
      </nav>
      <p class="text-body-sm text-on-surface-dim basis-full">{{ t('landing.footer.note') }}</p>
      <p class="text-body-sm text-on-surface-dim basis-full text-pretty">{{ t('site.footer.credit') }}</p>
    </LandingContainer>
  </footer>
</template>
