<script setup lang="ts">
import { useActiveInterval } from '../../composables/useActiveInterval';
import {
  COMMANDER_CHANNELS,
  COMMANDER_INTERVAL_MS,
  COMMANDER_LEVELS,
  COMMANDER_SCENES,
  COMMANDER_START_SCENE,
  COMMANDER_SWITCHES,
} from '../../constants/commander';
import { applyStep, type DeskEvent, pressKey, setLevel } from '../../utils/commander.utils';
import { besideColumn } from '../../utils/stars.utils';
import LandingBrackets from '../landing-brackets/LandingBrackets.vue';
import { landingButtonVariants } from '../landing-button';
import LandingCommanderModel from '../landing-commander-model/LandingCommanderModel.vue';
import LandingContainer from '../landing-container/LandingContainer.vue';
import LandingDetails from '../landing-details/LandingDetails.vue';
import LandingLabel from '../landing-label/LandingLabel.vue';
import LandingStars from '../landing-stars/LandingStars.vue';

const { t } = useI18n();
const localePath = useLocalePath();

const STARS = { seed: 4, count: 26, width: 1440, height: 860, avoid: besideColumn };
const MODULES = ['core', 'strip', 'deck'] as const;
const DETAILS = ['set', 'width', 'faders', 'screen', 'keys', 'ports'] as const;

const levels = ref([...COMMANDER_LEVELS]);
const desk = ref({ scene: COMMANDER_START_SCENE, switches: COMMANDER_SWITCHES.map(() => false) });
const event = ref<DeskEvent>({ kind: 'scene', index: COMMANDER_START_SCENE });

/* The desk plays by itself until the visitor touches it. */
const untouched = ref(true);
let step = 0;
const root = useTemplateRef<HTMLElement>('root');
const { running } = useActiveInterval(
  root,
  () => {
    levels.value = applyStep(levels.value, step++);
  },
  COMMANDER_INTERVAL_MS,
  { enabled: untouched },
);

const move = (index: number, value: number) => {
  untouched.value = false;
  levels.value = setLevel(levels.value, index, value);
};
const press = (key: number) => {
  untouched.value = false;
  const result = pressKey(desk.value, key);
  desk.value = result.desk;
  event.value = result.event;
};

const scenes = computed(() => COMMANDER_SCENES.map((id) => t(`landing.commander.scenes.${id}`)));
const channels = computed(() => COMMANDER_CHANNELS.map((id) => t(`landing.commander.channels.${id}`)));
const labels = computed(() => ({
  keys: [...COMMANDER_SCENES, ...COMMANDER_SWITCHES].map((id) => t(`landing.commander.keys.${id}`)),
  // Not the same names as in the mixer below the picture: a screen reader meets both
  faders: channels.value.map((channel) => `${channel}, Commander`),
  scenes: scenes.value,
  manual: t('landing.commander.manual'),
  hint: t('landing.commander.hint'),
  turn: t('landing.commander.turn'),
}));
const readout = computed(() => {
  const last = event.value;
  if (last.kind === 'scene') return t('landing.commander.onAir', { scene: scenes.value[last.index]! });
  return t(`landing.commander.switches.${COMMANDER_SWITCHES[last.index]!}.${last.on ? 'on' : 'off'}`);
});
const rows = computed(() =>
  DETAILS.map((id) => ({
    term: t(`landing.commander.details.${id}.term`),
    value: t(`landing.commander.details.${id}.value`),
  })),
);
</script>

<template>
  <section
    id="commander"
    class="border-line relative border-t"
    aria-labelledby="commander-title"
  >
    <LandingStars :field="STARS" />
    <!-- Only where nothing moves: elsewhere LandingSky has an asteroid that flies. -->
    <img
      class="landing-sky-still pointer-events-none absolute left-[calc(50%+33rem)] top-[-11.8rem] z-10 hidden w-[23rem] lg:block"
      src="/landing/asteroid.webp"
      width="460"
      height="460"
      alt=""
      loading="lazy"
      decoding="async"
    />
    <!-- Above the things that fly over the page (LandingSky): the asteroid passes behind the desk and its texts. -->
    <LandingContainer
      class="gap-xxx-huge lg:pt-key relative z-10 flex flex-wrap items-center py-landing-deep lg:pb-landing-block"
    >
      <div class="gap-xx-lg flex min-w-0 flex-[1_1_32rem] flex-col items-start">
        <LandingLabel tone="warning">{{ t('landing.common.comingSoon') }}</LandingLabel>
        <h2
          id="commander-title"
          class="text-on-surface text-balance text-landing-heading-commander"
        >
          {{ t('landing.commander.title') }}
        </h2>
        <p class="text-on-surface-dim text-pretty text-landing-lead">{{ t('landing.commander.text') }}</p>
        <div class="self-stretch">
          <div
            v-for="module in MODULES"
            :key="module"
            class="gap-md py-x-sm border-line text-body-md flex border-t"
          >
            <h3 class="text-on-surface shrink-0 basis-[7.2rem]">{{ t(`landing.commander.modules.${module}.name`) }}</h3>
            <p class="text-on-surface-dim">{{ t(`landing.commander.modules.${module}.text`) }}</p>
          </div>
        </div>
        <!-- Prefetched on pointer or focus only: the Commander page brings GSAP, which this page loads on demand. -->
        <NuxtLink
          :to="localePath('/commander')"
          prefetch-on="interaction"
          :class="landingButtonVariants({ variant: 'secondary' })"
        >
          {{ t('landing.commander.link') }}
        </NuxtLink>
      </div>
      <div
        ref="root"
        class="border-line bg-surface relative min-w-0 flex-[999_1_64rem] border max-lg:basis-full"
      >
        <LandingBrackets />
        <div class="relative aspect-[1080/590] w-full overflow-hidden">
          <LandingCommanderModel
            :levels="levels"
            :scene="desk.scene"
            :toggles="desk.switches"
            :moving="running"
            :labels="labels"
            :alt="t('landing.commander.alt')"
            @level="move"
            @key="press"
          />
        </div>
        <div class="gap-x-sm px-xx-lg pb-x-sm pt-x-lg border-line flex flex-col border-t">
          <div class="gap-x-xx-lg gap-y-tiny flex flex-wrap justify-between">
            <LandingLabel>{{ t('landing.commander.mixer') }}</LandingLabel>
            <LandingLabel
              as="p"
              tone="accent"
              aria-live="polite"
              >{{ readout }}</LandingLabel
            >
          </div>
          <div class="gap-x-xxxx-lg gap-y-xxx-sm flex flex-wrap">
            <label
              v-for="(channel, index) in channels"
              :key="index"
              class="text-body-md text-on-surface-dim flex min-w-0 flex-[1_1_15rem] flex-col"
            >
              <span class="gap-xxx-sm flex justify-between">
                <span>{{ channel }}</span>
                <span class="text-on-surface tabular-nums">{{ levels[index] }}</span>
              </span>
              <input
                type="range"
                class="h-xx-huge accent-accent w-full cursor-pointer"
                min="0"
                max="100"
                step="1"
                :value="levels[index]"
                @input="move(index, Number(($event.target as HTMLInputElement).value))"
              />
            </label>
          </div>
        </div>
      </div>
      <div class="basis-full">
        <LandingDetails :rows="rows" />
      </div>
    </LandingContainer>
  </section>
</template>
