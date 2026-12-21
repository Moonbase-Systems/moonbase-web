<script setup lang="ts">
import { useBridgeRelease } from '../../composables/useBridgeRelease';
import { useScrollScene } from '../../composables/useScrollScene';
import type { ScrollSceneSetup } from '../../models/motion.domain';
import { isPastRevealLine } from '../../motion/reveal';
import { formatMetric, metricProgress } from '../../utils/metric.utils';
import LandingContainer from '../landing-container/LandingContainer.vue';
import LandingLabel from '../landing-label/LandingLabel.vue';
import LandingMedia from '../landing-media/LandingMedia.vue';
import LandingNumberedList from '../landing-numbered-list/LandingNumberedList.vue';
import LandingSectionIntro from '../landing-section-intro/LandingSectionIntro.vue';
import LandingBridgeDownload from './LandingBridgeDownload.vue';

const { t } = useI18n();
const { release } = useBridgeRelease();

const ROWS = ['sourceLoss', 'studioClosed', 'encoder'] as const;
const METRICS = ['frames', 'bitrate', 'latency', 'cpu'] as const;

const rows = computed(() =>
  ROWS.map((key) => ({ title: t(`landing.bridge.rows.${key}.title`), text: t(`landing.bridge.rows.${key}.text`) })),
);

/* 1 shows the values of the translations, as in the static page. */
const readout = ref(1);
const metrics = useTemplateRef<HTMLElement>('metrics');

const runUp: ScrollSceneSetup = ({ gsap, root }) => {
  if (isPastRevealLine(root)) return undefined;

  const state = { value: 0 };
  readout.value = 0;
  gsap.to(state, {
    value: 1,
    ease: 'none',
    onUpdate: () => {
      readout.value = state.value;
    },
    scrollTrigger: { trigger: root, start: 'top 85%', end: 'top 45%', scrub: 0.3 },
  });
  return () => {
    readout.value = 1;
  };
};

useScrollScene(metrics, { desktop: runUp, mobile: runUp });
</script>

<template>
  <section
    id="bridge"
    aria-labelledby="bridge-title"
  >
    <LandingContainer class="gap-xx-lg lg:gap-xxx-huge flex flex-col py-[5.6rem] lg:py-[9.6rem]">
      <!-- On the phone both wrappers dissolve, so the engine frame sits between the intro and the list. -->
      <div class="contents lg:flex lg:flex-row lg:flex-wrap lg:items-center lg:gap-[6.4rem]">
        <div class="lg:gap-xx-lg contents lg:flex lg:flex-[1_1_38rem] lg:flex-col">
          <LandingSectionIntro
            class="order-1 lg:order-none"
            heading-id="bridge-title"
            :label="t('landing.bridge.label')"
            :title="t('landing.bridge.title')"
            :text="t('landing.bridge.text')"
          />
          <LandingNumberedList
            class="order-3 lg:order-none"
            :items="rows"
          />
        </div>
        <div class="border-line relative order-2 min-w-0 border lg:order-none lg:flex-[999_1_52rem]">
          <BaseFrameBrackets />
          <LandingMedia
            media="engine"
            :alt="t('landing.bridge.engineAlt')"
            class="aspect-video w-full"
          />
          <div class="border-line px-md py-x-sm border-t">
            <LandingLabel>{{ t('landing.bridge.sample') }}</LandingLabel>
          </div>
          <dl
            ref="metrics"
            class="-ml-px grid grid-cols-2 lg:grid-cols-4"
          >
            <div
              v-for="(metric, index) in METRICS"
              :key="metric"
              class="border-line p-md border-l border-t"
            >
              <LandingLabel as="dt">{{ t(`landing.bridge.metrics.${metric}.label`) }}</LandingLabel>
              <dd class="mt-xxx-sm text-on-surface text-landing-metric tabular-nums lg:text-landing-metric-lg">
                <span class="sr-only">{{ t(`landing.bridge.metrics.${metric}.value`) }}</span>
                <!-- The final value holds the place, so the unit stands still while the digits run. -->
                <span
                  class="relative inline-block"
                  aria-hidden="true"
                >
                  <span class="invisible">{{ t(`landing.bridge.metrics.${metric}.value`) }}</span>
                  <span class="absolute left-0 top-0 whitespace-pre">{{
                    formatMetric(
                      t(`landing.bridge.metrics.${metric}.value`),
                      metricProgress(readout, index, METRICS.length),
                    )
                  }}</span>
                </span>
                {{ ' ' }}
                <span class="text-body-sm text-on-surface-dim lg:text-body-md">
                  {{ t(`landing.bridge.metrics.${metric}.unit`) }}
                </span>
              </dd>
            </div>
          </dl>
        </div>
      </div>
      <LandingBridgeDownload
        class="order-4 lg:order-none"
        :release="release"
      />
    </LandingContainer>
  </section>
</template>
