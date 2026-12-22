<script setup lang="ts">
import { useMediaQuery } from '@vueuse/core';

import { usePresence } from '../../composables/usePresence';
import { LANDING_FILMS, landingMediaUrl } from '../../constants/media';
import { LOOP_SECONDS, MOTION_QUERY } from '../../constants/motion';
import { filmLoader } from '../../media/film-loader';
import { createFilmPlayer, type FilmPlayer } from '../../media/film-player';
import { loopFrame, pickSize, shareToFrame } from '../../utils/film.utils';
import type { LandingFilmEmits, LandingFilmProps } from '.';

const props = withDefaults(defineProps<LandingFilmProps>(), { wait: 0, loopSeconds: LOOP_SECONDS });
const emit = defineEmits<LandingFilmEmits>();

/* A film never changes for one instance: only the texts of the caller do. */
const film = LANDING_FILMS[props.film];
const { width, height } = film.sizes.at(-1) ?? { width: 1920, height: 1080 };

const root = useTemplateRef<HTMLElement>('root');
const canvas = useTemplateRef<HTMLCanvasElement>('canvas');
const hasPicture = ref(false);
const { isNear, isVisible } = usePresence(root);
const canMove = useMediaQuery(MOTION_QUERY, { ssrWidth: 0 });

let player: FilmPlayer | null = null;
let share = 0;

/* Heights of the window from the film to the window. */
const distance = () => {
  if (!root.value) return Infinity;
  const { top, bottom } = root.value.getBoundingClientRect();
  return Math.max(top - window.innerHeight, -bottom, 0) / window.innerHeight + props.wait;
};

/* The part that repeats runs on its own clock while the scroll stands in it. */
const [loopStart, loopEnd] = film.loop ?? [Infinity, -Infinity];
let startedAt: number | null = null;
const { pause, resume } = useRafFn(
  ({ timestamp }) => {
    if (!film.loop) return;
    startedAt ??= timestamp;
    player?.seek(loopFrame((timestamp - startedAt) / 1000 / props.loopSeconds, film.loop), true);
  },
  { immediate: false },
);
const isLooping = ref(false);
watch([isLooping, isVisible], ([looping, visible]) => {
  startedAt = null;
  if (looping && visible) resume();
  else pause();
});
watch(isLooping, (looping) => emit('loop', looping));

const seek = (value: number) => {
  share = value;
  const frame = shareToFrame(share, film.frames, film.span);
  const wasLooping = isLooping.value;
  const isInLoop = canMove.value && frame >= loopStart && frame <= loopEnd;
  // The caller has a clock for the repeating part too
  if (props.loopSeconds === 0) {
    player?.seek(frame, isInLoop);
    return;
  }
  isLooping.value = isInLoop;
  // Into the repeating part at once, before its own clock starts: a cut must not come one picture late
  if (!isLooping.value || !wasLooping) player?.seek(frame, isLooping.value);
};

const start = () => {
  if (player || !canvas.value || !root.value) return;
  const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
  player = createFilmPlayer({
    canvas: canvas.value,
    film,
    size: pickSize(film.sizes, root.value.clientWidth * window.devicePixelRatio),
    distance,
    sparse: connection?.saveData ?? false,
    onPicture: (shown) => {
      hasPicture.value = shown;
    },
    onFrame: (moment) => emit('frame', moment),
  });
  seek(share);
  player.setActive(isVisible.value);
  filmLoader.add(player.download);
};

const stop = () => {
  if (player) filmLoader.remove(player.download);
  player?.dispose();
  player = null;
  isLooping.value = false;
  hasPicture.value = false;
};

/* Nothing is downloaded for a visitor who has not scrolled yet. */
const { y } = useWindowScroll();
const hasScrolled = ref(false);
watch(y, (value) => {
  if (value > 0) hasScrolled.value = true;
});

watch([isNear, canMove, hasScrolled], () => {
  if (isNear.value && canMove.value && hasScrolled.value) start();
  else if (!canMove.value) stop();
});
watch(isVisible, (visible) => player?.setActive(visible));
onBeforeUnmount(stop);

defineExpose({ seek });
</script>

<template>
  <!-- Always 16:9. The parent decides how large it is and where it stands. -->
  <div
    ref="root"
    class="relative aspect-video"
  >
    <img
      v-if="film.still"
      :src="landingMediaUrl(film.still)"
      :width="width"
      :height="height"
      :alt="props.alt"
      loading="lazy"
      decoding="async"
      class="block size-full object-cover"
    />
    <canvas
      ref="canvas"
      aria-hidden="true"
      class="absolute inset-0 size-full"
      :class="hasPicture ? '' : 'invisible'"
    />
    <slot />
  </div>
</template>
