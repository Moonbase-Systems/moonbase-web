<script setup lang="ts">
import { useMediaQuery } from '@vueuse/core';

import { usePresence } from '../../composables/usePresence';
import { landingMediaUrl } from '../../constants/media';
import { MODEL_QUERY, MOTION_QUERY } from '../../constants/motion';
import { nearestTo } from '../../utils/scroll.utils';
import LandingBrackets from '../landing-brackets/LandingBrackets.vue';
import type { LandingStudioStageProps } from '.';

const props = defineProps<LandingStudioStageProps>();
const emit = defineEmits<{ 'update:active': [index: number] }>();

const { locale } = useI18n();

const percent = (value: number, whole: number) => `${((value / whole) * 100).toFixed(4)}%`;

const layers = computed(() => {
  const { media, moves, plates, parts, hero } = props.stage;
  return media.layers[locale.value].map(({ id, file, x, y, width, height, picture }) => {
    const [right = 0, down = 0, near = 0, scale = 1] = moves[id] ?? [];
    return {
      id,
      src: landingMediaUrl(file),
      width,
      height,
      plate: plates[id],
      isActive: parts[props.active]?.includes(id) ?? false,
      isHero: id === hero,
      isLarge: scale !== 1,
      film: media.film && id === hero && picture ? picture : null,
      style: {
        // An enlarged layer has its large size from the start and is made smaller while flat, so it is never a blown up
        // picture. It grows around its middle.
        left: percent(x - (width * (scale - 1)) / 2, media.width),
        top: percent(y - (height * (scale - 1)) / 2, media.height),
        width: percent(width * scale, media.width),
        height: percent(height * scale, media.height),
        '--x': right,
        '--y': down,
        '--z': near,
        '--scale': scale,
      },
    };
  });
});

const filmPlace = ([left, top, width, height]: readonly [number, number, number, number]) => ({
  left: percent(left, 1),
  top: percent(top, 1),
  width: percent(width, 1),
  height: percent(height, 1),
});

/*
 * The interface comes into view in one piece, comes apart when it is well on the screen and goes together again on the
 * way back. The two places are apart from each other, so it never trembles between the states.
 */
const APART_BELOW = 0.62;
const FLAT_ABOVE = 0.78;

/* As inline variables: `v-bind` in the styles does not see an imported constant when the server renders in dev. */
const measures = computed(() => {
  const { move, turn } = props.stage.pose;
  return {
    '--size': props.stage.media.width,
    '--perspective': props.stage.perspective,
    '--x': move[0],
    '--y': move[1],
    '--z': move[2],
    '--forward': props.stage.lift,
    '--turn-x': `${turn.x}deg`,
    '--turn-y': `${turn.y}deg`,
    '--turn-z': `${turn.z}deg`,
  };
});
const ratio = computed(() => `${props.stage.media.width} / ${props.stage.media.height}`);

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

/*
 * The film of a monitor lies over a still picture of the same moment, which is a part of the layer. So it needs no poster,
 * and where nothing should move the still is all there is.
 */
const film = useTemplateRef<HTMLVideoElement[]>('film');
const { isNear, isVisible } = usePresence(root);
const canMove = useMediaQuery(MOTION_QUERY, { ssrWidth: 0 });
const filmSrc = computed(() =>
  props.stage.media.film && isNear.value && canMove.value ? landingMediaUrl(props.stage.media.film) : undefined,
);
watch(
  () => filmSrc.value !== undefined && isVisible.value,
  (isPlaying) => {
    film.value?.forEach((video) => {
      // A refused start leaves the still picture
      if (isPlaying) video.play()?.catch(() => {});
      else video.pause();
    });
  },
  { flush: 'post' },
);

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
    <div
      class="studio relative"
      :style="{ aspectRatio: ratio }"
    >
      <div
        class="studio-object absolute inset-0"
        :class="{ 'studio-apart': isApart }"
        :style="measures"
      >
        <div
          v-for="layer in layers"
          :key="layer.id"
          class="studio-layer absolute"
          :class="{ 'studio-active': layer.isActive, 'studio-hero': layer.isHero, 'studio-large': layer.isLarge }"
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
          <video
            v-if="layer.film && filmSrc"
            ref="film"
            class="absolute object-cover"
            :src="filmSrc"
            :style="filmPlace(layer.film)"
            aria-hidden="true"
            tabindex="-1"
            muted
            loop
            playsinline
            preload="none"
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
    translate3d(calc(var(--x) * var(--unit)), calc(var(--y) * var(--unit)), calc(var(--z) * var(--unit)))
    rotateZ(var(--turn-z)) rotateY(var(--turn-y)) rotateX(var(--turn-x));
}

.studio-layer {
  --lift: 0;

  transition:
    transform var(--move),
    filter 0.4s;
}

.studio-large {
  transform: scale(calc(1 / var(--scale)));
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
  --lift: var(--forward);

  filter: none;
}

/* Already in front of everything */
.studio-apart .studio-hero {
  --lift: 0;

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
