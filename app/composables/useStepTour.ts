import {
  useElementVisibility,
  useEventListener,
  useMounted,
  usePreferredReducedMotion,
  useRafFn,
  useStorage,
} from '@vueuse/core';

import { isRenderMode } from '~/utils/render-mode';
import { createStepTour, type StepTour, type TourMode, type TourStep } from '~/utils/step-tour';

/** One preference for all panels: who switches one to manual does not want the others to move either. */
const MODE_KEY = 'moonbase-step-tour';

/** Share of the panel that must be on the screen before the tour plays. */
const VISIBLE_SHARE = 0.35;

interface UseStepTourOptions<Id extends string> {
  /** Names the panel for the capture scripts. */
  id: string;
  steps: readonly TourStep<Id>[];
  /** The panel. Input inside it hands the tour over to the visitor. */
  root: Readonly<Ref<HTMLElement | null>>;
  /** The tour waits until this is true, for a panel that loads its scene late. */
  ready?: Readonly<Ref<boolean>>;
}

type TourHandle = Pick<StepTour, 'seek' | 'timeline'>;

declare global {
  interface Window {
    /** Set only when the page is opened with `?render`: capture scripts drive the tours from here. */
    __stepTours?: Record<string, TourHandle>;
  }
}

/**
 * Numbered steps that play by themselves until the visitor takes over.
 *
 * Draw the panel from `frame` (or `time`) only. A panel that uses the wheel or a touch drag for itself calls `takeOver`
 * from that handler: scrolling the page past the panel uses the same events and must not stop the tour.
 */
export function useStepTour<Id extends string>({ id, steps, root, ready }: UseStepTourOptions<Id>): StepTour<Id> {
  const mounted = useMounted();
  const motion = usePreferredReducedMotion();
  const mode = useStorage<TourMode>(MODE_KEY, 'auto', undefined, { initOnMounted: true });
  const external = ref(false);
  // The server does not know the preference, so the first client render must not use it either.
  const reducedMotion = computed(() => mounted.value && motion.value === 'reduce');

  const tour = createStepTour({ steps, mode, reducedMotion, external });

  const visible = useElementVisibility(root, { threshold: VISIBLE_SHARE });
  const clock = useRafFn(({ timestamp }) => tour.tick(timestamp), { immediate: false });

  watch(
    () => visible.value && !external.value && (ready?.value ?? true),
    (running) => {
      if (running) {
        clock.resume();
      } else {
        clock.pause();
      }
    },
  );

  onMounted(() => {
    if (!isRenderMode()) {
      return;
    }
    external.value = true;
    root.value?.setAttribute('data-step-tour', id);
    window.__stepTours = { ...window.__stepTours, [id]: { seek: tour.seek, timeline: tour.timeline } };
  });

  const passive = { capture: true, passive: true };

  useEventListener(root, ['click', 'scroll'], () => tour.takeOver(), passive);
  useEventListener(
    root,
    ['pointerdown', 'pointermove'],
    (event: PointerEvent) => {
      // A finger on the panel is usually scrolling the page. A tap arrives as a click.
      if (event.pointerType !== 'touch' && event.buttons > 0) {
        tour.takeOver();
      }
    },
    passive,
  );
  useEventListener(
    root,
    'keydown',
    (event: KeyboardEvent) => {
      tour.takeOver();

      if ((event.key !== ' ' && event.key !== 'Enter') || !(event.target instanceof Element)) {
        return;
      }
      if (event.repeat) {
        event.preventDefault();
        return;
      }
      // A usable control answers the key itself. Everywhere else in the panel the key runs the next step.
      if (!event.target.closest('a, button:not([aria-disabled="true"]), input, select, textarea')) {
        event.preventDefault();
        tour.next();
      }
    },
    { capture: true },
  );

  return tour;
}
