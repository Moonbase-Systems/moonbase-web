<script setup lang="ts">
import type { Callout } from './director';
import { CALLOUT_PARAMS, PLAIN_CALLOUTS } from './facts';
import type { ScreenPoint } from './scene';

const props = defineProps<{
  callouts: readonly Callout[];
  /** Part that is marked in the picture. */
  active: string | null;
  /** Numbers on the parts and a list below, for pictures too narrow for labels. */
  compact: boolean;
}>();

const emit = defineEmits<{ highlight: [part: string | null] }>();

const { t, n } = useI18n();

const MARGIN = 16;
const ROW_GAP = 10;
const ELBOW = 18;
/** Height of the zoom buttons in the bottom right corner, with the gap above them. */
const BUTTONS = 34;

/** Elements by the place of their callout. Vue does not promise the order of a template ref array. */
const labels: (HTMLElement | null)[] = [];
const leaders: (SVGElement | null)[] = [];
const dots: (SVGElement | null)[] = [];
const layer = useTemplateRef<HTMLElement>('layer');

const items = computed(() =>
  props.callouts.map((callout, index) => ({
    ...callout,
    id: `${callout.part}-${callout.key}`,
    number: index + 1,
    name: t(`takeapart.parts.${callout.key}.name`),
    note: PLAIN_CALLOUTS.has(callout.key)
      ? null
      : t(`takeapart.parts.${callout.key}.note`, inWords(CALLOUT_PARAMS[callout.key] ?? {})),
  })),
);

/** Numbers the way the language writes them. */
function inWords(params: Readonly<Record<string, number | string>>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(params).map(([key, value]) => [
      key,
      typeof value === 'number' ? n(value, { maximumFractionDigits: 2, useGrouping: false }) : value,
    ]),
  );
}

/** Spreads the labels of one column: as close to their parts as they get without touching. */
function spread(wanted: readonly { y: number; height: number }[], height: number): number[] {
  const tops: number[] = [];
  let edge = MARGIN;

  for (const { y, height: own } of wanted) {
    const top = Math.max(edge, y - own / 2);

    tops.push(top);
    edge = top + own + ROW_GAP;
  }
  let limit = height - MARGIN;

  for (let index = tops.length - 1; index >= 0; index -= 1) {
    const own = wanted[index]!.height;

    tops[index] = Math.min(tops[index]!, limit - own);
    limit = tops[index]! - ROW_GAP;
  }
  return tops;
}

/** Moves the labels to their parts. Called with every drawn frame, so it goes past Vue on purpose. */
function place(points: readonly ScreenPoint[], strength: number, width: number, height: number) {
  if (!layer.value || points.length !== items.value.length) {
    return;
  }
  layer.value.style.opacity = String(strength);
  layer.value.style.visibility = strength > 0 ? 'visible' : 'hidden';

  if (strength === 0 || props.compact) {
    for (const [index, { x, y }] of points.entries()) {
      labels[index]?.style.setProperty('transform', `translate(${x}px, ${y}px) translate(-50%, -50%)`);
    }
    return;
  }

  // Once the visitor has turned the model round, the columns change places
  const middle = (side: Callout['side']) => {
    const own = points.filter((_, index) => items.value[index]!.side === side).map(({ x }) => x);

    return own.length ? own.reduce((sum, x) => sum + x, 0) / own.length : null;
  };
  const left = middle('left');
  const right = middle('right');
  const swapped = left !== null && right !== null && left > right;

  for (const side of ['left', 'right'] as const) {
    const column = items.value
      .map(({ side: wanted }, index) => ({ index, wanted }))
      .filter(({ wanted }) => (wanted === side) !== swapped)
      .map(({ index }) => ({ index, ...points[index]!, height: labels[index]?.offsetHeight ?? 0 }))
      .sort((a, b) => a.y - b.y);
    const tops = spread(column, side === 'right' ? height - BUTTONS : height);

    for (const [row, { index, x, y, height: own }] of column.entries()) {
      const label = labels[index];

      if (!label) {
        continue;
      }
      const labelX = side === 'left' ? MARGIN : width - MARGIN - label.offsetWidth;
      const from = side === 'left' ? labelX + label.offsetWidth + 6 : labelX - 6;
      const level = tops[row]! + own / 2;
      const elbow = side === 'left' ? Math.min(from + ELBOW, x) : Math.max(from - ELBOW, x);

      label.style.transform = `translate(${labelX}px, ${tops[row]}px)`;
      label.style.textAlign = side;
      leaders[index]?.setAttribute('points', `${from},${level} ${elbow},${level} ${x},${y}`);
      dots[index]?.setAttribute('cx', String(x));
      dots[index]?.setAttribute('cy', String(y));
    }
  }
}

defineExpose({ place });
</script>

<template>
  <div
    ref="layer"
    class="pointer-events-none absolute inset-0 overflow-hidden"
    aria-hidden="true"
  >
    <svg
      v-if="!compact"
      class="absolute inset-0 size-full"
    >
      <g
        v-for="({ id, part }, index) in items"
        :key="id"
        :class="part === active ? 'text-accent' : 'text-on-surface-dim'"
      >
        <polyline
          :ref="(element) => (leaders[index] = element as SVGElement | null)"
          class="fill-none stroke-current"
          stroke-width="1"
        />
        <circle
          :ref="(element) => (dots[index] = element as SVGElement | null)"
          r="2.5"
          class="fill-current"
        />
      </g>
    </svg>
    <div
      v-for="({ id, part, number, name, note }, index) in items"
      :key="id"
      :ref="(element) => (labels[index] = element as HTMLElement | null)"
      class="absolute left-0 top-0"
      :class="
        compact
          ? [
              'bg-surface text-label size-x-lg flex items-center justify-center border font-mono tabular-nums tracking-normal',
              part === active ? 'border-accent text-accent' : 'border-on-surface-dim text-on-surface',
            ]
          : ['bg-surface px-xxxx-sm py-x-tiny pointer-events-auto', part === active ? 'text-accent' : 'text-on-surface']
      "
      @pointerenter="emit('highlight', part)"
      @pointerleave="emit('highlight', null)"
    >
      <template v-if="compact">{{ number }}</template>
      <template v-else>
        <span class="text-body-sm block whitespace-nowrap">{{ name }}</span>
        <span
          v-if="note"
          class="text-label text-on-surface-dim block whitespace-nowrap font-mono tabular-nums tracking-normal"
        >
          {{ note }}
        </span>
      </template>
    </div>
  </div>
</template>
