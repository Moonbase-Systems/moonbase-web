/* A part of the page whose picture sticks to the window while the scroll moves its time. */
import { type ScrollStop, snapAhead } from './snap';

export type ScrollSceneOptions = {
  /** The tall section. Its stage sticks by CSS, so nothing is pinned and the page keeps its height. */
  trigger: HTMLElement;
  /** Where the scene starts and ends, as in ScrollTrigger. */
  start: string;
  end: string;
  /** Length of the scene in its own units. */
  length: number;
  /** Moments at which the scroll gently comes to rest. */
  stops?: readonly ScrollStop[];
  onMove: (time: number) => void;
};

/** How long the picture trails behind the wheel, in seconds. */
const TRAIL = 0.35;
/** Texts that open and pictures that arrive change the height of the page below and above. */
const SETTLE = 150;

export const createScrollScene = async (scene: ScrollSceneOptions): Promise<() => void> => {
  const { gsap, ScrollTrigger } = await import('./gsap');
  const { trigger, start, end, length, stops, onMove } = scene;
  const clock = { time: 0 };

  const tween = gsap.to(clock, {
    time: length,
    duration: 1,
    ease: 'none',
    onUpdate: () => onMove(clock.time),
    scrollTrigger: {
      trigger,
      start,
      end,
      scrub: TRAIL,
      ...(stops && {
        snap: {
          snapTo: (value: number, self?: { direction: number }) =>
            snapAhead(value * length, self?.direction ?? 1, stops) / length,
          delay: 0.03,
          duration: { min: 0.35, max: 0.9 },
          // Goes on from the speed of the wheel instead of starting again
          ease: 'power2.out',
          inertia: false,
          directional: false,
        },
      }),
    },
  });

  // Opened in the middle of the page: there at once, without a run through the whole film
  const { scrollTrigger } = tween;
  const progress = scrollTrigger?.progress ?? 0;
  scrollTrigger?.getTween()?.progress(1);
  tween.progress(progress);
  onMove(progress * length);

  let timer = 0;
  let height = document.body.offsetHeight;
  const observer = new ResizeObserver(() => {
    if (document.body.offsetHeight === height) return;
    height = document.body.offsetHeight;
    window.clearTimeout(timer);
    timer = window.setTimeout(() => ScrollTrigger.refresh(), SETTLE);
  });
  observer.observe(document.body);

  return () => {
    window.clearTimeout(timer);
    observer.disconnect();
    scrollTrigger?.kill();
    tween.kill();
  };
};
