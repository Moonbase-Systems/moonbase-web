<script setup lang="ts">
import { RAIL_STOPS } from '../../constants/rail';
import { railBend, railGoals, railHeight, railShare, railStop } from '../../motion/rail';

const { t } = useI18n();

/** The last part of the way, where the rocket turns its engine to the Moon and sits down on it. */
const LANDING = { from: 0.97, height: 24 } as const;
/** Pixels in one direction before the rocket turns round. */
const TURN = 12;
/** The engine burns and the name stays this long after the last scroll, in milliseconds. */
const REST = 1400;
/** A flight to another section, in milliseconds. */
const FLIGHT = { least: 600, most: 1600, perPixel: 0.09 } as const;

const last = RAIL_STOPS.length - 1;
/* The way as a curve in a box of 56 by 100, stretched to the height of the rail. */
const WIDTH = 56;
const PATH = `M${Array.from({ length: 101 }, (_, y) => `${(WIDTH / 2 + railBend(y / 100, 0).x).toFixed(2)} ${y}`).join('L')}`;
const stops = RAIL_STOPS.map((stop, index) => ({
  ...stop,
  isMain: 'isMain' in stop,
  place: { top: `${(index / last) * 100}%`, '--rail-bend': `${railBend(index / last, 0).x.toFixed(1)}px` },
}));

const rail = useTemplateRef<HTMLElement>('rail');
const current = ref(0);
const isMoving = ref(false);
const isHeld = ref(false);
const share = ref(0);
const isUp = ref(false);

let goals: number[] = RAIL_STOPS.map((_, index) => index);
const measure = () => {
  const tops = RAIL_STOPS.map(({ id }) => {
    const section = id && document.getElementById(id);
    if (!section) return 0;
    return section.getBoundingClientRect().top + window.scrollY - parseFloat(getComputedStyle(section).scrollMarginTop);
  });
  goals = railGoals(tops, document.documentElement.scrollHeight - window.innerHeight);
};
const place = () => {
  share.value = railShare(goals, window.scrollY);
  current.value = railStop(goals, window.scrollY, window.innerHeight);
};
const remeasure = useThrottleFn(
  () => {
    measure();
    place();
  },
  200,
  true,
);

const { start: rest } = useTimeoutFn(() => (isMoving.value = false), REST, { immediate: false });
let turnedAt = 0;
useEventListener(
  'scroll',
  () => {
    const y = window.scrollY;
    const isBack = y < turnedAt;
    // The furthest point in this direction, or far enough from it to turn
    if (isBack === isUp.value) turnedAt = y;
    else if (Math.abs(y - turnedAt) > TURN) {
      isUp.value = isBack;
      turnedAt = y;
    }
    isMoving.value = true;
    rest();
    place();
  },
  { passive: true },
);
onMounted(() => {
  turnedAt = window.scrollY;
  remeasure();
});
useResizeObserver(() => (import.meta.client ? document.body : null), remeasure);
useEventListener('resize', remeasure);

const bend = computed(() => railBend(share.value, rail.value?.offsetHeight ?? 0));
const rocketStyle = computed(() => {
  const landing = Math.max(0, (share.value - LANDING.from) / (1 - LANDING.from));
  return {
    transform: `translate(${bend.value.x.toFixed(2)}px, calc(var(--rail-height) * ${share.value.toFixed(4)} - ${(landing * LANDING.height).toFixed(1)}px))`,
  };
});
const turnStyle = computed(() => ({
  transform: `rotate(${(bend.value.lean + (isUp.value || share.value > LANDING.from ? 180 : 0)).toFixed(1)}deg)`,
}));

/* A flight to a section. Any wheel, touch or key of the visitor ends it. */
let flight = 0;
const stopFlight = () => cancelAnimationFrame(flight);
useEventListener(['wheel', 'touchstart', 'keydown'], stopFlight, { passive: true });
onBeforeUnmount(stopFlight);

const fly = (event: MouseEvent, index: number) => {
  // Keys, new tabs and visitors who want less motion: an ordinary link
  const isPlain = event.detail > 0 && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey;
  if (!isPlain || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  event.preventDefault();
  stopFlight();
  measure();
  const from = window.scrollY;
  const way = Math.abs(goals[index]! - from);
  const duration = Math.min(FLIGHT.most, FLIGHT.least + way * FLIGHT.perPixel);
  const began = performance.now();
  const step = (now: number) => {
    const time = Math.min(1, Math.max(0, (now - began) / duration));
    const eased = time < 0.5 ? 4 * time ** 3 : 1 - (2 - 2 * time) ** 3 / 2;
    // The goal is read every time: pictures that arrive on the way move the sections
    window.scrollTo({ top: from + (goals[index]! - from) * eased, behavior: 'instant' });
    if (time < 1) flight = requestAnimationFrame(step);
  };
  flight = requestAnimationFrame(step);
};

const grab = (event: PointerEvent) => {
  if (event.button !== 0) return;
  event.preventDefault();
  stopFlight();
  measure();
  isHeld.value = true;
  (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
};
const drag = (event: PointerEvent) => {
  const box = rail.value?.getBoundingClientRect();
  if (!isHeld.value || !box) return;
  window.scrollTo({ top: railHeight(goals, (event.clientY - box.top) / box.height), behavior: 'instant' });
};
const drop = () => (isHeld.value = false);
</script>

<template>
  <nav
    ref="rail"
    class="landing-rail"
    :class="{ 'landing-rail-moving': isMoving, 'landing-rail-held': isHeld }"
    :aria-label="t('landing.rail.label')"
  >
    <svg
      class="landing-rail-way"
      :viewBox="`0 0 ${WIDTH} 100`"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path :d="PATH" />
    </svg>
    <svg
      class="landing-rail-way landing-rail-done"
      :viewBox="`0 0 ${WIDTH} 100`"
      preserveAspectRatio="none"
      aria-hidden="true"
      :style="{ clipPath: `inset(0 0 ${((1 - share) * 100).toFixed(2)}% 0)` }"
    >
      <path :d="PATH" />
    </svg>

    <a
      v-for="(stop, index) in stops"
      :key="stop.name"
      :href="`#${stop.id}`"
      class="landing-rail-stop"
      :class="{ 'landing-rail-main': stop.isMain, 'landing-rail-passed': index <= current }"
      :style="stop.place"
      :aria-current="index === current ? 'location' : undefined"
      @click="fly($event, index)"
    >
      <svg
        v-if="index === 0"
        class="landing-rail-globe"
        viewBox="0 0 26 26"
        aria-hidden="true"
      >
        <circle
          cx="13"
          cy="13"
          r="10"
          fill="#123a63"
          stroke="#8cc7ff"
          stroke-width="1.2"
        />
        <path
          d="M6 8c3-3 6-3 8-1s-1 3 0 5-4 4-5 2-4-3-3-6z M15 15c2-2 5-1 6 0-1 3-3 5-5 5-2-1-2-3-1-5z"
          fill="#7fd0a0"
        />
      </svg>
      <svg
        v-else-if="index === last"
        class="landing-rail-globe"
        viewBox="0 0 26 26"
        aria-hidden="true"
      >
        <path
          d="M13 4V-9"
          stroke="#fff"
          stroke-width="1.2"
        />
        <path
          class="landing-rail-flag"
          d="M13.5-9h9v6h-9z"
        />
        <circle
          cx="13"
          cy="13"
          r="10"
          fill="#8f8f8f"
          stroke="#e6e6e6"
          stroke-width="1.2"
        />
        <path
          d="M6.6 11a2.4 2.4 0 1 0 4.8 0a2.4 2.4 0 1 0-4.8 0M13.5 16a3 3 0 1 0 6 0a3 3 0 1 0-6 0M14.6 8a1.4 1.4 0 1 0 2.8 0a1.4 1.4 0 1 0-2.8 0"
          fill="#6d6d6d"
        />
      </svg>
      <span
        v-else
        class="landing-rail-dot"
      />
      <span class="landing-rail-name">{{ t(`landing.rail.stops.${stop.name}`) }}</span>
    </a>

    <div
      class="landing-rail-rocket"
      :style="rocketStyle"
      aria-hidden="true"
      @pointerdown="grab"
      @pointermove="drag"
      @pointerup="drop"
      @pointercancel="drop"
    >
      <svg
        viewBox="-11 -29 22 58"
        :style="turnStyle"
      >
        <g class="landing-rail-flame">
          <path
            d="M-3.5-13L0-29L3.5-13z"
            fill="#ffb45a"
          />
          <path
            d="M-1.8-13L0-22L1.8-13z"
            fill="#fff"
          />
        </g>
        <path
          class="landing-rail-flag"
          d="M-4.5-6L-9-14L-4.5-12z M4.5-6L9-14L4.5-12z"
        />
        <path
          class="landing-rail-hull"
          d="M-4.5-13H4.5V4C4.5 9 2 13 0 15.5C-2 13-4.5 9-4.5 4z"
        />
        <circle
          class="landing-rail-window"
          cx="0"
          cy="3"
          r="1.9"
        />
      </svg>
    </div>
  </nav>
</template>

<style scoped>
.landing-rail {
  --rail-height: min(57.2rem, 100svh - 17rem);

  position: fixed;
  z-index: 30;
  top: calc((100svh - var(--rail-height)) / 2);
  right: 0.4rem;
  display: none;
  width: 56px;
  height: var(--rail-height);
}

/* Beside the texts there has to be room for it. The rail takes the place of the scroll bar. */
@media (width >= 1280px) and (height >= 600px) and (scripting: enabled) {
  .landing-rail {
    display: block;
  }

  :global(html:has(.landing-rail)) {
    scrollbar-width: none;
  }
}

@media (width >= 1360px) {
  .landing-rail {
    right: 1.6rem;
  }
}

/* The dark behind it: narrow while the visitor reads, wide under the names */
.landing-rail::before,
.landing-rail::after {
  content: '';
  position: fixed;
  z-index: -1;
  inset: 0 0 0 auto;
  width: 12rem;
  background: linear-gradient(
    to left,
    rgb(var(--color-surface) / 88%),
    rgb(var(--color-surface) / 72%) 50%,
    transparent
  );
  pointer-events: none;
}

/* Only as high as the rail: the corners of the pictures under it stay clear */
.landing-rail::before {
  inset-block: calc((100svh - var(--rail-height)) / 2 - 6rem);
  mask-image: linear-gradient(transparent, #000 6rem calc(100% - 6rem), transparent);
}

.landing-rail::after {
  width: 46rem;
  background: linear-gradient(
    to left,
    rgb(var(--color-surface) / 96%),
    rgb(var(--color-surface) / 90%) 45%,
    transparent
  );
  opacity: 0;
}

.landing-rail-way {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
  fill: none;
  stroke: rgb(var(--color-on-surface) / 55%);
  stroke-dasharray: 2 6;
  stroke-linecap: round;
  stroke-width: 1.5;
  pointer-events: none;
}

.landing-rail-way path {
  vector-effect: non-scaling-stroke;
}

.landing-rail-done {
  stroke: rgb(var(--color-accent));
  stroke-dasharray: none;
  stroke-width: 2;
}

.landing-rail-stop {
  position: absolute;
  left: calc(50% + var(--rail-bend));
  display: grid;
  width: 40px;
  height: calc(var(--rail-height) / 13);
  place-items: center;
  transform: translate(-50%, -50%);
}

.landing-rail-stop:focus-visible {
  outline: 2px solid rgb(var(--color-accent));
  outline-offset: -2px;
}

.landing-rail-globe {
  width: 26px;
  height: 26px;
  overflow: visible;
}

.landing-rail-flag {
  fill: rgb(var(--color-accent));
}

.landing-rail-dot {
  width: 8px;
  height: 8px;
  border: 1.5px solid rgb(var(--color-on-surface) / 80%);
  border-radius: 50%;
  background: rgb(var(--color-surface));
}

.landing-rail-main .landing-rail-dot {
  width: 13px;
  height: 13px;
}

.landing-rail-passed .landing-rail-dot {
  border-color: rgb(var(--color-accent));
  background: rgb(var(--color-accent));
}

/* The names stand in one column, whatever the bend */
.landing-rail-name {
  position: absolute;
  top: 50%;
  right: calc(100% + var(--rail-bend) - 0.4rem);
  padding: 0.2rem 0.8rem;
  background: rgb(var(--color-surface) / 86%);
  color: rgb(var(--color-on-surface) / 78%);
  font-size: 1.6rem;
  line-height: 2.4rem;
  opacity: 0;
  pointer-events: none;
  transform: translate(8px, -50%);
  white-space: nowrap;
}

.landing-rail-main .landing-rail-name {
  color: rgb(var(--color-on-surface));
}

.landing-rail-stop:hover .landing-rail-name,
.landing-rail-stop[aria-current] .landing-rail-name {
  color: rgb(var(--color-accent));
}

.landing-rail:is(:hover, :has(:focus-visible), .landing-rail-held)::after {
  opacity: 1;
}

.landing-rail:is(:hover, :has(:focus-visible), .landing-rail-held) .landing-rail-name {
  background: none;
  opacity: 1;
  pointer-events: auto;
  transform: translate(0, -50%);
}

.landing-rail-moving .landing-rail-stop[aria-current] .landing-rail-name {
  opacity: 1;
  transform: translate(0, -50%);
}

.landing-rail-rocket {
  position: absolute;
  top: -29px;
  left: calc(50% - 11px);
  width: 22px;
  height: 58px;
  cursor: grab;
  touch-action: none;
}

.landing-rail-held .landing-rail-rocket {
  cursor: grabbing;
}

.landing-rail-rocket svg {
  display: block;
  overflow: visible;
}

.landing-rail-hull {
  fill: rgb(var(--color-on-surface));
  stroke: rgb(var(--color-surface));
}

.landing-rail-window {
  fill: rgb(var(--color-surface));
}

.landing-rail-flame {
  opacity: 0;
}

.landing-rail-moving .landing-rail-flame {
  opacity: 1;
}

@media (prefers-reduced-motion: no-preference) {
  .landing-rail::after,
  .landing-rail-name {
    transition:
      opacity 0.25s,
      transform 0.25s;
  }

  .landing-rail-flame {
    transition: opacity 0.4s;
  }

  .landing-rail-rocket svg {
    transition: transform 0.3s;
  }
}
</style>
