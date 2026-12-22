<script setup lang="ts">
import { useActiveInterval } from '../../composables/useActiveInterval';
import { formatClock } from '../../utils/clock.utils';
import LandingBrackets from '../landing-brackets/LandingBrackets.vue';
import LandingLabel from '../landing-label/LandingLabel.vue';
import LandingSection from '../landing-section/LandingSection.vue';
import LandingToggle from '../landing-toggle/LandingToggle.vue';

const { t } = useI18n();

const PARTS = ['tab', 'camera', 'microphone', 'web'] as const;
/* The stream of the picture has been on air for a while already. */
const START_SECONDS = 5057;

const works = ref([true, true, true, true]);
const last = ref<number | null>(null);

const root = useTemplateRef<HTMLElement>('root');
const seconds = ref(START_SECONDS);
let since = 0;
onMounted(() => {
  since = Date.now();
});
/* Counted from the clock of the computer: the stream goes on while the picture is off the screen. */
useActiveInterval(
  root,
  () => {
    seconds.value = START_SECONDS + Math.floor((Date.now() - since) / 1000);
  },
  1000,
  { isInformation: true },
);

const toggle = (index: number) => {
  works.value = works.value.map((value, position) => (position === index ? !value : value));
  last.value = index;
};

const description = computed(() => {
  if (last.value === null) return t('landing.outage.initial');
  const state = works.value[last.value] ? 'on' : 'off';
  return t(`landing.outage.items.${PARTS[last.value]!}.${state}`);
});
const studio = computed(() => works.value[0]!);
const camera = computed(() => works.value[1]!);
const web = computed(() => works.value[3]!);
</script>

<template>
  <LandingSection
    id="awarie"
    :title="t('landing.outage.title')"
    :lead="t('landing.outage.lead')"
  >
    <div
      ref="root"
      class="gap-xxx-huge flex flex-wrap items-stretch"
    >
      <div class="gap-x-sm flex min-w-0 flex-[1_1_30rem] flex-col">
        <LandingToggle
          v-for="(part, index) in PARTS"
          :key="part"
          :label="t(`landing.outage.items.${part}.name`)"
          :state="works[index] ? t('landing.outage.works') : t('landing.outage.off')"
          :pressed="works[index]!"
          @toggle="toggle(index)"
        />
        <p
          class="mt-x-sm text-body-md text-on-surface-dim min-h-[7.2rem]"
          aria-live="polite"
        >
          {{ description }}
        </p>
      </div>
      <div class="border-line relative min-w-0 flex-[999_1_64rem] border max-lg:basis-full">
        <LandingBrackets />
        <div class="gap-md px-xx-lg py-sm border-line flex justify-between border-b">
          <LandingLabel tone="accent">{{ t('landing.outage.onAir') }}</LandingLabel>
          <LandingLabel
            class="tabular-nums"
            tone="bright"
            >{{ formatClock(seconds) }}</LandingLabel
          >
        </div>
        <div class="relative aspect-video overflow-hidden">
          <img
            class="absolute inset-0 size-full object-cover object-top"
            src="/landing/program.webp"
            width="1600"
            height="900"
            :alt="t('landing.outage.programAlt')"
            loading="lazy"
            decoding="async"
          />
          <div
            class="bottom-xxx-sm right-xxx-sm sm:bottom-xx-lg sm:right-xx-lg border-on-surface duration-medium absolute aspect-[16/10] w-[28%] overflow-hidden border transition-opacity"
            :class="camera ? 'opacity-100' : 'opacity-0'"
            :aria-hidden="!camera"
          >
            <img
              class="absolute right-[-40%] top-[-28%] w-[230%] max-w-none"
              src="/landing/guest.webp"
              width="960"
              height="540"
              :alt="t('landing.outage.cameraAlt')"
              loading="lazy"
              decoding="async"
            />
          </div>
          <div
            class="bottom-xxx-sm left-xxx-sm px-x-sm py-tiny sm:bottom-xx-lg sm:left-xx-lg sm:px-x-lg sm:py-x-sm border-accent bg-surface text-body-x-sm duration-medium absolute border-l-2 transition-opacity sm:text-landing-subtitle"
            :class="web ? 'opacity-100' : 'opacity-0'"
            :aria-hidden="!web"
          >
            {{ t('landing.outage.banner') }}
          </div>
        </div>
        <div class="gap-x-xxxx-lg gap-y-xxx-sm px-xx-lg py-sm border-line flex flex-wrap justify-between border-t">
          <LandingLabel tone="accent">{{ t('landing.outage.broadcasting') }}</LandingLabel>
          <LandingLabel>{{ studio ? t('landing.outage.connected') : t('landing.outage.closed') }}</LandingLabel>
          <LandingLabel>{{ t('landing.common.simulation') }}</LandingLabel>
        </div>
      </div>
    </div>
  </LandingSection>
</template>
