<script setup lang="ts">
const STILLS = [
  { topic: 'core', image: 'module-core' },
  { topic: 'joint', image: 'detail-joint' },
  { topic: 'ports', image: 'detail-ports' },
] as const;

const { t } = useI18n();
</script>

<template>
  <div class="gap-md flex flex-col">
    <p class="text-body-md text-on-surface-dim">{{ t('takeapart.fallback.note') }}</p>
    <ul class="gap-md grid grid-cols-1 md:grid-cols-3">
      <li
        v-for="{ topic, image } in STILLS"
        :key="topic"
        class="gap-x-sm flex flex-col"
      >
        <MediaStill
          :name="image"
          :alt="t(`takeapart.fallback.alt.${topic}`)"
          sizes="(min-width: 768px) 33vw, 100vw"
          class="border-line h-auto w-full border"
        />
        <h3 class="text-title font-light">{{ t(`takeapart.steps.${topic}.title`) }}</h3>
        <p class="text-body-md text-on-surface-dim">{{ t(`takeapart.steps.${topic}.text`) }}</p>
      </li>
    </ul>
  </div>
</template>
