<script setup lang="ts">
import { STUDIO_APP_URL } from '../../constants/links';
import { clearOfHero } from '../../utils/stars.utils';
import LandingButton from '../landing-button/LandingButton.vue';
import LandingContainer from '../landing-container/LandingContainer.vue';
import LandingHeroRocket from '../landing-hero-rocket/LandingHeroRocket.vue';
import LandingLabel from '../landing-label/LandingLabel.vue';
import LandingStars from '../landing-stars/LandingStars.vue';

const { t } = useI18n();

const STARS = { seed: 1, count: 46, width: 1440, height: 900, avoid: clearOfHero };
const CARDS = [
  { id: 'studio', href: '#studio', tone: 'accent' },
  { id: 'bridge', href: '#bridge', tone: 'accent' },
  { id: 'commander', href: '#commander', tone: 'warning' },
] as const;
</script>

<template>
  <!-- On a computer the header lies over the top of this picture, hence the room left above. -->
  <section
    class="relative flex flex-col overflow-hidden lg:min-h-[96rem] lg:pt-[8rem]"
    aria-labelledby="hero-title"
  >
    <LandingStars :field="STARS" />
    <LandingContainer class="gap-xx-lg py-xxx-huge relative z-10 flex flex-1 flex-col items-start justify-center">
      <h1
        id="hero-title"
        class="text-on-surface max-w-[70rem] text-landing-hero"
      >
        {{ t('landing.hero.title') }}
      </h1>
      <p class="text-on-surface-dim max-w-[52rem] text-landing-intro">{{ t('landing.hero.lead') }}</p>
      <div class="gap-md pt-xxx-sm flex flex-wrap items-center">
        <LandingButton
          :href="STUDIO_APP_URL"
          variant="primary"
        >
          {{ t('landing.common.openStudio') }}
        </LandingButton>
        <LandingButton href="#download">{{ t('landing.common.downloadBridge') }}</LandingButton>
        <p class="text-body-md text-on-surface-dim">{{ t('landing.hero.platform') }}</p>
      </div>
    </LandingContainer>
    <div
      class="relative mx-auto aspect-square w-full max-w-[48rem] lg:absolute lg:right-[calc(50%-66rem)] lg:top-[7.2rem] lg:mx-0 lg:w-[min(72rem,56%)] lg:max-w-none"
    >
      <LandingHeroRocket :alt="t('landing.hero.alt')" />
    </div>
    <LandingContainer class="gap-xx-lg pb-xxx-huge relative z-10 flex flex-wrap">
      <a
        v-for="{ id, href, tone } in CARDS"
        :key="id"
        :href="href"
        class="gap-xxx-sm p-xx-lg border-line bg-surface text-on-surface hover:border-accent relative flex min-w-0 flex-[1_1_28rem] flex-col border"
      >
        <span class="gap-md flex items-baseline justify-between">
          <span class="text-landing-card">{{ t(`landing.hero.cards.${id}.name`) }}</span>
          <LandingLabel :tone="tone">{{ t(`landing.hero.cards.${id}.status`) }}</LandingLabel>
        </span>
        <span class="text-body-md text-on-surface-dim">{{ t(`landing.hero.cards.${id}.text`) }}</span>
      </a>
    </LandingContainer>
  </section>
</template>
