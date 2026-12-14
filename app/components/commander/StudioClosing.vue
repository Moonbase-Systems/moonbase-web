<script setup lang="ts">
import { GITHUB_URL, STUDIO_URL } from '~/constants/links';

const { t } = useI18n();
</script>

<template>
  <PageSection :title="t('commander.closing.title')">
    <p class="text-body-lg max-w-prose">{{ t('commander.closing.body') }}</p>
    <div class="gap-md flex flex-wrap">
      <SiteLink
        :href="STUDIO_URL"
        primary
      >
        {{ t('site.nav.openStudio') }}
      </SiteLink>
      <SiteLink :href="GITHUB_URL">{{ t('commander.closing.github') }}</SiteLink>
    </div>
  </PageSection>
</template>
