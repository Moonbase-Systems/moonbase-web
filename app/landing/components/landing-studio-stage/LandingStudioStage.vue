<script setup lang="ts">
import { useMediaQuery } from '@vueuse/core';

import { usePresence } from '../../composables/usePresence';
import { landingMediaUrl } from '../../constants/media';
import { MODEL_QUERY, MOTION_QUERY } from '../../constants/motion';
import type { StudioView } from '../../constants/studio';
import { nearestTo } from '../../utils/scroll.utils';
import LandingBrackets from '../landing-brackets/LandingBrackets.vue';
import type { LandingStudioStageProps } from '.';

const props = defineProps<LandingStudioStageProps>();
const emit = defineEmits<{ 'update:active': [index: number] }>();

const { locale } = useI18n();

const percent = (value: number, whole: number) => `${((value / whole) * 100).toFixed(4)}%`;

const view = computed(() => props.stage.views[props.active] ?? props.stage.views[0]!);
/** Every layer has the largest size that it ever gets from the start, so it is never a blown up picture. */
const largest = computed(() => {
  const { moves, views } = props.stage;
  return (id: string) => Math.max(...[moves[id], ...views.map(({ front }) => front[id])].map((move) => move?.[3] ?? 1));
});

const layers = computed(() => {
  const { media, moves, plates, parts, hero } = props.stage;
  return media.layers[locale.value].map(({ id, file, x, y, width, height, picture }) => {
    const [right = 0, down = 0, near = 0, scale = 1] = moves[id] ?? [];
    const [wideRight = 0, wideDown = 0, wideNear = 0, wideScale = 1] = view.value.front[id] ?? moves[id] ?? [];
    const size = largest.value(id);
    return {
      id,
      src: landingMediaUrl(file),
      width,
      height,
      plate: plates[id],
      isActive: parts[props.active]?.includes(id) ?? false,
      isHero: id === hero,
      film: media.film && id === hero && picture ? picture : null,
      style: {
        // It is made smaller around its middle while it stands further back
        left: percent(x - (width * (size - 1)) / 2, media.width),
        top: percent(y - (height * (size - 1)) / 2, media.height),
        width: percent(width * size, media.width),
        height: percent(height * size, media.height),
        '--size': size,
        '--narrow-x': right,
        '--narrow-y': down,
        '--narrow-z': near,
        '--narrow-scale': scale,
        '--wide-x': wideRight,
        '--wide-y': wideDown,
        '--wide-z': wideNear,
        '--wide-scale': wideScale,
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
const poseStyle = (name: string, { move, turn }: Pick<StudioView, 'move' | 'turn'>) => ({
  [`--${name}-x`]: move[0],
  [`--${name}-y`]: move[1],
  [`--${name}-z`]: move[2],
  [`--${name}-turn-x`]: `${turn.x}deg`,
  [`--${name}-turn-y`]: `${turn.y}deg`,
  [`--${name}-turn-z`]: `${turn.z}deg`,
});
const measures = computed(() => ({
  '--width': props.stage.media.width,
  '--perspective': props.stage.perspective,
  '--forward': props.stage.lift,
  ...poseStyle('narrow', props.stage.pose),
  ...poseStyle('wide', view.value),
}));
const ratio = computed(() => `${props.stage.media.width} / ${props.stage.media.height}`);

const root = useTemplateRef<HTMLElement>('root');
/* On the server and without a script it is apart, as in the layout. */
const isApart = ref(true);

const isWide = useMediaQuery(MODEL_QUERY, { ssrWidth: 0 });
let parts: HTMLElement[] = [];
let tour: HTMLElement | null = null;
let last = -1;
const follow = () => {
  if (!root.value) return;
  const height = window.innerHeight;
  const { top, bottom } = root.value.getBoundingClientRect();
  const center = (top + bottom) / 2 / height;
  if (center < APART_BELOW) isApart.value = true;
  else if (center > FLAT_ABOVE) isApart.value = false;
  // The opened interface turns a little on the way through the descriptions
  const way = tour ? tour.getBoundingClientRect() : null;
  const passed = way ? (height / 2 - (way.top + way.bottom) / 2) / (way.height / 2) : 0;
  root.value.style.setProperty('--follow', Math.min(Math.max(passed, -1), 1).toFixed(3));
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
  tour = parts[0]?.parentElement ?? null;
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
      :style="{ '--ratio': ratio, ...measures }"
    >
      <div
        class="studio-object absolute inset-x-0 top-1/2"
        :class="{ 'studio-apart': isApart }"
      >
        <div
          class="studio-sway absolute inset-0"
          :class="{ 'studio-resting': !isVisible }"
        >
          <div
            v-for="layer in layers"
            :key="layer.id"
            class="studio-layer absolute"
            :class="{ 'studio-active': layer.isActive, 'studio-hero': layer.isHero }"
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
  </div>
</template>

<style scoped>
.studio {
  --move: 0.95s cubic-bezier(0.65, 0, 0.2, 1);

  aspect-ratio: var(--ratio);
  container-type: inline-size;
}

.studio-object {
  /* One pixel of the interface */
  --unit: calc(100cqw / var(--width));
  --x: var(--narrow-x);
  --y: var(--narrow-y);
  --z: var(--narrow-z);
  --turn-x: var(--narrow-turn-x);
  --turn-y: var(--narrow-turn-y);
  --turn-z: var(--narrow-turn-z);

  aspect-ratio: var(--ratio);
  transform: translateY(-50%) perspective(calc(var(--perspective) * var(--unit)));
  transform-style: preserve-3d;
  transition: transform var(--move);
}

.studio-object.studio-apart {
  transform: translateY(-50%) perspective(calc(var(--perspective) * var(--unit)))
    translate3d(calc(var(--x) * var(--unit)), calc(var(--y) * var(--unit)), calc(var(--z) * var(--unit)))
    rotateZ(var(--turn-z)) rotateY(var(--turn-y)) rotateX(var(--turn-x));
}

.studio-sway {
  transform-style: preserve-3d;
}

.studio-layer {
  --x: var(--narrow-x);
  --y: var(--narrow-y);
  --z: var(--narrow-z);
  --scale: var(--narrow-scale);
  --lift: 0;

  transform: scale(calc(1 / var(--size)));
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
    )
    scale(calc(var(--scale) / var(--size)));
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

/* A taller frame with the interface close to the camera: what leaves it is cut. */
@media (width >= 1024px) {
  .studio {
    aspect-ratio: 3 / 2;
    max-height: calc(100svh - 7.2rem);
    overflow: clip;
  }

  .studio-object {
    --x: var(--wide-x);
    --y: var(--wide-y);
    --z: var(--wide-z);
    --turn-x: var(--wide-turn-x);
    --turn-y: var(--wide-turn-y);
    --turn-z: var(--wide-turn-z);
  }

  .studio-layer {
    --x: var(--wide-x);
    --y: var(--wide-y);
    --z: var(--wide-z);
    --scale: var(--wide-scale);
  }

  .studio-apart .studio-layer {
    filter: brightness(0.8);
  }

  .studio-apart .studio-active,
  .studio-apart .studio-hero {
    --lift: 0;

    filter: none;
  }
}

@media (width >= 1024px) and (prefers-reduced-motion: no-preference) {
  .studio-apart .studio-sway {
    animation: studio-sway 13s ease-in-out infinite;
    transform: rotateY(calc(var(--follow, 0) * 5deg)) rotateX(calc(var(--follow, 0) * -3deg));
    transition: transform 0.5s ease-out;
  }

  .studio-apart .studio-resting {
    animation-play-state: paused;
  }
}

/* The properties beside `transform`, which the scroll has. It starts and ends in the pose of the view. */
@keyframes studio-sway {
  0%,
  100% {
    rotate: 0 1 0 0deg;
    translate: 0 0 0;
  }

  25% {
    rotate: 0.35 1 0 1.8deg;
    translate: 0 -0.7% 0;
  }

  75% {
    rotate: 0.35 1 0 -1.8deg;
    translate: 0 0.7% 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .studio-object,
  .studio-layer,
  .studio-plate {
    transition: none;
  }
}
</style>
