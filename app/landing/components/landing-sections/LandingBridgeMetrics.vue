<script setup lang="ts">
import { formatMetric, metricProgress } from '../../utils/metric.utils';
import LandingLabel from '../landing-label/LandingLabel.vue';
import type { LandingBridgeMetricsProps } from '.';

const props = defineProps<LandingBridgeMetricsProps>();

const { t } = useI18n();

const METRICS = ['frames', 'bitrate', 'latency', 'cpu'] as const;
</script>

<template>
  <div class="border-line border">
    <dl class="-mt-px grid grid-cols-2">
      <div
        v-for="(metric, index) in METRICS"
        :key="metric"
        class="border-line p-md border-t even:border-l"
      >
        <LandingLabel as="dt">{{ t(`landing.bridge.metrics.${metric}.label`) }}</LandingLabel>
        <dd class="mt-xxx-sm text-on-surface text-landing-metric tabular-nums">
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
                metricProgress(props.progress, index, METRICS.length),
              )
            }}</span>
          </span>
          {{ ' ' }}
          <span class="text-body-sm text-on-surface-dim">{{ t(`landing.bridge.metrics.${metric}.unit`) }}</span>
        </dd>
      </div>
    </dl>
    <LandingLabel
      as="p"
      class="border-line px-md py-xxx-sm border-t"
    >
      {{ t('landing.bridge.sample') }}
    </LandingLabel>
  </div>
</template>
