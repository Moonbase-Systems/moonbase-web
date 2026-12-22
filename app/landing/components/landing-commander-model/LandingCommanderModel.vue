<script setup lang="ts">
import { getMediaModelUrl } from '~/composables/useMedia';

import { useDeskPointer } from '../../composables/useDeskPointer';
import { useModel } from '../../composables/useModel';
import { DESK_FADER_LINES, DESK_KEY_CORNERS, DESK_VIEW } from '../../constants/desk';
import { LANDING_PICTURES, landingMediaUrl } from '../../constants/media';
import { faderValue } from '../../utils/desk.utils';
import LandingLabel from '../landing-label/LandingLabel.vue';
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
const motion = usePreferredReducedMotion();
const isStill = computed(() => motion.value === 'reduce');

const { scene, isReady } = useModel(host, {
  load: async (options) => {
    const { createDeskScene } = await import('../../three/desk-scene');
    return createDeskScene({
      ...options,
      url: getMediaModelUrl('row-b1'),
      state: state.value,
      labels: props.labels,
      isStill: isStill.value,
      onFrame: () => followFocus(),
    });
  },
});
watch([state, scene], () => scene.value?.update(state.value));
watch(
  () => props.labels,
  (labels) => scene.value?.relabel(labels),
);
watch(isStill, (value) => scene.value?.setStill(value));

/*
 * Real controls lie on the picture: they work with the keyboard and a screen reader, and without the 3D model too. The
 * floating model takes the pointer over, and the control that has the focus goes with its part.
 */
type Place = readonly [number, number];
const boxStyle = (corners: readonly Place[]) => {
  const [left = 0, right = 0] = [Math.min, Math.max].map((pick) => pick(...corners.map(([x]) => x)));
  const [top = 0, bottom = 0] = [Math.min, Math.max].map((pick) => pick(...corners.map(([, y]) => y)));
  return { left: `${left}%`, top: `${top}%`, width: `${right - left}%`, height: `${bottom - top}%` };
};
/** A fader is longer than the way of its cap by this much, so the cap can be caught at both ends. */
const CAP = 1.3;
const lineStyle = ([from, to]: readonly [Place, Place]) => {
  const [dx, dy] = [((to[0] - from[0]) * width) / 100, ((to[1] - from[1]) * height) / 100];
  const length = (Math.hypot(dx, dy) * CAP * 100) / width;
  return {
    left: `${(from[0] + to[0] - length) / 2}%`,
    top: `${(from[1] + to[1]) / 2}%`,
    width: `${length}%`,
    transform: `translateY(-50%) rotate(${Math.atan2(dy, dx)}rad)`,
  };
};

/** The control with the focus, and where its part is in this frame. */
const focused = shallowRef<{ element: HTMLElement; style?: Record<string, string> } | null>(null);
const keyElements = useTemplateRef<HTMLButtonElement[]>('keyElements');
const faderElements = useTemplateRef<HTMLInputElement[]>('faderElements');
const followFocus = () => {
  const element = focused.value?.element;
  if (!element || !scene.value) return;
  const key = keyElements.value?.indexOf(element as HTMLButtonElement) ?? -1;
  const fader = faderElements.value?.indexOf(element as HTMLInputElement) ?? -1;
  const line = fader < 0 ? null : scene.value.faderLine(fader);
  if (key >= 0) focused.value = { element, style: boxStyle(scene.value.keyPlaces(key)) };
  else if (line) focused.value = { element, style: lineStyle(line) };
};
const styleOf = (element: HTMLElement | undefined, atRest: Record<string, string>) =>
  (isReady.value && element && focused.value?.element === element && focused.value.style) || atRest;

const SCENES = 6;
const keyStyles = DESK_KEY_CORNERS.map(boxStyle);
const keys = computed(() =>
  keyStyles.map((atRest, index) => ({
    label: props.labels.keys[index] ?? '',
    isOn: index < SCENES ? index === props.scene : (props.toggles[index - SCENES] ?? false),
    style: styleOf(keyElements.value?.[index], atRest),
  })),
);
const press = (index: number) => {
  scene.value?.press(index);
  scene.value?.touch();
  emit('key', index);
};

const faderStyles = DESK_FADER_LINES.map(lineStyle);
const faders = computed(() =>
  faderStyles.map((atRest, index) => ({
    label: props.labels.faders[index] ?? '',
    style: styleOf(faderElements.value?.[index], atRest),
  })),
);
const slide = (index: number, value: number) => {
  scene.value?.touch();
  if (value !== props.levels[index]) emit('level', index, value);
};

/** The hand brought the focus, so its frame waits for the first key of the keyboard. */
const isByHand = ref(false);
const focusByHand = (element?: HTMLElement) => {
  isByHand.value = true;
  element?.focus({ preventScroll: true });
};
const { cursor } = useDeskPointer(host, scene, {
  onKey: (index) => {
    focusByHand(keyElements.value?.[index]);
    press(index);
  },
  onFader: (index) => {
    focusByHand(faderElements.value?.[index]);
    // Also when it stays where it is: the faders stop moving by themselves
    emit('level', index, props.levels[index] ?? 0);
  },
  onLevel: slide,
});

/** The arrow keys turn the desk by about so many degrees while it has the focus itself. */
const TURN_STEP = 18;
const TURNS: Readonly<Record<string, readonly [yaw: number, pitch: number]>> = {
  ArrowLeft: [-TURN_STEP, 0],
  ArrowRight: [TURN_STEP, 0],
  ArrowUp: [0, -TURN_STEP / 1.5],
  ArrowDown: [0, TURN_STEP / 1.5],
};
const turnByKey = (event: KeyboardEvent) => {
  if (!scene.value || event.altKey || event.ctrlKey || event.metaKey) return;
  const turn = TURNS[event.key];
  if (turn) scene.value.nudge(...turn);
  else if (event.key === 'Home') scene.value.goHome();
  else return;
  event.preventDefault();
};

/* Without the 3D model: the browser reads the pointer along the page, but a fader of the picture lies askew. */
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
    class="relative size-full focus-visible:!outline-offset-[-2px]"
    :class="{ 'desk-by-hand': isByHand }"
    :role="isReady ? 'group' : undefined"
    :tabindex="isReady ? 0 : undefined"
    :aria-label="isReady ? props.labels.turn : undefined"
    @keydown="isByHand = false"
    @keydown.self="turnByKey"
    @focusin="focused = { element: $event.target as HTMLElement }"
    @focusout="focused = null"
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
    <!-- Under the canvas: a turned desk covers it. -->
    <LandingLabel
      v-if="isReady"
      as="p"
      class="px-xx-lg pb-x-sm pointer-events-none absolute bottom-0 left-0"
      >{{ props.labels.hint }}</LandingLabel
    >
    <div
      ref="host"
      class="absolute inset-0 select-none"
      :class="isReady ? ['touch-pan-y', cursor || 'cursor-grab'] : ''"
    />
    <input
      v-for="(fader, index) in faders"
      :key="`fader-${index}`"
      ref="faderElements"
      type="range"
      min="0"
      max="100"
      step="1"
      class="desk-fader absolute"
      :class="isReady ? 'pointer-events-none' : dragged === index ? 'cursor-grabbing' : 'cursor-grab'"
      :style="fader.style"
      :value="props.levels[index]"
      :aria-label="fader.label"
      @input="slide(index, Number(($event.target as HTMLInputElement).value))"
      @pointerdown="grab($event, index)"
      @pointermove="drag($event, index)"
      @pointerup="release"
      @pointercancel="release"
    />
    <button
      v-for="(key, index) in keys"
      :key="`key-${index}`"
      ref="keyElements"
      type="button"
      class="absolute"
      :class="isReady ? 'pointer-events-none' : ''"
      :style="key.style"
      :aria-label="key.label"
      :aria-pressed="key.isOn"
      @click="press(index)"
    />
  </div>
</template>

<style scoped>
.desk-by-hand :focus-visible {
  outline: none !important;
}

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
