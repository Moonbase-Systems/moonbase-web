<script setup lang="ts">
import { STUDIO_APP_URL } from '../../constants/links';
import LandingButton from '../landing-button/LandingButton.vue';
import LandingContainer from '../landing-container/LandingContainer.vue';
import { LANDING_NAV_LINK, LANDING_NAV_SECTIONS } from '.';
import LandingLanguageLink from './LandingLanguageLink.vue';

const { t } = useI18n();

/* In the journey the header leaves the picture alone on the way down and comes back on the way up. */
const TOP = 80;
const NOISE = 6;
const place = ref<'top' | 'away' | 'back'>('top');
let last = 0;

useEventListener(
  'scroll',
  () => {
    const { scrollY } = window;
    if (scrollY < TOP) place.value = 'top';
    else if (Math.abs(scrollY - last) < NOISE) return;
    else place.value = scrollY > last ? 'away' : 'back';
    last = scrollY;
  },
  { passive: true },
);
</script>

<template>
  <div
    id="top"
    class="journey:duration-short relative z-30 journey:fixed journey:inset-x-0 journey:top-0 journey:transition-transform journey:focus-within:translate-y-0"
    :class="[place === 'away' ? 'journey:-translate-y-full' : '', place === 'back' ? 'journey:bg-surface' : '']"
  >
    <LandingContainer
      as="header"
      class="journey:max-w-none"
    >
      <a
        href="#main"
        class="focus:left-xx-lg focus:top-xxx-sm focus:bg-surface focus:p-xxx-sm focus:text-body-md sr-only focus:not-sr-only focus:absolute focus:z-10"
      >
        {{ t('landing.nav.skip') }}
      </a>
      <nav
        :aria-label="t('landing.nav.label')"
        class="gap-xxx-sm py-xxx-sm lg:gap-x-xxxx-lg lg:py-md flex flex-wrap items-center"
      >
        <a
          href="#top"
          class="mr-auto inline-flex min-h-[4.4rem] items-center"
        >
          <BrandLogo />
        </a>
        <a
          v-for="section in LANDING_NAV_SECTIONS"
          :key="section"
          :href="`#${section}`"
          class="text-on-surface hidden lg:inline-flex"
          :class="LANDING_NAV_LINK"
        >
          {{ t(`landing.nav.${section}`) }}
        </a>
        <LandingLanguageLink class="text-on-surface inline-flex" />
        <a
          href="#menu"
          class="text-on-surface inline-flex lg:hidden"
          :class="LANDING_NAV_LINK"
        >
          {{ t('landing.nav.menu') }}
        </a>
        <LandingButton
          :href="STUDIO_APP_URL"
          variant="primary"
          visibility="desktop"
        >
          {{ t('landing.common.openStudio') }}
        </LandingButton>
      </nav>
    </LandingContainer>
  </div>
</template>
