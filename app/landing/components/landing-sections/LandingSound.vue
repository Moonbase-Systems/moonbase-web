<script setup lang="ts">
import { type SoundEffects, waveformPath } from '../../utils/waveform.utils';
import LandingBrackets from '../landing-brackets/LandingBrackets.vue';
import LandingDetails from '../landing-details/LandingDetails.vue';
import LandingLabel from '../landing-label/LandingLabel.vue';
import LandingSection from '../landing-section/LandingSection.vue';
import LandingToggle from '../landing-toggle/LandingToggle.vue';

const { t } = useI18n();

const EFFECTS = ['gate', 'equalizer', 'compressor', 'limiter'] as const;
const DETAILS = ['channel', 'equalizer', 'compressor', 'gate', 'limiter', 'sounds', 'microphone', 'match'] as const;
const BEFORE = waveformPath([false, false, false, false]);

const on = ref<boolean[]>([true, true, false, false]);
const last = ref<number | null>(null);
const after = computed(() => waveformPath(on.value as unknown as SoundEffects));

const toggle = (index: number) => {
  on.value = on.value.map((value, position) => (position === index ? !value : value));
  last.value = index;
};

const description = computed(() => {
  if (last.value === null) return t('landing.sound.initial');
  const state = on.value[last.value] ? 'on' : 'off';
  return t(`landing.sound.effects.${EFFECTS[last.value]!}.${state}`);
});
const rows = computed(() =>
  DETAILS.map((id) => ({
    term: t(`landing.sound.details.${id}.term`),
    value: t(`landing.sound.details.${id}.value`),
  })),
);
</script>

<template>
  <LandingSection
    id="dzwiek"
    :title="t('landing.sound.title')"
    :lead="t('landing.sound.lead')"
  >
    <div class="gap-xxx-huge flex flex-wrap items-stretch">
      <div class="gap-x-sm flex min-w-0 flex-[1_1_30rem] flex-col">
        <LandingToggle
          v-for="(effect, index) in EFFECTS"
          :key="effect"
          :label="t(`landing.sound.effects.${effect}.name`)"
          :state="on[index] ? t('landing.sound.on') : t('landing.sound.off')"
          :pressed="on[index]!"
          @toggle="toggle(index)"
        />
        <p
          class="mt-x-sm text-body-md text-on-surface-dim min-h-[7.2rem]"
          aria-live="polite"
        >
          {{ description }}
        </p>
      </div>
      <div class="border-line relative flex min-w-0 flex-[999_1_64rem] flex-col border max-lg:basis-full">
        <LandingBrackets />
        <svg
          class="block min-h-[30rem] w-full flex-1"
          role="img"
          :aria-label="t('landing.sound.waveAlt')"
          viewBox="0 0 760 300"
          preserveAspectRatio="none"
        >
          <path
            class="stroke-line fill-none"
            d="M0 150H760"
          />
          <path
            class="fill-none stroke-landing-wave stroke-[3]"
            :d="BEFORE"
          />
          <path
            class="stroke-accent fill-none stroke-[3]"
            :d="after"
          />
        </svg>
        <div class="gap-x-xxxx-lg gap-y-xxx-sm px-xx-lg py-md border-line flex flex-wrap justify-between border-t">
          <LandingLabel>{{ t('landing.sound.before') }}</LandingLabel>
          <LandingLabel tone="accent">{{ t('landing.sound.after') }}</LandingLabel>
          <LandingLabel>{{ t('landing.sound.sample') }}</LandingLabel>
        </div>
      </div>
    </div>
    <LandingDetails :rows="rows" />
  </LandingSection>
</template>
