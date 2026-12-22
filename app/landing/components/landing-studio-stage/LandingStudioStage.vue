<script setup lang="ts">
import { useMediaQuery } from '@vueuse/core';

import { landingMediaUrl, STUDIO_LAYERS, STUDIO_SIZE } from '../../constants/media';
import { MODEL_QUERY } from '../../constants/motion';
import { STUDIO_MOVES, STUDIO_PARTS, STUDIO_PERSPECTIVE, STUDIO_PLATES } from '../../constants/studio';
import { nearestTo } from '../../utils/scroll.utils';
import LandingBrackets from '../landing-brackets/LandingBrackets.vue';
import type { LandingStudioStageProps } from '.';

const props = defineProps<LandingStudioStageProps>();
const emit = defineEmits<{ 'update:active': [index: number] }>();

const { locale } = useI18n();

const percent = (value: number, whole: number) => `${((value / whole) * 100).toFixed(4)}%`;

const layers = computed(() =>
  STUDIO_LAYERS[locale.value].map(({ id, file, x, y, width, height }) => ({
    id,
    src: landingMediaUrl(file),
    width,
    height,
    plate: STUDIO_PLATES[id],
    isActive: STUDIO_PARTS[props.active]?.includes(id) ?? false,
    style: {
      left: percent(x, STUDIO_SIZE.width),
      top: percent(y, STUDIO_SIZE.height),
      width: percent(width, STUDIO_SIZE.width),
      height: percent(height, STUDIO_SIZE.height),
      '--x': STUDIO_MOVES[id][0],
      '--y': STUDIO_MOVES[id][1],
      '--z': STUDIO_MOVES[id][2],
    },
  })),
);

/*
 * The interface comes into view in one piece, comes apart when it is well on the screen and goes together again on the
 * way back. The two places are apart from each other, so it never trembles between the states.
 */
const APART_BELOW = 0.62;
const FLAT_ABOVE = 0.78;

/* As inline variables: `v-bind` in the styles does not see an imported constant when the server renders in dev. */
const measures = { '--size': STUDIO_SIZE.width, '--perspective': STUDIO_PERSPECTIVE };

const root = useTemplateRef<HTMLElement>('root');
/* On the server and without a script it is apart, as in the layout. */
const isApart = ref(true);

const isWide = useMediaQuery(MODEL_QUERY, { ssrWidth: 0 });
let parts: HTMLElement[] = [];
let last = -1;
const follow = () => {
  if (!root.value) return;
  const height = window.innerHeight;
  const { top, bottom } = root.value.getBoundingClientRect();
  const center = (top + bottom) / 2 / height;
  if (center < APART_BELOW) isApart.value = true;
  else if (center > FLAT_ABOVE) isApart.value = false;
  // Below this width the stage does not stay in the window, so only the buttons choose
  if (parts.length === 0 || !isWide.value) return;

  // The description closest to the middle of the window is the one that is read
  const index = nearestTo(
    parts.map((part) => {
      const box = part.getBoundingClientRect();
      return (box.top + box.bottom) / 2;
    }),
    height / 2,
  );
  if (index === last) return;
  last = index;
  if (index !== props.active) emit('update:active', index);
};

const isOnScreen = useElementVisibility(root);
const { y } = useWindowScroll();
watch([y, isOnScreen], () => {
  if (isOnScreen.value) follow();
});
onMounted(() => {
  parts = [...(root.value?.closest('section')?.querySelectorAll<HTMLElement>('[data-studio-part]') ?? [])];
  follow();
});
</script>

<template>
  <div
    ref="root"
    role="img"
    :aria-label="props.alt"
    class="border-line relative border"
  >
    <LandingBrackets />
    <!-- Real screenshots of Studio, one per part of the interface. Flat, they make the whole screen. -->
    <div class="studio relative aspect-video">
      <div
        class="studio-object absolute inset-0"
        :class="{ 'studio-apart': isApart }"
        :style="measures"
      >
        <div
          v-for="layer in layers"
          :key="layer.id"
          class="studio-layer absolute"
          :class="{ 'studio-active': layer.isActive }"
          :style="layer.style"
        >
          <span
            v-if="layer.plate"
            class="studio-plate bg-surface absolute inset-0"
            :class="layer.plate === 'framed' ? 'border-line border' : ''"
          />
          <img
            :src="layer.src"
            :width="layer.width"
            :height="layer.height"
            alt=""
            loading="lazy"
            decoding="async"
            class="absolute inset-0 size-full"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.studio {
  --move: 0.95s cubic-bezier(0.65, 0, 0.2, 1);

  container-type: inline-size;
}

.studio-object {
  /* One pixel of the interface */
  --unit: calc(100cqw / var(--size));

  transform: perspective(calc(var(--perspective) * var(--unit)));
  transform-style: preserve-3d;
  transition: transform var(--move);
}

.studio-object.studio-apart {
  transform: perspective(calc(var(--perspective) * var(--unit)))
    translate3d(calc(10 * var(--unit)), calc(10 * var(--unit)), calc(-480 * var(--unit))) rotateZ(2.5deg)
    rotateY(-28deg) rotateX(14deg);
}

.studio-layer {
  --lift: 0;

  transition:
    transform var(--move),
    filter 0.4s;
}

.studio-apart .studio-layer {
  filter: brightness(0.62);
  transform: translate3d(
    calc(var(--x) * var(--unit)),
    calc(var(--y) * var(--unit)),
    calc((var(--z) + var(--lift)) * var(--unit))
  );
}

.studio-apart .studio-active {
  --lift: 110;

  filter: none;
}

.studio-plate {
  opacity: 0;
  transition: opacity 0.3s;
}

.studio-apart .studio-plate {
  opacity: 1;
}

@media (prefers-reduced-motion: reduce) {
  .studio-object,
  .studio-layer,
  .studio-plate {
    transition: none;
  }
}
</style>
