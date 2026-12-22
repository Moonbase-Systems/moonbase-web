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
} from '../../motion/anomaly-film';
import LandingBrackets from '../landing-brackets/LandingBrackets.vue';
import LandingContainer from '../landing-container/LandingContainer.vue';
import LandingFilm from '../landing-film/LandingFilm.vue';
import type { LandingAnomalyProps } from '.';

const props = defineProps<LandingAnomalyProps>();

/** The loop of the front view, in seconds. */
const LEVITATION = 4;
/** A browser that was busy goes on from where it was instead of jumping. */
const LONGEST_STEP = 0.1;

const root = useTemplateRef<HTMLElement>('root');
const film = useTemplateRef<InstanceType<typeof LandingFilm>>('film');
const { isVisible } = usePresence(root);

/* Until the scene moves, everything is there at once: the front view, the camera frame and both lines. */
const look = ref<Omit<ReturnType<typeof anomalyView>, 'share'>>();

let scroll: AnomalyScroll | null = null;
let place = 0;

const show = () => {
  if (!scroll) return;
  const { share, isFront, hasFrame, hasTitle, hasReply } = anomalyView(place, scroll);
  film.value?.seek(share);
  look.value = { isFront, hasFrame, hasTitle, hasReply };
};

/* What nobody sees is not played: the section is met in the state that belongs to its place on the page. */
const settle = () => {
  if (scroll) place = ANOMALY_PLACES[anomalyGoal(scroll)];
};

const { pause, resume } = useRafFn(
  ({ delta }) => {
    if (!scroll) return;
    place = advanceAnomaly(place, scroll, Math.min(delta / 1000, LONGEST_STEP));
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
  stops: [ANOMALY.rest],
  reach: 0.45,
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
      'anomaly-framed': look?.hasFrame,
      'anomaly-titled': look?.hasTitle,
      'anomaly-replied': look?.hasReply,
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
      <div class="anomaly-picture">
        <LandingFilm
          ref="film"
          film="anomaly"
          :alt="props.alt"
          :loop-seconds="LEVITATION"
        />
      </div>
      <div
        class="anomaly-frame inset-xx-lg pointer-events-none absolute hidden lg:block"
        aria-hidden="true"
      >
        <LandingBrackets size="large" />
      </div>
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
  .anomaly {
    height: 350svh;
  }

  .anomaly-stage {
    position: sticky;
    top: 0;
    height: 100svh;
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

  .anomaly-titled .anomaly-title {
    opacity: 1;
    transition: opacity 0.5s ease-out;
  }

  /* With the cut, not after it; on the way back both lines come with it */
  .anomaly-replied .anomaly-title,
  .anomaly-replied .anomaly-reply {
    opacity: 1;
    transition: none;
  }

  .anomaly-frame :deep(span) {
    transition:
      width 0.35s cubic-bezier(0.2, 0.7, 0.2, 1),
      height 0.35s cubic-bezier(0.2, 0.7, 0.2, 1),
      opacity 0.12s linear;
  }

  .anomaly-moving:not(.anomaly-framed) .anomaly-frame :deep(span) {
    width: 0;
    height: 0;
    opacity: 0;
    transition-duration: 0.16s;
  }
}
</style>
