<script setup lang="ts">
import { useScrollScene } from '../../composables/useScrollScene';
import { LANDING_MEDIA } from '../../constants/media';
import { MOTION_QUERIES } from '../../constants/motion';
import { createVideoScrubber, type FilmDriver } from '../../media/film-scrubber';
import type { LandingMediaSource } from '../../models/landing-media.domain';
import type { MotionMode } from '../../models/motion.domain';
import type { LandingMediaPosition, LandingMediaProps } from '.';

const props = withDefaults(defineProps<LandingMediaProps>(), { position: 'center', positionLg: undefined });

const POSITION: Record<LandingMediaPosition, string> = {
  center: 'object-center',
  top: 'object-top',
  bottom: 'object-bottom',
};
const POSITION_LG: Record<LandingMediaPosition, string> = {
  center: 'lg:object-center',
  top: 'lg:object-top',
  bottom: 'lg:object-bottom',
};

/* Shares of the film that have to be on screen for the loop and for the single play of a phone. */
const LOOP_VISIBLE = 0.1;
const ONCE_VISIBLE = 0.4;

/* Which film a media has never changes for one instance: only the callers' text does. */
const source: LandingMediaSource = LANDING_MEDIA[props.media];
const film = source.film;
const positionClass = [POSITION[props.position], props.positionLg ? POSITION_LG[props.positionLg] : ''];

const root = useTemplateRef<HTMLElement>('root');
const video = useTemplateRef<HTMLVideoElement>('video');
const hasFrame = ref(false);

let mode: MotionMode | null = null;
let attached: MotionMode | null = null;
let driver: FilmDriver | null = null;
let near = false;
let ratio = 0;
let armed = true;
let progress = 0;
let cleanup: (() => void) | null = null;

const detach = () => {
  driver?.dispose();
  driver = null;
  const element = video.value;
  if (!attached || !element) return;

  element.pause();
  element.removeAttribute('src');
  element.load();
  attached = null;
  armed = true;
  hasFrame.value = false;
};

const attach = (element: HTMLVideoElement, next: MotionMode) => {
  if (!film) return;
  /* Vue may leave the attribute out, and a browser plays only a muted film on its own. */
  element.muted = true;
  element.loop = film.mode === 'loop';
  element.preload = 'auto';
  element.src = film[next];
  attached = next;

  if (film.mode === 'scrub' && next === 'desktop') {
    driver = createVideoScrubber(element, film);
    driver.seek(progress);
  }
};

/* A refusal to play (power saving) leaves the poster or the current frame: nothing to report. */
const play = (element: HTMLVideoElement) => void element.play().catch(() => undefined);

const update = () => {
  if (attached && attached !== mode) detach();
  const element = video.value;
  if (!element || !mode) return;
  if (!attached && near) attach(element, mode);
  if (!attached || driver) return;

  if (film?.mode === 'loop') {
    if (ratio >= LOOP_VISIBLE) play(element);
    else element.pause();
  } else if (ratio === 0) {
    /* Gone from the screen: back to the start while nobody sees the jump. */
    element.pause();
    if (element.currentTime > 0) element.currentTime = 0;
    armed = true;
  } else if (armed && ratio >= ONCE_VISIBLE) {
    armed = false;
    play(element);
  }
};

/* The first frame that is safe to show: a scrubbed film waits for the frame of the scroll position. */
const onLoadedData = () => {
  if (!driver) hasFrame.value = true;
};
const onSeeked = () => {
  if (driver) hasFrame.value = true;
};

if (film?.mode === 'scrub') {
  const follow = (value: number) => {
    progress = value;
    driver?.seek(value);
  };

  useScrollScene(root, {
    desktop: ({ ScrollTrigger, root: trigger }) => {
      ScrollTrigger.create({
        trigger,
        start: 'top bottom',
        end: 'bottom top',
        onUpdate: (self) => follow(self.progress),
        onRefresh: (self) => follow(self.progress),
      });
    },
  });
}

onMounted(() => {
  const element = root.value;
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (!film || !element || connection?.saveData) return;

  const desktop = window.matchMedia(MOTION_QUERIES.desktop);
  const mobile = window.matchMedia(MOTION_QUERIES.mobile);
  const readMode = () => {
    if (desktop.matches) mode = 'desktop';
    else mode = mobile.matches ? 'mobile' : null;
    update();
  };

  /* The file is fetched one window ahead of the film, not with the page. */
  const approach = new IntersectionObserver(
    (entries) => {
      near = entries.at(-1)?.isIntersecting ?? near;
      update();
    },
    { rootMargin: '100% 0px' },
  );
  const visibility = new IntersectionObserver(
    (entries) => {
      const entry = entries.at(-1);
      if (!entry) return;
      ratio = entry.isIntersecting ? entry.intersectionRatio : 0;
      update();
    },
    { threshold: [0, LOOP_VISIBLE, ONCE_VISIBLE] },
  );

  desktop.addEventListener('change', readMode);
  mobile.addEventListener('change', readMode);
  readMode();
  approach.observe(element);
  visibility.observe(element);

  cleanup = () => {
    approach.disconnect();
    visibility.disconnect();
    desktop.removeEventListener('change', readMode);
    mobile.removeEventListener('change', readMode);
  };
});

onBeforeUnmount(() => {
  cleanup?.();
  detach();
});
</script>

<template>
  <div
    ref="root"
    class="overflow-hidden"
  >
    <!--
      Size and position come from the caller, so the inner box holds the poster and the film. The template keeps one
      root node, without even a comment beside it: the finale scales that element.
    -->
    <div class="relative size-full">
      <picture class="block size-full">
        <source
          media="(min-width: 1024px)"
          :srcset="source.poster.desktop.src"
          :width="source.poster.desktop.width"
          :height="source.poster.desktop.height"
        />
        <img
          :src="source.poster.mobile.src"
          :width="source.poster.mobile.width"
          :height="source.poster.mobile.height"
          :alt="props.alt"
          loading="lazy"
          decoding="async"
          class="block size-full object-cover"
          :class="positionClass"
        />
      </picture>
      <video
        v-if="film"
        ref="video"
        muted
        playsinline
        preload="none"
        aria-hidden="true"
        tabindex="-1"
        disablepictureinpicture
        class="absolute inset-0 size-full object-cover"
        :class="[positionClass, hasFrame ? '' : 'invisible']"
        @loadeddata="onLoadedData"
        @seeked="onSeeked"
      />
    </div>
  </div>
</template>
