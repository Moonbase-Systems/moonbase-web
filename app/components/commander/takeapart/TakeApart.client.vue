<script setup lang="ts">
import { getMediaModelUrl } from '~/composables/useMedia';
import { useStepTour } from '~/composables/useStepTour';
import { MODULE_IDS, type ModuleId } from '~/data/commander';
import { isRenderMode } from '~/utils/render-mode';

import { type Callout, calloutsOf, type Shot, START_STATE, STEPS, tourShot, transitionShot } from './director';
import { factsOf, NOTED_IN_LEGEND } from './facts';
import { mixPose, type Pose, type TakeApartState, type ViewId, type Viewport, VIEWS } from './pose';
import { HOPELESS_FRAME_MS, median, pickQuality, QUALITY_STEPS, SLOW_FRAME_MS } from './quality';
import { type Orbit, TakeApartScene } from './scene';
import TakeApartCallouts from './TakeApartCallouts.vue';

const emit = defineEmits<{
  /** No WebGL, or too slow even at the last quality step. */
  unsupported: [];
}>();

const { t, n } = useI18n();

/** Seconds of the visitor's own changes. */
const MOVE = { isolate: 2.8, light: 0.35, back: 1.6 } as const;
const COMPACT_WIDTH = 640;
const LABEL_COLUMN = 190;
const ZOOM = { min: 0.45, max: 1.6, step: 1.2 } as const;
const DEGREES_PER_PIXEL = 0.35;
const KEY_TURN = 8;
/** Per quality step; the budget in milliseconds keeps a software renderer from stalling the page. */
const BENCHMARK = { frames: 6, budget: 300 } as const;

const panel = useTemplateRef<HTMLElement>('panel');
const stage = useTemplateRef<HTMLElement>('stage');
const canvas = useTemplateRef<HTMLCanvasElement>('canvas');
const callouts = useTemplateRef<InstanceType<typeof TakeApartCallouts>>('callouts');

const ready = ref(false);
const size = reactive({ width: 1, height: 1 });
const compact = computed(() => size.width < COMPACT_WIDTH);
/** Tailwind's `lg`, where the steps stand left of the picture. They move in the DOM too, so Tab follows what is seen. */
const stepsFirst = useMediaQuery('(min-width: 1024px)');
const qualityIndex = ref(0);

const tour = useStepTour({ id: 'takeapart', steps: STEPS, root: panel, ready });
const reducedMotion = usePreferredReducedMotion();
const onScreen = useElementVisibility(stage);

const shownState = shallowRef<TakeApartState>(START_STATE);
const shownCallouts = shallowRef<readonly Callout[]>([]);
/** Part of the label under the pointer. */
const highlighted = ref<string | null>(null);
const activePart = ref<string | null>(null);
/** True while the picture follows the visitor's choice, not the tour. */
const ownState = ref(false);

const stepLabels = computed(
  () =>
    Object.fromEntries(STEPS.map(({ id }) => [id, t(`takeapart.steps.${id}.label`)])) as Record<
      (typeof STEPS)[number]['id'],
      string
    >,
);

const TOPICS = ['row', 'layers', ...MODULE_IDS, 'joint', 'ports'] as const;

const topic = computed(() => {
  const { module, view, explode } = shownState.value;

  if (view === 'joint') {
    return 'joint';
  }
  if (module) {
    return module;
  }
  if (view === 'rear') {
    return 'ports';
  }
  return explode > 0 ? 'layers' : 'row';
});
const facts = computed(() => factsOf(shownState.value.view === 'joint' ? null : shownState.value.module));

const renderMode = isRenderMode();

let scene: TakeApartScene | null = null;
let orbit: Orbit = { azimuth: 0, elevation: 0, zoom: 1 };
let shot: Shot | null = null;
let dirty = true;
let drawnTime = -1;
let frames = 0;

interface Move {
  from: Pose;
  /** Milliseconds, `performance.now()`. */
  start: number;
  duration: number;
}

/** The visitor's choice, reached from where the picture was. */
let own: (Move & { to: TakeApartState }) | null = null;
/** The way back to the tour. */
let back: Move | null = null;

const viewport = computed((): Viewport => ({
  aspect: size.width / size.height,
  fill: compact.value ? [0.92, 0.88] : [Math.max(0.4, (size.width - 2 * LABEL_COLUMN) / size.width), 0.86],
}));

const share = ({ start, duration }: Move, now: number) =>
  duration > 0 ? Math.min(1, (now - start) / (duration * 1000)) : 1;

function tourNow(): Shot {
  const step = tour.current.value;

  return tourShot(
    {
      step,
      progress: step ? tour.frame.value.progress[step] : 1,
      rest: Math.max(0, tour.time.value - (tour.timeline.spans.find(({ id }) => id === step)?.end ?? 0)),
      time: tour.time.value,
      length: tour.timeline.length,
    },
    viewport.value,
  );
}

function shotAt(now: number): Shot {
  if (own) {
    return transitionShot(own.from, own.to, share(own, now), viewport.value);
  }
  const wanted = tourNow();

  if (!back) {
    return wanted;
  }
  const progress = share(back, now);

  if (progress >= 1) {
    back = null;
    return wanted;
  }
  return {
    ...wanted,
    pose: mixPose(back.from, wanted.pose, progress),
    labels: wanted.labels * Math.max(0, progress * 5 - 4),
  };
}

/** The last pose with the visitor's turn and zoom folded in, as the start of a new movement. */
function leave(): Pose {
  const { pose } = shot ?? tourNow();
  const { camera } = pose;
  const from = {
    ...pose,
    camera: {
      ...camera,
      azimuth: camera.azimuth + orbit.azimuth,
      elevation: camera.elevation + orbit.elevation,
      distance: camera.distance * orbit.zoom,
    },
  };

  orbit = { azimuth: 0, elevation: 0, zoom: 1 };
  return from;
}

function choose(patch: Partial<TakeApartState>) {
  if (!ready.value) {
    return;
  }
  const now = performance.now();
  const before = shownState.value;
  const to = { ...before, ...patch };
  const moves = to.module !== before.module || to.view !== before.view;
  const still = reducedMotion.value === 'reduce';

  tour.freeze();
  back = null;
  if (moves || !own) {
    const settled = !moves && (shot?.labels ?? 0) >= 1;
    const duration = moves || !settled ? MOVE.isolate : patch.lit !== undefined ? MOVE.light : 0;

    own = {
      from: moves || !settled || patch.lit !== undefined ? leave() : shot!.pose,
      start: now,
      duration: still ? 0 : duration,
      to,
    };
  } else if (patch.lit !== undefined && share(own, now) >= 1) {
    own = { from: shot!.pose, start: now, duration: still ? 0 : MOVE.light, to };
  } else {
    // The slider moves the parts directly, also while a module is still on its way
    own = { ...own, to };
  }
  ownState.value = true;
  dirty = true;
}

function returnToTour() {
  if (own || orbit.azimuth || orbit.elevation || orbit.zoom !== 1) {
    back = {
      from: leave(),
      start: performance.now(),
      duration: reducedMotion.value === 'reduce' ? 0 : MOVE.back,
    };
  }
  own = null;
  ownState.value = false;
  dirty = true;
}

watch(tour.runs, returnToTour);
watch(tour.autoplaying, (playing) => {
  if (playing) {
    returnToTour();
  }
});

function pickModule(module: ModuleId | null) {
  const { view, explode } = shownState.value;

  choose({ module, view: view === 'joint' ? 'hero' : view, explode: module ? explode || 1 : explode });
}

function pickView(view: ViewId) {
  choose(view === 'joint' ? { view, module: null, explode: 0 } : { view });
}

function turn(azimuth: number, elevation: number) {
  const tilt = (shot?.pose.camera.elevation ?? 0) + orbit.elevation + elevation;

  orbit = {
    ...orbit,
    azimuth: orbit.azimuth + azimuth,
    // Stops at the desk and straight above it, without a dead zone on the way back
    elevation: orbit.elevation + elevation + Math.min(0, 89 - tilt) + Math.max(0, 4 - tilt),
  };
  tour.takeOver();
  dirty = true;
}

function zoomBy(factor: number) {
  orbit = { ...orbit, zoom: Math.min(ZOOM.max, Math.max(ZOOM.min, orbit.zoom * factor)) };
  tour.takeOver();
  dirty = true;
}

function resetOrbit() {
  orbit = { azimuth: 0, elevation: 0, zoom: 1 };
  dirty = true;
}

const pointers = new Map<number, { x: number; y: number }>();

const spreadOf = () => {
  const [a, b] = [...pointers.values()];

  return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
};

function onPointerDown(event: PointerEvent) {
  pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  canvas.value?.setPointerCapture(event.pointerId);
}

function onPointerMove(event: PointerEvent) {
  const last = pointers.get(event.pointerId);

  if (!last) {
    return;
  }
  const before = spreadOf();

  pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  if (pointers.size > 1) {
    const after = spreadOf();

    if (before && after) {
      zoomBy(before / after);
    }
    return;
  }
  // A finger moves the page up and down, so it only turns the model sideways
  turn(
    (last.x - event.clientX) * DEGREES_PER_PIXEL,
    event.pointerType === 'touch' ? 0 : (event.clientY - last.y) * DEGREES_PER_PIXEL,
  );
}

function onPointerEnd(event: PointerEvent) {
  pointers.delete(event.pointerId);
}

/** Only a pinch on a touchpad or Ctrl with the wheel zooms. A plain wheel scrolls the page. */
function onWheel(event: WheelEvent) {
  if (!event.ctrlKey) {
    return;
  }
  event.preventDefault();
  zoomBy(Math.exp(event.deltaY * 0.01));
}

const KEYS: Readonly<Record<string, () => void>> = {
  ArrowLeft: () => turn(-KEY_TURN, 0),
  ArrowRight: () => turn(KEY_TURN, 0),
  ArrowUp: () => turn(0, KEY_TURN),
  ArrowDown: () => turn(0, -KEY_TURN),
  '+': () => zoomBy(1 / ZOOM.step),
  '=': () => zoomBy(1 / ZOOM.step),
  '-': () => zoomBy(ZOOM.step),
};

function onKey(event: KeyboardEvent) {
  const action = KEYS[event.key];

  if (action && !event.ctrlKey && !event.metaKey && !event.altKey) {
    event.preventDefault();
    action();
  }
}

function draw(now: number) {
  if (!scene) {
    return;
  }
  shot = shotAt(now);
  if (shot.state !== shownState.value) {
    shownState.value = shot.state;
    highlighted.value = null;
  }
  if (shot.callouts !== shownCallouts.value) {
    shownCallouts.value = shot.callouts;
  }
  activePart.value = highlighted.value ?? shot.active;
  scene.apply(shot.pose, orbit, activePart.value);
  scene.render();

  const { labelsEvery } = QUALITY_STEPS[qualityIndex.value]!;

  frames += 1;
  if (frames % labelsEvery === 0 || renderMode) {
    placeLabels();
  }
}

function placeLabels() {
  if (!scene || !shot) {
    return;
  }
  const points = shot.labels > 0 ? shot.callouts.map(({ part, at }) => scene!.project(part, at)) : [];

  callouts.value?.place(
    shot.labels > 0 ? points : shot.callouts.map(() => ({ x: 0, y: 0 })),
    shot.labels,
    size.width,
    size.height,
  );
}

const frameTimes: number[] = [];

/** Steps the quality down when the last second of movement was slow. */
function watchSpeed(delta: number) {
  if (renderMode || delta > 500) {
    return;
  }
  frameTimes.push(delta);
  if (frameTimes.length < 45) {
    return;
  }
  const typical = median(frameTimes);

  frameTimes.length = 0;
  if (qualityIndex.value < QUALITY_STEPS.length - 1) {
    if (typical > SLOW_FRAME_MS) {
      setQuality(qualityIndex.value + 1);
    }
  } else if (typical > HOPELESS_FRAME_MS) {
    emit('unsupported');
  }
}

function setQuality(index: number) {
  qualityIndex.value = index;
  scene?.setQuality(QUALITY_STEPS[index]!);
  dirty = true;
}

const loop = useRafFn(
  ({ delta, timestamp }) => {
    const moving = own ? share(own, timestamp) < 1 || dirty : back !== null || tour.time.value !== drawnTime;

    if (!moving && !dirty) {
      frameTimes.length = 0;
      return;
    }
    // Cleared first: a watcher that runs while drawing may ask for one more frame
    dirty = false;
    drawnTime = tour.time.value;
    draw(timestamp);
    watchSpeed(delta);
    // The last frame of a movement must show its end
    if (own && share(own, timestamp) < 1) {
      dirty = true;
    }
  },
  { immediate: false },
);

watch([onScreen, ready], () => {
  if (onScreen.value && ready.value && !renderMode) {
    dirty = true;
    loop.resume();
  } else {
    loop.pause();
  }
});
// New labels are in the page only after Vue has rendered them
watch([shownCallouts, compact], () => placeLabels(), { flush: 'post' });
watch(highlighted, () => {
  dirty = true;
});

useResizeObserver(stage, ([entry]) => {
  const { width, height } = entry!.contentRect;

  if (!width || !height) {
    return;
  }
  size.width = width;
  size.height = height;
  scene?.resize(width, height);
  dirty = true;
  if (ready.value) {
    // Resizing clears the canvas, so draw before the browser paints
    draw(performance.now());
  }
});

const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

/** Times the heaviest picture at each quality step and keeps the first one that is fast enough. */
function benchmark(target: TakeApartScene): boolean {
  const layers = tourShot({ step: 'layers', progress: 1, rest: 0, time: 0, length: 1 }, viewport.value);
  let turned = 0;

  const { index, frameMs } = pickQuality((quality) => {
    target.setQuality(quality);
    const begin = performance.now();
    let fastest = Infinity;

    // The first frames still compile and upload, so the fastest one is the true cost. `watchSpeed` corrects later
    for (let frame = 0; frame < BENCHMARK.frames && performance.now() - begin < BENCHMARK.budget; frame += 1) {
      const start = performance.now();

      turned += 1;
      target.apply(layers.pose, { azimuth: turned, elevation: 0, zoom: 1 }, null);
      target.renderer.shadowMap.needsUpdate = quality.shadow > 0;
      target.render();
      target.finish();
      fastest = Math.min(fastest, performance.now() - start);
    }
    return fastest;
  });

  setQuality(index);
  return frameMs <= HOPELESS_FRAME_MS;
}

/** Every part that some label can point at. */
function labelledParts(): ReadonlySet<string> {
  const states = [
    START_STATE,
    ...STEPS.map(({ state }) => state),
    ...MODULE_IDS.map((module) => ({ ...START_STATE, module, explode: 1 })),
  ];

  return new Set(states.flatMap((state) => calloutsOf(state).map(({ part }) => part)));
}

function paletteOf(element: HTMLElement) {
  const style = getComputedStyle(element);
  const read = (name: string) => `rgb(${style.getPropertyValue(name).trim().split(/\s+/).join(',')})`;

  return { surface: read('--color-surface'), line: read('--color-line'), accent: read('--color-accent') };
}

onMounted(async () => {
  try {
    scene = new TakeApartScene(canvas.value!, paletteOf(stage.value!), { keepBuffer: renderMode });
  } catch {
    emit('unsupported');
    return;
  }
  canvas.value!.addEventListener('webglcontextlost', () => emit('unsupported'), { once: true });

  const { clientWidth, clientHeight } = stage.value!;

  size.width = clientWidth;
  size.height = clientHeight;
  scene.resize(clientWidth, clientHeight);

  try {
    await scene.load(getMediaModelUrl('row-b1'));
    if (!scene) {
      return;
    }
    scene.apply(tourNow().pose, orbit, null);
    for (const part of labelledParts()) {
      scene.prepareHighlight(part);
      await nextFrame();
    }
    await scene?.warm(nextFrame);
  } catch {
    emit('unsupported');
    return;
  }
  if (!scene) {
    return;
  }
  if (renderMode) {
    setQuality(0);
    window.__takeApart = { show: showAt };
  } else if (!benchmark(scene)) {
    emit('unsupported');
    return;
  }
  draw(performance.now());
  ready.value = true;
  await nextTick();
  draw(performance.now());
});

/** For the capture scripts: draws one moment of the tour, or any state, and waits until it is on screen. */
async function showAt(moment: number | Partial<TakeApartState>) {
  if (typeof moment === 'number') {
    own = null;
    tour.seek(moment);
  } else {
    own = { from: tourNow().pose, start: 0, duration: 0, to: { ...START_STATE, ...moment } };
  }
  draw(performance.now());
  await nextTick();
  draw(performance.now());
  // Reading the canvas before the GPU is done gives a picture with parts missing
  scene?.finish();
  await nextFrame();
}

onBeforeUnmount(() => {
  loop.pause();
  scene?.dispose();
  scene = null;
  delete window.__takeApart;
});

const choiceClass = (active: boolean) => (active ? 'border-accent text-accent' : '');
</script>

<script lang="ts">
declare global {
  interface Window {
    /** Set only with `?render`. */
    __takeApart?: {
      show: (moment: number | Partial<import('./pose').TakeApartState>) => Promise<void>;
    };
  }
}
</script>

<template>
  <div
    ref="panel"
    class="gap-xx-lg grid grid-cols-1 lg:grid-cols-[26rem_minmax(0,1fr)]"
    :data-ready="ready || undefined"
    :data-quality="QUALITY_STEPS[qualityIndex]!.id"
  >
    <StepTour
      v-if="stepsFirst"
      :tour="tour"
      :title="t('takeapart.tour')"
      :labels="stepLabels"
    />
    <div class="gap-x-sm flex min-w-0 flex-col">
      <div class="gap-x-xxxx-lg gap-y-x-sm flex flex-wrap items-start justify-between">
        <div class="grid min-w-0 max-w-[56rem]">
          <div class="gap-tiny flex flex-col [grid-area:1/1]">
            <h3 class="text-title font-light">{{ t(`takeapart.steps.${topic}.title`) }}</h3>
            <p class="text-body-md text-on-surface-dim">{{ t(`takeapart.steps.${topic}.text`) }}</p>
          </div>
          <!-- The longest text keeps the place, so the picture does not move when the step changes -->
          <div
            v-for="id in TOPICS"
            :key="id"
            aria-hidden="true"
            class="gap-tiny invisible flex flex-col [grid-area:1/1]"
          >
            <p class="text-title font-light">{{ t(`takeapart.steps.${id}.title`) }}</p>
            <p class="text-body-md">{{ t(`takeapart.steps.${id}.text`) }}</p>
          </div>
        </div>
        <dl class="gap-x-xx-lg gap-y-x-sm grid grid-cols-3 sm:flex sm:flex-wrap">
          <div
            v-for="{ key, value, unit } in facts"
            :key="key"
            class="flex flex-col"
          >
            <dt class="text-label text-on-surface-dim font-mono uppercase">{{ t(`takeapart.metrics.${key}`) }}</dt>
            <dd class="text-numeric-md font-light tabular-nums">
              {{ n(value) }}
              <span
                v-if="unit"
                class="text-body-x-sm text-on-surface-dim font-mono"
              >
                {{ unit }}
              </span>
            </dd>
          </div>
        </dl>
      </div>

      <div
        ref="stage"
        class="border-line relative h-[42rem] border lg:h-[62rem]"
      >
        <canvas
          ref="canvas"
          tabindex="0"
          role="img"
          :aria-label="t('takeapart.canvas')"
          class="focus-visible:ring-accent absolute inset-0 size-full cursor-grab touch-pan-y focus-visible:outline-none focus-visible:ring-2 active:cursor-grabbing"
          @pointerdown="onPointerDown"
          @pointermove="onPointerMove"
          @pointerup="onPointerEnd"
          @pointercancel="onPointerEnd"
          @wheel="onWheel"
          @keydown="onKey"
        />
        <TakeApartCallouts
          ref="callouts"
          :callouts="shownCallouts"
          :active="activePart"
          :compact="compact"
          @highlight="highlighted = $event"
        />
        <BaseStatusBadge
          v-if="!ready"
          state="idle"
          :label="t('takeapart.loading')"
          live
          class="left-md top-md absolute"
        />
        <div class="bottom-x-sm right-x-sm gap-tiny absolute flex">
          <BaseIconButton
            :label="t('takeapart.controls.zoomOut')"
            class="border-line bg-surface size-control border"
            @click="zoomBy(ZOOM.step)"
          >
            <Icon
              name="material-symbols:remove"
              class="size-lg"
            />
          </BaseIconButton>
          <BaseIconButton
            :label="t('takeapart.controls.zoomIn')"
            class="border-line bg-surface size-control border"
            @click="zoomBy(1 / ZOOM.step)"
          >
            <Icon
              name="material-symbols:add"
              class="size-lg"
            />
          </BaseIconButton>
          <BaseIconButton
            :label="t('takeapart.controls.reset')"
            class="border-line bg-surface size-control border"
            @click="resetOrbit"
          >
            <Icon
              name="material-symbols:restart-alt"
              class="size-lg"
            />
          </BaseIconButton>
        </div>
      </div>

      <ol
        :aria-label="t('takeapart.legend')"
        :class="compact ? 'gap-x-md gap-y-tiny text-body-sm grid min-h-[9.4rem] grid-cols-2 content-start' : 'sr-only'"
      >
        <li
          v-for="({ key, part }, index) in shownCallouts"
          :key="`${part}-${key}`"
          class="gap-xxx-sm flex items-baseline"
          :class="{ 'text-accent': part === activePart }"
        >
          <span class="text-label text-on-surface-dim font-mono tabular-nums">{{ index + 1 }}</span>
          {{ t(`takeapart.parts.${key}.name`) }}
          <span
            v-if="NOTED_IN_LEGEND.has(key)"
            class="text-label text-on-surface-dim font-mono tracking-normal"
          >
            {{ t(`takeapart.parts.${key}.note`) }}
          </span>
        </li>
      </ol>

      <div class="gap-x-xx-lg gap-y-md flex flex-wrap items-end">
        <div
          role="group"
          :aria-label="t('takeapart.controls.module')"
          class="gap-tiny flex flex-wrap"
        >
          <BaseOptionButton
            v-for="id in [null, ...MODULE_IDS]"
            :key="id ?? 'row'"
            :label="id ? t(`takeapart.steps.${id}.label`) : t('takeapart.controls.row')"
            :aria-pressed="shownState.module === id && shownState.view !== 'joint'"
            :class="['w-auto', choiceClass(shownState.module === id && shownState.view !== 'joint')]"
            @click="pickModule(id)"
          />
        </div>
        <div
          role="group"
          :aria-label="t('takeapart.controls.view')"
          class="gap-tiny flex flex-wrap"
        >
          <BaseOptionButton
            v-for="id in VIEWS"
            :key="id"
            :label="t(`takeapart.views.${id}`)"
            :aria-pressed="shownState.view === id"
            :class="['w-auto', choiceClass(shownState.view === id)]"
            @click="pickView(id)"
          />
        </div>
        <label class="gap-tiny flex min-w-[16rem] flex-1 flex-col">
          <span class="text-label text-on-surface-dim font-mono uppercase">{{ t('takeapart.controls.explode') }}</span>
          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            :value="shownState.explode"
            :aria-valuetext="`${Math.round(shownState.explode * 100)}%`"
            :disabled="shownState.view === 'joint'"
            class="h-control accent-accent focus-visible:ring-accent w-full focus-visible:outline-none focus-visible:ring-2"
            @input="choose({ explode: Number(($event.target as HTMLInputElement).value) })"
          />
        </label>
        <BaseOptionButton
          :label="t('takeapart.controls.lights')"
          :aria-pressed="shownState.lit"
          :class="['w-auto', choiceClass(shownState.lit)]"
          @click="choose({ lit: !shownState.lit })"
        />
      </div>
    </div>

    <StepTour
      v-if="!stepsFirst"
      :tour="tour"
      :title="t('takeapart.tour')"
      :labels="stepLabels"
    />
  </div>
</template>
