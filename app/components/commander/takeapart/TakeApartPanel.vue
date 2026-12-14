<script setup lang="ts">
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
const titleId = useId();

const root = useTemplateRef<HTMLElement>('root');
const near = useElementVisibility(root, { rootMargin: '600px 0px' });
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
  <section
    ref="root"
    :aria-labelledby="titleId"
    class="gap-xx-lg flex flex-col"
    :class="{ 'min-h-[90rem]': mode !== 'fallback' }"
  >
    <header class="gap-x-sm flex max-w-[64rem] flex-col">
      <h2
        :id="titleId"
        class="text-numeric-lg font-light"
      >
        {{ t('takeapart.title') }}
      </h2>
      <p
        v-if="mode !== 'fallback'"
        class="text-body-lg text-on-surface-dim"
      >
        {{ t('takeapart.lead') }}
      </p>
    </header>
    <TakeApart
      v-if="mode === 'live'"
      @unsupported="mode = 'fallback'"
    />
    <TakeApartFallback v-else-if="mode === 'fallback'" />
  </section>
</template>
