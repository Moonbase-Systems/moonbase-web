<script setup lang="ts">
import { usePageMeta } from '~/composables/usePageMeta';
import { STUDIO_URL } from '~/constants/links';

const { t } = useI18n();
const localePath = useLocalePath();

usePageMeta({
  description: () => t('home.description'),
  share: 'home',
  shareAlt: () => t('commander.rowAlt'),
});
</script>

<template>
  <div>
    <header class="gap-md px-md py-xxx-huge lg:px-xx-lg grid grid-cols-1 items-end lg:grid-cols-[3fr_2fr]">
      <h1 class="text-numeric-lg lg:text-display text-balance font-light">{{ t('home.title') }}</h1>
      <p class="text-body-lg max-w-prose">{{ t('home.lead') }}</p>
    </header>
    <MediaStill
      name="row-tilt34"
      :alt="t('commander.rowAlt')"
      class="aspect-video max-h-svh w-full object-cover"
      priority
    />
    <div class="grid grid-cols-1 lg:grid-cols-2">
      <PageSection :title="t('home.commander.title')">
        <p class="text-body-lg max-w-prose flex-1">{{ t('home.commander.body') }}</p>
        <div>
          <SiteLink
            :to="localePath('/commander')"
            primary
          >
            {{ t('home.commander.link') }}
          </SiteLink>
        </div>
      </PageSection>
      <PageSection
        :title="t('home.studio.title')"
        class="border-line border-t lg:border-l lg:border-t-0"
      >
        <p class="text-body-lg max-w-prose flex-1">{{ t('home.studio.body') }}</p>
        <div>
          <SiteLink :href="STUDIO_URL">{{ t('home.studio.link') }}</SiteLink>
        </div>
      </PageSection>
    </div>
  </div>
</template>
