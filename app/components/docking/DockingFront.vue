<script setup lang="ts">
import { MODULES, ROW_GAP, ROW_LOCK } from '~/data/commander';

import { WALL } from './geometry';
import type { DockingState } from './model';

const props = defineProps<{ state: DockingState }>();

/** Ends of two modules, seen from the front. x = 0 is the wall with the lock, the desk is at y = 0. */
const VIEW = { x: -30, y: -38, width: 60, height: 40 };
const FOOT = { height: 1.5, radius: 4, inset: 6 };
const FLOOR = 2;
const SLIDER = { start: -9, end: -1.5, bottom: 3.3, top: 8.8 };

const { t } = useI18n();

const { height } = MODULES.core.size;
const { tongueZ, head, groove } = ROW_LOCK;
const moving = computed(() => props.state.slider > 0 && props.state.slider < ROW_LOCK.stroke);
</script>

<template>
  <svg
    :viewBox="`${VIEW.x} ${VIEW.y} ${VIEW.width} ${VIEW.height}`"
    class="text-on-surface-dim block w-full"
    aria-hidden="true"
  >
    <g
      class="stroke-current"
      stroke-width="1"
      fill="none"
    >
      <path
        :d="`M${VIEW.x} 0H${VIEW.x + VIEW.width}`"
        class="stroke-line"
        vector-effect="non-scaling-stroke"
      />

      <rect
        :x="-WALL"
        :y="-tongueZ.top"
        :width="WALL + ROW_GAP + head.depth + state.tongue"
        :height="tongueZ.top - tongueZ.bottom"
        class="fill-surface"
        :class="moving ? 'stroke-accent' : 'stroke-on-surface'"
        vector-effect="non-scaling-stroke"
      />

      <!-- Module with the lock -->
      <rect
        :x="-FOOT.inset - FOOT.radius"
        :y="-FOOT.height"
        :width="2 * FOOT.radius"
        :height="FOOT.height"
        vector-effect="non-scaling-stroke"
      />
      <path
        :d="`M${VIEW.x - 1} ${-height}H0V${-FOOT.height}H${VIEW.x - 1}`"
        class="fill-surface-container"
        vector-effect="non-scaling-stroke"
      />
      <path
        :d="`M${VIEW.x} ${-FOOT.height - FLOOR}H0`"
        class="stroke-line"
        vector-effect="non-scaling-stroke"
      />
      <rect
        :x="SLIDER.start"
        :y="-SLIDER.top"
        :width="SLIDER.end - SLIDER.start"
        :height="SLIDER.top - SLIDER.bottom"
        :class="moving ? 'fill-accent stroke-accent' : 'fill-on-surface-dim'"
        vector-effect="non-scaling-stroke"
      />

      <!-- Its neighbour -->
      <g :transform="`translate(${state.gap} ${-state.lift})`">
        <rect
          :x="FOOT.inset - FOOT.radius"
          :y="-FOOT.height"
          :width="2 * FOOT.radius"
          :height="FOOT.height"
          vector-effect="non-scaling-stroke"
        />
        <path
          :d="`M${VIEW.x + VIEW.width + 1} ${-height}H0V${-FOOT.height}H${VIEW.x + VIEW.width + 1}`"
          :class="state.bus === 'ready' ? 'stroke-accent' : 'stroke-current'"
          vector-effect="non-scaling-stroke"
        />
        <path
          :d="`M0 ${-FOOT.height - FLOOR}H${VIEW.x + VIEW.width}`"
          class="stroke-line"
          vector-effect="non-scaling-stroke"
        />
        <path
          :d="`M${head.depth + groove.slack} ${-FOOT.height}V${-height}`"
          stroke-dasharray="3 3"
          vector-effect="non-scaling-stroke"
        />
      </g>
    </g>

    <g
      class="fill-on-surface font-mono"
      font-size="2.15"
    >
      <text
        :x="VIEW.x + 2"
        :y="-height + 5"
      >
        {{ t('docking.parts.core') }}
      </text>
      <text
        :x="state.gap + head.depth + groove.slack + 2"
        :y="-state.lift - 6"
      >
        {{ t('docking.parts.module') }}
      </text>
    </g>
  </svg>
</template>
