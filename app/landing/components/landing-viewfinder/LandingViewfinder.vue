<script setup lang="ts">
import { timeCode } from '../../utils/time-code.utils';
import LandingBrackets from '../landing-brackets/LandingBrackets.vue';
import type { LandingViewfinderProps } from '.';

const props = defineProps<LandingViewfinderProps>();

const { t, locale } = useI18n();

/** What stands there while nothing runs. */
const START_SECONDS = 0;

const code = ref(timeCode(START_SECONDS));
let seconds = START_SECONDS;
const { pause, resume } = useRafFn(
  ({ delta }) => {
    seconds += delta / 1000;
    code.value = timeCode(seconds);
  },
  { immediate: false },
);
watch(
  () => props.isFilming,
  (isFilming) => {
    if (isFilming) resume();
    else pause();
  },
);

/* The day of the visitor, which the server does not know. */
const now = ref<Date>();
onMounted(() => {
  now.value = new Date();
});
const date = computed(() =>
  now.value?.toLocaleDateString(locale.value, { day: '2-digit', month: '2-digit', year: 'numeric' }),
);
const time = computed(() => now.value?.toLocaleTimeString(locale.value, { hour: '2-digit', minute: '2-digit' }));
</script>

<template>
  <!-- A layer over the picture: the film itself has no marks. -->
  <div
    class="viewfinder pointer-events-none absolute font-mono text-landing-viewfinder uppercase"
    aria-hidden="true"
  >
    <div class="landing-scanlines viewfinder-lines absolute inset-0" />
    <div class="viewfinder-edge absolute inset-0" />
    <LandingBrackets size="large" />

    <div class="viewfinder-text left-0 top-0 items-start">
      <span class="viewfinder-bright flex items-center">
        <span class="viewfinder-dot" />
        {{ t('landing.anomaly.viewfinder.recording') }}
        <span class="ml-lg tabular-nums">{{ code }}</span>
      </span>
      <span
        :key="props.camera"
        class="viewfinder-camera"
      >
        {{ t(`landing.anomaly.viewfinder.cameras.${props.camera}`) }}
      </span>
    </div>
    <div class="viewfinder-text right-0 top-0 items-end">
      <span class="viewfinder-bright tabular-nums">{{ date }}</span>
      <span class="tabular-nums">{{ time }}</span>
    </div>
    <div class="viewfinder-text bottom-0 left-0 items-start">
      <span>{{ t('landing.anomaly.viewfinder.director') }}</span>
      <span class="viewfinder-bright">{{ t(`landing.anomaly.viewfinder.lenses.${props.camera}`) }}</span>
    </div>
    <div class="viewfinder-text bottom-0 right-0 items-end">
      <span>{{ t('landing.anomaly.viewfinder.sound') }}</span>
      <span class="viewfinder-bright">{{ t('landing.anomaly.viewfinder.format') }}</span>
    </div>
  </div>
</template>

<style scoped>
.viewfinder {
  color: rgb(var(--color-on-surface) / 72%);
  text-shadow:
    0 0 0.2em rgb(var(--color-surface)),
    0 0 0.7em rgb(var(--color-surface));
}

.viewfinder-bright {
  color: rgb(var(--color-on-surface));
}

.viewfinder-text {
  position: absolute;
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  padding: 2.8rem 3.2rem;
}

/* Stronger than the corners of the other pictures: this one is a camera */
.viewfinder > :deep(.border-accent) {
  width: 6.4rem;
  height: 6.4rem;
}

.viewfinder > :deep(.border-t) {
  border-top-width: 3px;
}

.viewfinder > :deep(.border-b) {
  border-bottom-width: 3px;
}

.viewfinder > :deep(.border-l) {
  border-left-width: 3px;
}

.viewfinder > :deep(.border-r) {
  border-right-width: 3px;
}

/* The picture outside of the frame is not recorded, so it is darker */
.viewfinder-edge {
  border: 1px solid rgb(var(--color-on-surface) / 26%);
  box-shadow: 0 0 0 100vmax rgb(var(--color-surface) / 62%);
}

.viewfinder-lines {
  opacity: 0.55;
}

.viewfinder-dot {
  width: 1.2rem;
  height: 1.2rem;
  margin-right: 1rem;
  border-radius: 50%;
  background: #ff3b30;
}

.viewfinder-camera {
  padding: 0.2rem 0.8rem;
  background: rgb(var(--color-accent));
  color: rgb(var(--color-surface));
  text-shadow: none;
}

/* Beside the rail with the sections, as wide as in LandingRail.vue */
@media (width >= 1280px) and (height >= 600px) and (scripting: enabled) {
  .viewfinder-text.right-0 {
    padding-right: 8.8rem;
  }
}

@media (prefers-reduced-motion: no-preference) {
  .viewfinder-dot {
    animation: viewfinder-dot 1.6s steps(1, end) infinite;
  }
}

@keyframes viewfinder-dot {
  50% {
    opacity: 0.15;
  }
}
</style>
