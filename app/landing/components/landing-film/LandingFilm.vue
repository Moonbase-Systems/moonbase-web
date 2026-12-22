<script setup lang="ts">
import { CHAPTER_FILMS_KEY, JOURNEY_KEY } from '../../composables/useJourney';
import { LANDING_FILMS, landingMediaUrl } from '../../constants/media';
import { LOOP_SECONDS } from '../../constants/motion';
import { createFilmPlayer, type FilmPlayer } from '../../media/film-player';
import type { FilmHandle } from '../../models/journey.domain';
import { loopFrame, pickSize, shareToFrame } from '../../utils/film.utils';
import type { LandingFilmProps } from '.';

const props = withDefaults(defineProps<LandingFilmProps>(), { eager: false });

/* A film never changes for one instance: only the texts of the caller do. */
const id = props.film;
const film = LANDING_FILMS[id];
const hasMotion = film.frames > 1;
const { width, height } = film.sizes.at(-1) ?? { width: 1920, height: 1080 };

const picture = useTemplateRef<HTMLElement>('picture');
const canvas = useTemplateRef<HTMLCanvasElement>('canvas');
const hasPicture = ref(false);

const journey = inject(JOURNEY_KEY, null);
const films = inject(CHAPTER_FILMS_KEY, null);

let player: FilmPlayer | null = null;
let distance = Infinity;
let frame = 0;
let loopedSince: number | null = null;

const start = () => {
  const loader = journey?.loader.value;
  if (!canvas.value || !picture.value || !loader || player) return;

  const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
  player = createFilmPlayer({
    canvas: canvas.value,
    film,
    size: pickSize(film.sizes, picture.value.clientWidth * window.devicePixelRatio),
    distance: () => distance,
    sparse: connection?.saveData ?? false,
    onPicture: (shown) => {
      hasPicture.value = shown;
    },
  });
  player.seek(frame);
  loader.add(player.download);
};

const stop = () => {
  player?.dispose();
  player = null;
  hasPicture.value = false;
};

let handle: FilmHandle | null = null;

onMounted(() => {
  if (!picture.value) return;
  handle = {
    id,
    frames: film.frames,
    loop: film.loop && [film.loop[0] / (film.frames - 1), film.loop[1] / (film.frames - 1)],
    element: picture.value,
    span: null,
    seek: (share) => {
      frame = shareToFrame(share, film.frames);
      player?.seek(frame);
    },
    place: (value, onScreen, seconds) => {
      distance = value;
      player?.setActive(onScreen);
      if (!onScreen || !film.loop || frame < film.loop[0] || frame > film.loop[1]) {
        loopedSince = null;
        return;
      }
      // Starts at its first frame, so the scroll runs into it without a jump
      loopedSince ??= seconds;
      player?.seek(loopFrame((seconds - loopedSince) / LOOP_SECONDS, film.loop));
    },
  };
  films?.add(handle);
  if (hasMotion && journey) {
    watch(journey.isOn, (on) => (on ? start() : stop()), { immediate: true, flush: 'sync' });
  }
});

onBeforeUnmount(() => {
  if (handle) films?.delete(handle);
  stop();
});
</script>

<template>
  <div class="relative overflow-hidden journey:absolute journey:inset-0">
    <!-- Always 16:9, so what stands on the film keeps its place; the journey makes it cover the window. -->
    <div
      ref="picture"
      class="relative aspect-video w-full journey:absolute journey:left-1/2 journey:top-1/2 journey:-ml-[max(50vw,88.89svh)] journey:-mt-[max(28.125vw,50svh)] journey:w-[max(100vw,177.78svh)]"
    >
      <img
        :src="landingMediaUrl(film.still)"
        :width="width"
        :height="height"
        :alt="props.alt"
        :loading="props.eager ? 'eager' : 'lazy'"
        :fetchpriority="props.eager ? 'high' : undefined"
        decoding="async"
        class="block size-full object-cover"
      />
      <canvas
        v-if="hasMotion"
        ref="canvas"
        aria-hidden="true"
        class="absolute inset-0 hidden size-full journey:block"
        :class="hasPicture ? '' : 'invisible'"
      />
      <slot />
    </div>
  </div>
</template>
