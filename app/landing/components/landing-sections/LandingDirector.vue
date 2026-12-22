<script setup lang="ts">
import { useActiveInterval } from '../../composables/useActiveInterval';
import { DIRECTOR_AWAY, DIRECTOR_INTERVAL_MS, DIRECTOR_STEPS } from '../../constants/director';
import { advanceDirector, cameraOnAir, DIRECTOR_START, pickCamera } from '../../utils/director.utils';
import { besideColumn } from '../../utils/stars.utils';
import LandingBrackets from '../landing-brackets/LandingBrackets.vue';
import LandingContainer from '../landing-container/LandingContainer.vue';
import LandingDetails from '../landing-details/LandingDetails.vue';
import LandingGlitch from '../landing-glitch/LandingGlitch.vue';
import LandingPoints from '../landing-points/LandingPoints.vue';
import LandingStars from '../landing-stars/LandingStars.vue';

const { t, locale } = useI18n();

const STARS = { seed: 6, count: 30, width: 1440, height: 1100, avoid: besideColumn };
const CAMERAS = ['camera1', 'camera2', 'camera3', 'camera4', 'camera5'] as const;
const POINTS = ['why', 'bad', 'control'] as const;
const DETAILS = ['signals', 'score', 'tempo', 'weights', 'plan', 'faces', 'stop', 'needs'] as const;

const root = useTemplateRef<HTMLElement>('root');
const state = ref(DIRECTOR_START);
const { running } = useActiveInterval(
  root,
  () => {
    state.value = advanceDirector(state.value);
  },
  DIRECTOR_INTERVAL_MS,
);

const onAir = computed(() => cameraOnAir(state.value));

/* Only the shot on the air plays, and only where there is room for it; elsewhere its first frame stands. */
const shots = useTemplateRef<HTMLVideoElement[]>('shots');
const isWide = useMediaQuery('(min-width: 1024px)');
watch(
  () => (running.value && isWide.value ? onAir.value : -1),
  (playing) => {
    shots.value?.forEach((shot, index) => {
      // A refused start leaves the first frame, which is all the page needs.
      if (index === playing) shot.play()?.catch(() => {});
      else shot.pause();
    });
  },
  { flush: 'post' },
);
const score = computed(
  () => new Intl.NumberFormat(locale.value, { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
);
const cameras = computed(() =>
  CAMERAS.map((id, index) => {
    const value = DIRECTOR_STEPS[state.value.step]!.scores[index]!;
    return {
      id,
      name: t(`landing.director.cameras.${id}`),
      score: score.value.format(value / 100),
      width: `${value}%`,
      isOn: index === onAir.value,
      shot: `/landing/shot-${index + 1}`,
      away: DIRECTOR_AWAY[index],
    };
  }),
);
const reason = computed(() =>
  state.value.manual === null
    ? t(`landing.director.reasons.${DIRECTOR_STEPS[state.value.step]!.reason}`)
    : t('landing.director.reasons.manual'),
);

const points = computed(() =>
  POINTS.map((id) => ({
    title: t(`landing.director.points.${id}.title`),
    text: t(`landing.director.points.${id}.text`),
  })),
);
const rows = computed(() =>
  DETAILS.map((id) => ({
    term: t(`landing.director.details.${id}.term`),
    value: t(`landing.director.details.${id}.value`),
  })),
);
</script>

<template>
  <section
    id="realizator"
    ref="root"
    class="border-line relative overflow-hidden border-t"
    aria-labelledby="realizator-title"
  >
    <LandingStars :field="STARS" />
    <LandingContainer class="relative flex flex-col gap-landing-wide py-landing-deep lg:py-landing-block">
      <div class="gap-y-xxx-huge flex flex-wrap items-center gap-x-landing-wide">
        <div class="gap-xx-lg flex min-w-0 flex-[1_1_34rem] flex-col">
          <h2
            id="realizator-title"
            class="text-on-surface text-balance text-landing-heading-director"
          >
            {{ t('landing.director.title') }}
          </h2>
          <p class="text-on-surface-dim text-pretty text-landing-lead">{{ t('landing.director.lead') }}</p>
          <div class="gap-xxx-sm pt-xxx-sm flex flex-col">
            <button
              v-for="(camera, index) in cameras"
              :key="camera.id"
              type="button"
              class="gap-xx-sm px-md py-xx-sm bg-surface text-body-md text-on-surface flex min-h-[6.4rem] w-full flex-col justify-center border text-left"
              :class="camera.isOn ? 'border-accent' : 'border-line'"
              :aria-pressed="camera.isOn"
              @click="state = pickCamera(state, index)"
            >
              <span class="gap-md flex justify-between">
                <span>{{ camera.name }}</span>
                <span
                  class="tabular-nums"
                  :class="camera.isOn ? 'text-accent' : 'text-landing-muted'"
                  >{{ camera.score }}</span
                >
              </span>
              <span
                class="h-x-tiny bg-line block"
                aria-hidden="true"
              >
                <span
                  class="h-x-tiny duration-medium block transition-[width]"
                  :class="camera.isOn ? 'bg-accent' : 'bg-landing-muted'"
                  :style="{ width: camera.width }"
                />
              </span>
            </button>
          </div>
          <p
            class="text-body-md text-on-surface-dim min-h-[4.8rem]"
            aria-live="polite"
          >
            {{ reason }}
          </p>
        </div>
        <div class="relative aspect-[760/660] min-w-0 flex-[999_1_64rem] max-lg:basis-full">
          <div class="landing-hover absolute bottom-0 left-[-4%] aspect-[3/4] w-[46%]">
            <LandingGlitch
              base="/landing/plant.webp"
              over="/landing/plant-hologram.webp"
              :alt="t('landing.director.plantAlt')"
            />
          </div>
          <svg
            class="pointer-events-none absolute inset-0 size-full"
            aria-hidden="true"
            viewBox="0 0 760 660"
          >
            <path
              class="landing-beam stroke-accent fill-none opacity-50"
              d="M146 268L196 0M146 268L196 90M146 268L196 180M146 268L196 317M146 268L760 317M146 268L480 317"
            />
          </svg>
          <div class="absolute left-[25.8%] top-0 aspect-video w-[74.2%]">
            <div class="absolute inset-0 overflow-hidden bg-landing-holo opacity-[0.94]">
              <div
                v-for="camera in cameras"
                :key="camera.id"
                class="landing-shot absolute inset-0"
                :class="camera.isOn ? 'opacity-100' : 'opacity-0 blur-[14px] brightness-[1.9]'"
                :style="{ transform: camera.isOn ? 'none' : camera.away }"
                :aria-hidden="!camera.isOn"
              >
                <video
                  ref="shots"
                  class="size-full object-cover"
                  :src="`${camera.shot}.mp4`"
                  :poster="`${camera.shot}-still.webp`"
                  width="720"
                  height="404"
                  :aria-label="t('landing.director.shotAlt', { camera: camera.name })"
                  muted
                  loop
                  playsinline
                  preload="none"
                />
              </div>
              <div
                class="landing-scanlines absolute inset-0"
                aria-hidden="true"
              />
              <div
                class="bottom-md left-md px-xx-sm py-tiny sm:bottom-x-lg sm:left-x-lg bg-surface text-accent absolute font-mono text-landing-label uppercase"
              >
                {{ t('landing.director.onAir', { number: onAir + 1 }) }}
              </div>
              <div
                class="bottom-md right-md px-xx-sm py-tiny sm:bottom-x-lg sm:right-x-lg bg-surface text-on-surface-dim absolute font-mono text-landing-label uppercase"
              >
                {{ t('landing.common.simulation') }}
              </div>
            </div>
            <LandingBrackets size="large" />
          </div>
        </div>
      </div>
      <LandingPoints :points="points" />
      <LandingDetails :rows="rows" />
    </LandingContainer>
  </section>
</template>
