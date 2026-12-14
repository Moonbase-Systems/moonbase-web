<script setup lang="ts">
import { gsap } from 'gsap';

import { getMediaSequence, getMediaSequenceStill } from '~/composables/useMedia';
import { frameStages, loadInBatches, nearestFrame } from '~/utils/frames';

defineProps<{ alt: string }>();

/** The first stage loads with the page, the others once the visitor scrolls. */
const STAGE_STEPS = [8, 4, 1];
const PARALLEL_LOADS = 6;
/** On small screens the picture is not pinned and scrolls past quickly, so it turns by a quarter only. */
const UNPINNED_SHARE = 0.25;
/** Keep in step with the `xl:landscape:` classes below. */
const PINNED = '(min-width: 1280px) and (orientation: landscape)';

const track = useTemplateRef<HTMLElement>('track');
const canvas = useTemplateRef<HTMLCanvasElement>('canvas');
const drawn = ref(false);

const still = getMediaSequenceStill('turntable', 0);

let media: gsap.MatchMedia | undefined;

function start(pinned: boolean, ScrollTrigger: typeof import('gsap/ScrollTrigger').ScrollTrigger) {
  const element = canvas.value;
  const context = element?.getContext('2d');

  if (!element || !context || !track.value) {
    return;
  }

  const sequence = getMediaSequence('turntable', element.clientWidth * Math.min(window.devicePixelRatio, 2));
  const count = pinned ? sequence.frames : Math.round(sequence.frames * UNPINNED_SHARE);
  const images = new Map<number, HTMLImageElement>();
  const controller = new AbortController();
  let target = 0;
  let shown: number | undefined;
  let refining = false;

  element.width = sequence.width;
  element.height = sequence.height;

  const draw = () => {
    const index = nearestFrame(target, count, (candidate) => images.has(candidate));
    const image = index === undefined ? undefined : images.get(index);

    if (image && index !== shown) {
      context.drawImage(image, 0, 0);
      shown = index;
      drawn.value = true;
    }
  };

  const load = (index: number) =>
    new Promise<void>((resolve) => {
      const image = new Image();

      image.onload = () => {
        images.set(index, image);
        draw();
        resolve();
      };
      // The nearest loaded frame stands in for a missing one
      image.onerror = () => resolve();
      image.src = sequence.frameUrl(index);
    });

  const [first = [], ...others] = frameStages(count, STAGE_STEPS);
  const loadStage = (frames: readonly number[]) => loadInBatches(frames, PARALLEL_LOADS, load, controller.signal);
  const firstStage = loadStage(first);

  const refine = async () => {
    refining = true;
    await firstStage;

    for (const frames of others) {
      await loadStage(frames);
    }
  };

  const trigger = ScrollTrigger.create({
    trigger: track.value,
    start: pinned ? 'top top' : 'clamp(top bottom)',
    end: pinned ? 'bottom bottom' : 'bottom top',
    onUpdate: ({ progress }) => {
      target = Math.round(progress * (count - 1));
      draw();

      // A visitor who never scrolls does not pay for the full set
      if (!refining) {
        void refine();
      }
    },
  });

  return () => {
    controller.abort();
    trigger.kill();
    drawn.value = false;
  };
}

onMounted(async () => {
  const { ScrollTrigger } = await import('gsap/ScrollTrigger');

  if (!track.value) {
    return;
  }

  gsap.registerPlugin(ScrollTrigger);
  media = gsap.matchMedia();
  media.add({ motion: '(prefers-reduced-motion: no-preference)', pinned: PINNED }, ({ conditions }) => {
    if (conditions?.motion) {
      return start(Boolean(conditions.pinned), ScrollTrigger);
    }
  });
});

onBeforeUnmount(() => media?.revert());
</script>

<template>
  <div
    ref="track"
    class="motion-safe:xl:landscape:h-[300svh]"
  >
    <div class="relative aspect-video w-full overflow-hidden xl:landscape:sticky xl:landscape:top-0 xl:landscape:h-svh">
      <img
        :src="still.src"
        :srcset="still.srcset"
        sizes="100vw"
        :alt="alt"
        class="size-full object-cover"
        fetchpriority="high"
      />
      <canvas
        ref="canvas"
        :class="['absolute inset-0 size-full object-cover', { invisible: !drawn }]"
        aria-hidden="true"
      />
    </div>
  </div>
</template>
