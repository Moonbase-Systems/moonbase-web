<script setup lang="ts">
import { useGlitches } from '../../composables/useGlitches';
import { useModel } from '../../composables/useModel';
import { useScrollScene } from '../../composables/useScrollScene';
import { LANDING_FILMS } from '../../constants/media';
import { MOTION_QUERY } from '../../constants/motion';
import { ENGINE, engineAt } from '../../motion/engine';
import { frameToShare } from '../../utils/film.utils';
import LandingContainer from '../landing-container/LandingContainer.vue';
import LandingFilm from '../landing-film/LandingFilm.vue';
import type { LandingEngineProps } from '.';

const props = defineProps<LandingEngineProps>();

const root = useTemplateRef<HTMLElement>('root');
const stage = useTemplateRef<HTMLElement>('stage');
const picture = useTemplateRef<HTMLElement>('picture');
const text = useTemplateRef<HTMLElement>('text');
const hologram = useTemplateRef<HTMLElement>('hologram');
const film = useTemplateRef<InstanceType<typeof LandingFilm>>('film');

const { frames, loop, span } = LANDING_FILMS.engine;
const loopStart = frameToShare(loop?.[0] ?? frames - 1, frames, span);

let time = 0;
const move = () => {
  if (!stage.value || !picture.value || !text.value) return;
  const { clientWidth: width, clientHeight: height } = stage.value;
  const view = engineAt(time, loopStart, { width, height });
  film.value?.seek(view.film);
  picture.value.style.transform = `translate(${view.x}px, ${view.y}px) scale(${view.scale})`;
  picture.value.style.setProperty('--aside', String(view.aside));
  text.value.style.opacity = String(view.text);
  // Not in the way of the pointer before it can be seen; the keyboard still finds it
  text.value.style.pointerEvents = view.text < 0.5 ? 'none' : '';
};
const isMoving = ref(false);
useScrollScene(root, {
  start: 'top top',
  end: 'bottom bottom',
  length: ENGINE.length,
  stops: [ENGINE.length],
  reach: 0.6,
  onMove: (value) => {
    time = value;
    isMoving.value = true;
    move();
  },
  onEnd: () => {
    isMoving.value = false;
    picture.value?.removeAttribute('style');
    text.value?.removeAttribute('style');
  },
});
useResizeObserver(stage, () => {
  if (isMoving.value) move();
});

/* The camera of the hologram is the one of the repeating part, so it is right only there. */
const isLooping = ref(false);
const { scene, isVisible } = useModel(hologram, {
  query: MOTION_QUERY,
  load: async (options) => {
    const { createEngineScene } = await import('../../three/engine-scene');
    return createEngineScene(options);
  },
});
useGlitches(
  () => scene.value !== null && isLooping.value && isVisible.value,
  { area: [0.34, 0.04, 0.94, 0.86], aspect: 16 / 9, cell: 0.02, clusters: 9 },
  (shapes) => scene.value?.glitch(shapes),
);
</script>

<template>
  <div
    ref="root"
    class="engine relative"
  >
    <div
      ref="stage"
      class="engine-stage overflow-hidden"
    >
      <div
        ref="picture"
        class="engine-picture"
      >
        <LandingFilm
          ref="film"
          film="engine"
          :alt="props.alt"
          @loop="isLooping = $event"
        />
        <div
          ref="hologram"
          class="absolute inset-0"
        />
      </div>
      <LandingContainer class="engine-text">
        <div
          ref="text"
          class="focus-within:!opacity-100"
        >
          <slot />
        </div>
      </LandingContainer>
    </div>
  </div>
</template>

<style scoped>
.engine-text {
  position: relative;
  padding-block: 4.8rem;
}

@media (width >= 1024px) {
  .engine-stage {
    position: relative;
  }

  .engine-text {
    display: flex;
    flex-direction: column;
    justify-content: center;
    min-height: 56.8rem;
    padding-block: 7.2rem 5.6rem;
  }

  .engine-picture {
    --aside: 1;

    position: absolute;
    top: 0;
    left: calc(50% - 29rem);
    width: 101rem;
    mask-image:
      linear-gradient(to right, transparent, #000 calc(var(--aside) * 22%)),
      linear-gradient(to bottom, #000 calc(100% - var(--aside) * 22%), transparent);
    mask-composite: intersect;
  }
}

/* The same condition as MOTION_QUERY. */
@media (width >= 1024px) and (height >= 600px) and (prefers-reduced-motion: no-preference) and (scripting: enabled) {
  .engine {
    height: 200svh;
  }

  .engine-stage {
    position: sticky;
    top: 0;
    height: 100svh;
    container-type: size;
  }

  .engine-picture {
    --aside: 0;

    left: 0;
    width: max(100cqw, 177.78cqh);
    transform-origin: 0 0;
  }

  .engine-text {
    height: 100%;
    padding-block: 0;
  }

  /* A link to the section leads to its text, not into the nozzle */
  :global(section:has(> .engine)) {
    scroll-margin-top: -100svh;
  }
}
</style>
