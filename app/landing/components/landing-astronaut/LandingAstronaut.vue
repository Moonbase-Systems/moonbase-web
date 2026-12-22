<script setup lang="ts">
import { useMediaQuery } from '@vueuse/core';

import { useGlitches } from '../../composables/useGlitches';
import { usePresence } from '../../composables/usePresence';
import { useScrollScene } from '../../composables/useScrollScene';
import { LANDING_FILMS } from '../../constants/media';
import { MOTION_QUERY } from '../../constants/motion';
import { filmLoader } from '../../media/film-loader';
import { createFilmPlayer, type FilmPlayer } from '../../media/film-player';
import { glitchClipPath } from '../../motion/glitch';
import { pickSize, shareToFrame } from '../../utils/film.utils';
import LandingBrackets from '../landing-brackets/LandingBrackets.vue';
import LandingContainer from '../landing-container/LandingContainer.vue';
import LandingFilm from '../landing-film/LandingFilm.vue';
import type { LandingAstronautProps } from '.';

const props = defineProps<LandingAstronautProps>();

const root = useTemplateRef<HTMLElement>('root');
const film = useTemplateRef<InstanceType<typeof LandingFilm>>('film');
const picture = useTemplateRef<HTMLElement>('picture');
const canvas = useTemplateRef<HTMLCanvasElement>('canvas');
const { isNear, isVisible } = usePresence(root);
const canMove = useMediaQuery(MOTION_QUERY, { ssrWidth: 0 });

/* From the first line of the section at the bottom of the window to its last one. */
useScrollScene(root, {
  start: 'top bottom',
  end: 'bottom bottom',
  length: 1,
  onMove: (time) => {
    film.value?.seek(time);
    picture.value?.style.setProperty('--pan', String(time));
  },
  onEnd: () => picture.value?.removeAttribute('style'),
});

/*
 * The hologram is a second film of the same moments, cut to the astronaut and transparent around the figure. It always
 * shows the moment of the picture below it, however many frames each of them has.
 */
const hologram = LANDING_FILMS.astronautHologram;
const [left, top, width, height] = hologram.box ?? [0, 0, 1, 1];
const size = hologram.sizes.at(-1) ?? { width: 1, height: 1 };
const place = {
  left: `${left * 100}%`,
  top: `${top * 100}%`,
  width: `${width * 100}%`,
  height: `${height * 100}%`,
};

const clip = ref<string>();
const isFilmShown = ref(false);
const hasHologram = ref(false);
let moment = 0;
let player: FilmPlayer | null = null;

const start = () => {
  if (player || !canvas.value || !picture.value) return;
  player = createFilmPlayer({
    canvas: canvas.value,
    film: hologram,
    size: pickSize(hologram.sizes, picture.value.clientWidth * width * window.devicePixelRatio),
    // After the frames of the picture itself
    distance: () => 1,
    sparse: false,
    transparent: true,
    onPicture: (shown) => {
      hasHologram.value = shown;
    },
  });
  player.setActive(isVisible.value);
  onFrame(moment);
  filmLoader.add(player.download);
};
const stop = () => {
  if (player) filmLoader.remove(player.download);
  player?.dispose();
  player = null;
  hasHologram.value = false;
  isFilmShown.value = false;
};
const onFrame = (share: number) => {
  moment = share;
  isFilmShown.value = true;
  player?.seek(shareToFrame(share, hologram.frames, hologram.span));
};
/* The still picture is another moment, so the hologram waits for the first frame of the film. */
watch([isNear, isFilmShown, canMove], () => {
  if (isNear.value && isFilmShown.value && canMove.value) start();
  else if (!canMove.value) stop();
});
watch(isVisible, (visible) => player?.setActive(visible));
onBeforeUnmount(stop);

useGlitches(
  () => hasHologram.value && isVisible.value,
  { area: [0.04, 0.04, 0.96, 0.96], aspect: size.width / size.height, cell: 0.07, clusters: 7 },
  (shapes) => {
    clip.value = shapes ? glitchClipPath(shapes) : undefined;
  },
);
</script>

<template>
  <section
    ref="root"
    class="astronaut border-line relative overflow-hidden border-t"
  >
    <div
      ref="picture"
      class="astronaut-picture"
    >
      <LandingFilm
        ref="film"
        film="astronaut"
        :alt="props.alt"
        @frame="onFrame"
      >
        <canvas
          ref="canvas"
          aria-hidden="true"
          class="absolute"
          :class="clip ? '' : 'invisible'"
          :style="{ ...place, clipPath: clip }"
        />
      </LandingFilm>
    </div>
    <div
      class="inset-xx-lg pointer-events-none absolute hidden lg:block"
      aria-hidden="true"
    >
      <LandingBrackets size="large" />
    </div>
    <LandingContainer class="relative flex h-full flex-col justify-center py-landing-wide">
      <slot />
    </LandingContainer>
  </section>
</template>

<style scoped>
.astronaut {
  min-height: clamp(56rem, 37vw, 72rem);
  container-type: inline-size;
}

.astronaut-picture {
  /* From the first to the last moment the picture moves up a little: 0 to 1 */
  --pan: 0.6;
  --width: max(100cqw, calc(clamp(56rem, 37vw, 72rem) * 16 / 9));

  position: absolute;
  top: 0;
  left: 50%;
  width: var(--width);

  /* What stands over the section below: the picture is as high as 9/16 of its width */
  transform: translate(-50%, calc((clamp(56rem, 37vw, 72rem) - var(--width) * 9 / 16) * (0.12 + var(--pan) * 0.4)));
}
</style>
