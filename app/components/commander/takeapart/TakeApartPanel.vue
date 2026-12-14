<script setup lang="ts">
import type { ComponentPublicInstance } from 'vue';

import TakeApartFallback from './TakeApartFallback.vue';

/** three.js and the model data load only when the section is close. */
const TakeApart = defineAsyncComponent({
  loader: () => import('./TakeApart.client.vue'),
  onError: (_error, _retry, fail) => {
    mode.value = 'fallback';
    fail();
  },
});

const { t } = useI18n();

const section = useTemplateRef<ComponentPublicInstance>('section');
const near = useElementVisibility(section, { rootMargin: '600px 0px' });
const mode = ref<'waiting' | 'live' | 'fallback'>('waiting');

function hasWebGL(): boolean {
  try {
    const context = document.createElement('canvas').getContext('webgl2');

    // A context is a limited resource: give it back, the panel opens its own
    context?.getExtension('WEBGL_lose_context')?.loseContext();
    return context !== null;
  } catch {
    return false;
  }
}

function start() {
  if (mode.value === 'waiting') {
    mode.value = hasWebGL() ? 'live' : 'fallback';
  }
}

watch(near, (visible) => {
  if (visible) {
    start();
  }
});
onMounted(() => {
  const query = new URLSearchParams(window.location.search);

  if (query.has('render')) {
    start();
  }
});
</script>

<template>
  <PageSection
    ref="section"
    :title="t('takeapart.title')"
    :class="{ 'min-h-[90rem]': mode !== 'fallback' }"
  >
    <p
      v-if="mode !== 'fallback'"
      class="text-body-lg text-on-surface-dim max-w-[64rem]"
    >
      {{ t('takeapart.lead') }}
    </p>
    <TakeApart
      v-if="mode === 'live'"
      @unsupported="mode = 'fallback'"
    />
    <TakeApartFallback v-else-if="mode === 'fallback'" />
  </PageSection>
</template>
