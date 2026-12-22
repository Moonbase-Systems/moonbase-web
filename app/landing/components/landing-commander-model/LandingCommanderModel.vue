<script setup lang="ts">
import { getMediaModelUrl } from '~/composables/useMedia';

import { useModel } from '../../composables/useModel';
import { DESK_FADER_LINES, DESK_KEY_CORNERS, DESK_VIEW } from '../../constants/desk';
import { LANDING_PICTURES, landingMediaUrl } from '../../constants/media';
import { faderValue } from '../../utils/desk.utils';
import type { LandingCommanderModelEmits, LandingCommanderModelProps } from '.';

const props = defineProps<LandingCommanderModelProps>();
const emit = defineEmits<LandingCommanderModelEmits>();

const { width, height } = DESK_VIEW.window;
const picture = LANDING_PICTURES.commander;

const root = useTemplateRef<HTMLElement>('root');
const host = useTemplateRef<HTMLElement>('host');

const state = computed(() => ({
  levels: [...props.levels],
  scene: props.scene,
  toggles: [...props.toggles],
  moving: props.moving,
}));
const { scene, isReady } = useModel(host, {
  load: async (options) => {
    const { createDeskScene } = await import('../../three/desk-scene');
    return createDeskScene({ ...options, url: getMediaModelUrl('row-b1'), state: state.value, labels: props.labels });
  },
});
watch([state, scene], () => scene.value?.update(state.value));
watch(
  () => props.labels,
  (labels) => scene.value?.relabel(labels),
);

/* Real controls lie on the picture: they work with the keyboard and a screen reader, and without the 3D model too. */
const SCENES = 6;
const keys = computed(() =>
  DESK_KEY_CORNERS.map((corners, index) => {
    const [left, top] = [0, 1].map((axis) => Math.min(...corners.map((corner) => corner[axis] ?? 0))) as [
      number,
      number,
    ];
    const [right, bottom] = [0, 1].map((axis) => Math.max(...corners.map((corner) => corner[axis] ?? 0))) as [
      number,
      number,
    ];
    return {
      label: props.labels.keys[index] ?? '',
      isOn: index < SCENES ? index === props.scene : (props.toggles[index - SCENES] ?? false),
      style: { left: `${left}%`, top: `${top}%`, width: `${right - left}%`, height: `${bottom - top}%` },
    };
  }),
);
const press = (index: number) => {
  scene.value?.press(index);
  emit('key', index);
};

/** A fader is longer than the way of its cap by this much, so the cap can be caught at both ends. */
const CAP = 1.3;
const faders = computed(() =>
  DESK_FADER_LINES.map(([from, to], index) => {
    const [dx, dy] = [((to[0] - from[0]) * width) / 100, ((to[1] - from[1]) * height) / 100];
    const length = (Math.hypot(dx, dy) * CAP * 100) / width;
    return {
      label: props.labels.faders[index] ?? '',
      style: {
        left: `${(from[0] + to[0] - length) / 2}%`,
        top: `${(from[1] + to[1]) / 2}%`,
        width: `${length}%`,
        transform: `translateY(-50%) rotate(${Math.atan2(dy, dx)}rad)`,
      },
    };
  }),
);

/* The browser reads the pointer along the page, but a fader of the model lies askew, so the pointer is read here. */
const dragged = ref<number | null>(null);
/** Where on the cap the hand holds it, so it does not jump under the finger. */
let grip = 0;
const readPointer = (event: PointerEvent, index: number): number => {
  const line = DESK_FADER_LINES[index];
  if (!root.value || !line) return 0;
  const box = root.value.getBoundingClientRect();
  const toPixels = ([x, y]: readonly [number, number]) => [(x * box.width) / 100, (y * box.height) / 100] as const;
  return faderValue([event.clientX - box.left, event.clientY - box.top], [toPixels(line[0]), toPixels(line[1])]);
};
const NEAR = 14;
const grab = (event: PointerEvent, index: number) => {
  if (event.button !== 0) return;
  // The keyboard goes on from here, but the browser must not move the value itself
  event.preventDefault();
  const input = event.currentTarget as HTMLInputElement;
  input.focus({ preventScroll: true });
  input.setPointerCapture(event.pointerId);
  dragged.value = index;
  const value = readPointer(event, index);
  const level = props.levels[index] ?? 0;
  grip = Math.abs(value - level) < NEAR ? level - value : 0;
  drag(event, index);
};
const drag = (event: PointerEvent, index: number) => {
  if (dragged.value !== index) return;
  const value = Math.min(Math.max(readPointer(event, index) + grip, 0), 100);
  if (value !== props.levels[index]) emit('level', index, value);
};
const release = () => {
  dragged.value = null;
};
</script>

<template>
  <div
    ref="root"
    class="relative size-full"
  >
    <img
      :src="landingMediaUrl(picture.file)"
      :alt="props.alt"
      :width="picture.width"
      :height="picture.height"
      loading="lazy"
      decoding="async"
      class="size-full"
      :class="isReady ? 'opacity-0' : ''"
    />
    <div
      ref="host"
      class="absolute inset-0"
    />
    <input
      v-for="(fader, index) in faders"
      :key="`fader-${index}`"
      type="range"
      min="0"
      max="100"
      step="1"
      class="desk-fader absolute"
      :class="dragged === index ? 'cursor-grabbing' : 'cursor-grab'"
      :style="fader.style"
      :value="props.levels[index]"
      :aria-label="fader.label"
      @input="emit('level', index, Number(($event.target as HTMLInputElement).value))"
      @pointerdown="grab($event, index)"
      @pointermove="drag($event, index)"
      @pointerup="release"
      @pointercancel="release"
    />
    <button
      v-for="(key, index) in keys"
      :key="`key-${index}`"
      type="button"
      class="absolute"
      :style="key.style"
      :aria-label="key.label"
      :aria-pressed="key.isOn"
      @click="press(index)"
    />
  </div>
</template>

<style scoped>
/* Nothing of the control itself is seen, only its frame when the keyboard is on it. */
.desk-fader {
  height: 4.4rem;
  margin: 0;
  background: transparent;
  appearance: none;
  touch-action: none;
}

.desk-fader::-webkit-slider-runnable-track {
  height: 100%;
  background: transparent;
}

.desk-fader::-webkit-slider-thumb {
  width: 4.4rem;
  height: 100%;
  background: transparent;
  appearance: none;
}

.desk-fader::-moz-range-track {
  background: transparent;
}

.desk-fader::-moz-range-thumb {
  width: 4.4rem;
  height: 100%;
  background: transparent;
  border: 0;
}
</style>
