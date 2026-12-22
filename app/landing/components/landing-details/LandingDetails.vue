<script setup lang="ts">
import type { LandingDetailsProps } from '.';

const props = withDefaults(defineProps<LandingDetailsProps>(), { open: false });

const { t } = useI18n();
</script>

<template>
  <details
    class="border-line border-y"
    :open="props.open"
  >
    <summary class="text-on-surface marker:text-accent hover:text-accent py-x-lg cursor-pointer text-landing-subtitle">
      {{ t('landing.common.details') }}
    </summary>
    <dl
      class="gap-x-xxx-huge pb-xxxx-lg pt-xxx-sm grid grid-cols-[repeat(auto-fit,minmax(min(100%,48rem),1fr))] gap-y-0"
    >
      <div
        v-for="{ term, value } in props.rows"
        :key="term"
        class="gap-xx-lg py-sm text-body-md flex border-t border-landing-line-soft"
      >
        <dt class="text-on-surface shrink-0 basis-[9rem] sm:basis-[15rem]">{{ term }}</dt>
        <dd class="text-on-surface-dim flex-1">{{ value }}</dd>
      </div>
    </dl>
  </details>
</template>
