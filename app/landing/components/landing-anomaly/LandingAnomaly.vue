<script setup lang="ts">
import { usePresence } from '../../composables/usePresence';
import { useScrollScene } from '../../composables/useScrollScene';
import {
  advanceAnomaly,
  ANOMALY,
  ANOMALY_PLACES,
  anomalyGoal,
  type AnomalyScroll,
  anomalyView,
  type CutStage,
  cutStage,
  SEEN,
} from '../../motion/anomaly-film';
import { glitchClipPath, type GlitchLook, makeGlitchShapes } from '../../motion/glitch';
import LandingContainer from '../landing-container/LandingContainer.vue';
import LandingFilm from '../landing-film/LandingFilm.vue';
import LandingViewfinder from '../landing-viewfinder/LandingViewfinder.vue';
import type { LandingAnomalyProps } from '.';

const props = defineProps<LandingAnomalyProps>();

/** The loop of the front view, in seconds. */
const LEVITATION = 4;
/** A change of the camera breaks the picture into the squares and triangles of the other glitches of this page. */
const BREAK: GlitchLook = { area: [0, 0, 1, 1], aspect: 16 / 9, cell: 0.04, clusters: 60 };
const BREAK_LIGHT: GlitchLook = { ...BREAK, clusters: 8 };
/** A browser that was busy goes on from where it was instead of jumping. */
const LONGEST_STEP = 0.1;

const root = useTemplateRef<HTMLElement>('root');
const film = useTemplateRef<InstanceType<typeof LandingFilm>>('film');
const { isVisible } = usePresence(root);

/* Until the scene moves, everything is there at once: the front view, the camera frame and both lines. */
type Look = Omit<ReturnType<typeof anomalyView>, 'share'>;
const look = ref<Look>();
const cut = ref<CutStage | null>(null);
const pieces = shallowRef<{ dark: string; light: string }>();

let scroll: AnomalyScroll | null = null;
let place = 0;

/** Seconds since the camera began to change. */
let sinceCut = Infinity;

const enterCut = (stage: CutStage | null) => {
  if (stage === cut.value) return;
  cut.value = stage;
  // On the way out the page is already there under the new picture, and nothing may cover its texts
  const isBroken = stage === 'breaks' || (stage === 'lands' && look.value?.isFront);
  pieces.value = isBroken
    ? {
        dark: glitchClipPath(makeGlitchShapes(Math.random, BREAK)),
        light: glitchClipPath(makeGlitchShapes(Math.random, BREAK_LIGHT)),
      }
    : undefined;
};

const show = () => {
  if (!scroll) return;
  const { share, ...next } = anomalyView(place, scroll, sinceCut);
  const isPlaying = isVisible.value && look.value !== undefined;
  if (!isPlaying) sinceCut = Infinity;
  else if (look.value?.shot !== next.shot && cut.value !== 'breaks') sinceCut = 0;
  enterCut(cutStage(sinceCut));
  // The old picture stays until the screen is dark
  if (cut.value === 'breaks') return;
  film.value?.seek(share);
  look.value = next;
};

/* What nobody sees is not played: the section is met in the state that belongs to its place on the page. */
const settle = () => {
  if (scroll) place = ANOMALY_PLACES[anomalyGoal(scroll)];
};

const { pause, resume } = useRafFn(
  ({ delta }) => {
    if (!scroll) return;
    const seconds = Math.min(delta / 1000, LONGEST_STEP);
    sinceCut += seconds;
    place = advanceAnomaly(place, scroll, seconds);
    show();
  },
  { immediate: false },
);

watch(isVisible, (visible) => {
  if (visible) resume();
  else {
    pause();
    settle();
    show();
  }
});

useScrollScene(root, {
  start: ANOMALY.start,
  end: 'bottom top',
  length: ANOMALY.length,
  stops: ANOMALY.stops,
  hold: { at: ANOMALY.rest, isSeen: () => place === ANOMALY_PLACES.front && sinceCut >= SEEN },
  onMove: (time) => {
    const isFirst = scroll === null;
    if (!scroll) scroll = { time, direction: time > ANOMALY.rest ? -1 : 1 };
    else if (time !== scroll.time) scroll = { time, direction: time < scroll.time ? -1 : 1 };
    // Opened in the middle of the page: there at once, with the front view as long as the scene stands
    if (isFirst || !isVisible.value) settle();
    show();
  },
  onEnd: () => {
    scroll = null;
    look.value = undefined;
    sinceCut = Infinity;
    enterCut(null);
  },
});
</script>

<template>
  <!-- The section is taller than the window by the scroll of the scene, and its stage sticks. -->
  <section
    ref="root"
    class="anomaly border-line relative border-t"
    :class="{
      'anomaly-moving': look,
      'anomaly-front': look?.isFront,
      'anomaly-over': look && !look.isFront,
      'anomaly-idle': look?.isIdle,
      'anomaly-framed': look?.hasFrame,
      'anomaly-titled': look?.hasTitle,
      'anomaly-replied': look?.hasReply,
      'anomaly-dark': cut === 'dark',
    }"
  >
    <div class="anomaly-stage relative overflow-hidden">
      <LandingContainer class="anomaly-text relative z-10">
        <h2 class="text-on-surface text-landing-heading">
          <span class="anomaly-title block text-balance">{{ props.title }}</span>
          {{ ' ' }}
          <span class="anomaly-reply block text-balance">{{ props.reply }}</span>
        </h2>
      </LandingContainer>
      <div
        class="anomaly-picture"
        :class="look && `anomaly-shot-${look.shot}`"
      >
        <LandingFilm
          ref="film"
          film="anomaly"
          :alt="props.alt"
          :loop-seconds="LEVITATION"
        />
      </div>
      <template v-if="pieces">
        <div
          class="bg-surface pointer-events-none absolute inset-0"
          :style="{ clipPath: pieces.dark }"
        />
        <div
          class="bg-accent pointer-events-none absolute inset-0 opacity-60"
          :style="{ clipPath: pieces.light }"
        />
      </template>
      <LandingViewfinder
        class="anomaly-frame inset-xx-lg hidden lg:block"
        :camera="!look || look.isFront ? 2 : 1"
        :is-filming="isVisible && (look?.hasFrame ?? false)"
      />
    </div>
  </section>
</template>

<style scoped>
.anomaly-text {
  padding-block: 6.4rem 3.2rem;
}

.anomaly-title,
.anomaly-reply {
  /* Two short lines for each sentence: the helmet stands close to the middle of the picture */
  max-width: 8.4em;

  /* Stones fly behind the letters */
  text-shadow:
    0 0 0.2em rgb(var(--color-surface) / 80%),
    0 0 0.8em rgb(var(--color-surface) / 80%);
}

.anomaly-reply {
  margin-top: 0.2em;
}

@media (width >= 1024px) {
  .anomaly-stage {
    height: clamp(60rem, 48vw, 86rem);
    container-type: size;
  }

  .anomaly-text {
    padding-block: 20cqh 0;
  }

  .anomaly-picture {
    position: absolute;
    top: 50%;
    left: 50%;
    width: max(100cqw, 177.78cqh);
    transform: translate(-50%, -50%);
  }
}

/* The same condition as MOTION_QUERY. */
@media (width >= 1024px) and (height >= 600px) and (prefers-reduced-motion: no-preference) and (scripting: enabled) {
  /* The film reaches a little over the sections next to it */
  .anomaly {
    z-index: 20;
    height: 160svh;
    margin-block: -30svh -18svh;
    border-top: 0;
    pointer-events: none;
  }

  .anomaly-stage {
    position: sticky;
    top: 0;
    height: 100svh;
    pointer-events: auto;
  }

  /* The dark of the film gives way to the page below: he falls out of one section and into the next one */
  .anomaly-over {
    mix-blend-mode: lighten;
  }

  .anomaly-over .anomaly-stage {
    pointer-events: none;
  }

  /* No straight edge where the film ends in the middle of the window */
  .anomaly-over .anomaly-picture {
    mask-image: linear-gradient(to bottom, transparent, #000 12%, #000 88%, transparent);
  }

  /* Until the film can move, and before and after it, the page is as if it were not there */
  .anomaly-idle .anomaly-stage,
  .anomaly:not(.anomaly-moving) .anomaly-stage {
    visibility: hidden;
  }

  /* The still picture is the front view: before the fall and after it there is nothing to see */
  .anomaly-moving:not(.anomaly-front) .anomaly-picture :deep(img) {
    visibility: hidden;
  }

  .anomaly-moving .anomaly-title,
  .anomaly-moving .anomaly-reply {
    opacity: 0;
    transition: opacity 0.16s linear;
  }

  .anomaly-titled .anomaly-title,
  .anomaly-replied .anomaly-reply {
    opacity: 1;
    transition: opacity 0.5s ease-out;
  }

  /* The new camera comes in with a push: no other picture of this page moves like that */
  .anomaly-shot-front :deep(canvas) {
    animation: anomaly-push 1.1s cubic-bezier(0.1, 0.8, 0.2, 1) 0.14s backwards;
  }

  .anomaly-shot-exit :deep(canvas) {
    animation: anomaly-push 0.7s cubic-bezier(0.1, 0.8, 0.2, 1) 0.14s backwards;
  }

  .anomaly-dark .anomaly-picture {
    visibility: hidden;
  }

  .anomaly-frame {
    transition:
      opacity 0.2s linear,
      transform 0.45s cubic-bezier(0.2, 0.7, 0.2, 1);
  }

  .anomaly-moving:not(.anomaly-framed) .anomaly-frame {
    opacity: 0;
    transform: scale(1.06);
    transition-duration: 0.12s;
  }
}

@keyframes anomaly-push {
  from {
    transform: scale(1.22);
  }
}
</style>
