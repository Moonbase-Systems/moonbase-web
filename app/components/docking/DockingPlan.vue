<script setup lang="ts">
import { ROW_CONNECTOR, ROW_LOCK } from '~/data/commander';

import {
  barShape,
  connector,
  connectorPins,
  grooveWalls,
  lockWalls,
  path,
  PIN_RADIUS,
  PLAN_VIEWS,
  type PlanView,
  sliderShape,
  SLOT_PAD_RADIUS,
  SLOT_RADIUS,
  slotLine,
  tonguePin,
  tongueShape,
} from './geometry';
import type { DockingState } from './model';

const props = defineProps<{
  state: DockingState;
  view: PlanView;
}>();

const { t } = useI18n();

/** Where the wires of the contacts end, from the face of each module. */
const WIRE = 7;

const walls = lockWalls().map((shape) => path(shape));
const neighbour = grooveWalls().map((shape) => path(shape));
const bar = path(barShape);
const slider = path(sliderShape);
const locks = ROW_LOCK.tongues.map((tongue) => ({
  shape: path(tongueShape(tongue)),
  slot: path(slotLine(tongue), false),
  pin: tonguePin(tongue),
}));
const connectors = { lock: connector(-1), neighbour: connector(1) };

const view = computed(() => PLAN_VIEWS[props.view]);
const viewBox = computed(() => `${view.value.x} ${view.value.y} ${view.value.width} ${view.value.height}`);
const placed = computed(() => props.state.lift === 0);
const moving = computed(() => props.state.slider > 0 && props.state.slider < ROW_LOCK.stroke);

/** Part of each wire that already carries its signal. */
const wires = computed(() => {
  const { gap, signals, pins } = props.state;
  const start = -WIRE;
  const end = gap + WIRE;
  const length = end - start;

  return connectorPins.map(({ name, number, x }) => {
    const bus = name === 'SDA' || name === 'SCL';
    const power = name === 'VBUS' || name === 'GND';
    const forward = power ? signals.power : bus ? signals.request : signals.token;
    const back = bus ? signals.reply : 0;
    return {
      name,
      number,
      x,
      tip: ROW_CONNECTOR.protrusion + pins,
      contact: gap - ROW_CONNECTOR.protrusion,
      start,
      end,
      reach: start + forward * length,
      answer: end - back * length,
      live: forward > 0,
      answered: back > 0,
      power,
    };
  });
});
</script>

<template>
  <svg
    :viewBox="viewBox"
    class="text-on-surface-dim block w-full"
    aria-hidden="true"
  >
    <g
      class="stroke-current"
      fill="none"
      stroke-width="1"
      stroke-linejoin="round"
    >
      <!-- Bar of the lock with its slider -->
      <g :transform="`translate(${-state.slider} 0)`">
        <path
          v-for="({ slot }, index) in locks"
          :key="`pad-${index}`"
          :d="slot"
          class="stroke-surface-container-high"
          :stroke-width="2 * SLOT_PAD_RADIUS"
          stroke-linecap="round"
        />
        <path
          :d="bar"
          class="fill-surface-container-high"
          vector-effect="non-scaling-stroke"
        />
        <path
          :d="slider"
          :class="moving ? 'fill-accent stroke-accent' : 'fill-on-surface-dim'"
          vector-effect="non-scaling-stroke"
        />
        <path
          v-for="({ slot }, index) in locks"
          :key="`slot-${index}`"
          :d="slot"
          class="stroke-surface"
          :stroke-width="2 * SLOT_RADIUS"
          stroke-linecap="round"
        />
      </g>

      <path
        v-for="shape in walls"
        :key="shape"
        :d="shape"
        class="fill-surface-container"
        vector-effect="non-scaling-stroke"
      />

      <!-- The neighbour: dashed while it is still above the plane of the cut -->
      <g
        :transform="`translate(0 ${state.gap})`"
        :stroke-dasharray="placed ? undefined : '3 3'"
      >
        <path
          v-for="shape in neighbour"
          :key="shape"
          :d="shape"
          :class="placed ? 'fill-surface-container' : ''"
          vector-effect="non-scaling-stroke"
        />
        <path
          :d="path(connectors.neighbour.ears)"
          vector-effect="non-scaling-stroke"
        />
        <path
          :d="path(connectors.neighbour.body)"
          :class="placed ? 'fill-surface' : ''"
          vector-effect="non-scaling-stroke"
        />
      </g>

      <path
        :d="path(connectors.lock.ears)"
        vector-effect="non-scaling-stroke"
      />
      <path
        :d="path(connectors.lock.body)"
        class="fill-surface"
        vector-effect="non-scaling-stroke"
      />

      <g
        :transform="`translate(0 ${state.tongue})`"
        :class="moving ? 'stroke-accent' : 'stroke-on-surface'"
      >
        <template
          v-for="({ shape, pin }, index) in locks"
          :key="`tongue-${index}`"
        >
          <path
            :d="shape"
            vector-effect="non-scaling-stroke"
          />
          <circle
            :cx="pin[0]"
            :cy="pin[1]"
            :r="PIN_RADIUS"
            :class="moving ? 'fill-accent' : 'fill-on-surface'"
            stroke="none"
          />
        </template>
      </g>

      <!-- Contacts -->
      <g :stroke-width="view.width > 100 ? 1 : 2">
        <template
          v-for="wire in wires"
          :key="wire.number"
        >
          <path
            :d="`M${wire.x} ${wire.start}V${wire.tip}`"
            vector-effect="non-scaling-stroke"
          />
          <path
            v-if="placed"
            :d="`M${wire.x} ${wire.contact}V${wire.end}`"
            vector-effect="non-scaling-stroke"
          />
          <path
            v-if="wire.live"
            :d="`M${wire.x} ${wire.start}V${wire.reach}`"
            :class="wire.power ? 'stroke-on-surface' : wire.answered ? '' : 'stroke-accent'"
            vector-effect="non-scaling-stroke"
          />
          <path
            v-if="wire.answered"
            :d="`M${wire.x} ${wire.end}V${wire.answer}`"
            class="stroke-accent"
            vector-effect="non-scaling-stroke"
          />
        </template>
      </g>
    </g>

    <g
      v-if="props.view === 'connector'"
      class="font-mono"
      font-size="1.15"
    >
      <text
        v-for="wire in wires"
        :key="wire.number"
        :transform="`translate(${wire.x + 0.4} ${wire.start - 0.6}) rotate(-90)`"
        :class="wire.live ? (wire.power ? 'fill-on-surface' : 'fill-accent') : 'fill-current'"
      >
        {{ wire.name }}
      </text>
    </g>

    <g
      v-if="props.view === 'lock'"
      class="fill-on-surface font-mono"
      font-size="1.4"
    >
      <text
        x="-10.5"
        y="1.5"
      >
        {{ t('docking.parts.slider') }}
      </text>
      <text
        x="4"
        y="-8.4"
      >
        {{ t('docking.parts.bar') }}
      </text>
      <text
        :x="ROW_LOCK.tongues[0].position"
        :y="state.tongue - 0.2"
        text-anchor="middle"
      >
        {{ t('docking.parts.tongue') }}
      </text>
    </g>
  </svg>
</template>
