<script setup lang="ts">
import { STUDIO_APP_URL } from '../../constants/links';
import LandingButton from '../landing-button/LandingButton.vue';
import LandingContainer from '../landing-container/LandingContainer.vue';
import { LANDING_NAV_LINK } from '.';
import LandingLanguageLink from './LandingLanguageLink.vue';

const { t } = useI18n();

const SECTIONS = [
  { id: 'studio', anchor: 'studio' },
  { id: 'bridge', anchor: 'bridge' },
  { id: 'commander', anchor: 'commander' },
  { id: 'questions', anchor: 'pytania' },
] as const;
</script>

<template>
  <!-- On a computer it lies over the first picture; narrower, it wraps and takes its own room. -->
  <div class="relative z-30 lg:absolute lg:inset-x-0 lg:top-0">
    <LandingContainer as="header">
      <a
        href="#main"
        class="focus:left-xx-lg focus:top-xxx-sm focus:p-xxx-sm bg-surface focus:text-body-md sr-only focus:not-sr-only focus:absolute focus:z-10"
      >
        {{ t('landing.nav.skip') }}
      </a>
      <nav
        :aria-label="t('landing.nav.label')"
        class="gap-x-xx-lg gap-y-xxx-sm py-md lg:gap-x-xxxx-lg flex flex-wrap items-center"
      >
        <a
          href="#top"
          class="mr-auto inline-flex min-h-[4.4rem] items-center"
        >
          <BrandLogo />
        </a>
        <a
          v-for="{ id, anchor } in SECTIONS"
          :key="id"
          :href="`#${anchor}`"
          class="text-on-surface"
          :class="LANDING_NAV_LINK"
        >
          {{ t(`landing.nav.${id}`) }}
        </a>
        <!-- The two letters get a target of full size without pushing their neighbours away. -->
        <LandingLanguageLink class="-mx-x-sm text-on-surface min-w-[4.4rem]" />
        <LandingButton
          :href="STUDIO_APP_URL"
          variant="primary"
        >
          {{ t('landing.common.openStudio') }}
        </LandingButton>
      </nav>
    </LandingContainer>
  </div>
</template>
