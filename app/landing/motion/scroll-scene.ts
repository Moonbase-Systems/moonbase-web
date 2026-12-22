/* A part of the page whose picture sticks to the window while the scroll moves its time. */
import { snapAhead } from './snap';

export type ScrollSceneOptions = {
  /** The tall section. Its stage sticks by CSS, so nothing is pinned and the page keeps its height. */
  trigger: HTMLElement;
  /** Where the scene starts and ends, as in ScrollTrigger. */
  start: string;
  end: string;
  /** Length of the scene in its own units. */
  length: number;
  /** Moments at which the scroll gently comes to rest. */
  stops?: readonly number[];
  /** How far before a stop it is already caught. */
  reach?: number;
  onMove: (time: number) => void;
};

/** How long the picture trails behind the wheel, in seconds. */
const TRAIL = 0.35;
/** Texts that open and pictures that arrive change the height of the page below and above. */
const SETTLE = 150;

export const createScrollScene = async (scene: ScrollSceneOptions): Promise<() => void> => {
  const { gsap, ScrollTrigger } = await import('./gsap');
  const { trigger, start, end, length, stops, reach = 0.3, onMove } = scene;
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
            snapAhead(value * length, self?.direction ?? 1, stops, reach) / length,
          delay: 0.12,
          duration: { min: 0.3, max: 0.7 },
          ease: 'power2.inOut',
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
