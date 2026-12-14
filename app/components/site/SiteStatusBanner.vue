<script setup lang="ts">
const { t } = useI18n();
</script>

<template>
  <aside
    class="border-line px-md py-xxx-sm lg:px-xx-lg border-b"
    :aria-label="t('site.status.label')"
  >
    <p class="gap-xxx-sm text-label text-warning flex items-start font-mono uppercase">
      <span
        class="mt-tiny size-xxx-sm shrink-0 rounded-full bg-current"
        aria-hidden="true"
      />
      {{ t('site.status.text') }}
    </p>
  </aside>
</template>
