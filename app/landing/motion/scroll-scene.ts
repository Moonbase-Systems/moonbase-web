/* A part of the page whose picture sticks to the window while the scroll moves its time. */
import { createHold, type HoldOptions } from './hold';
import { type ScrollStop, snapAhead } from './snap';

type Gsap = (typeof import('./gsap'))['gsap'];
type ScrollTrigger = NonNullable<gsap.core.Tween['scrollTrigger']>;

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
  /** A stop that a fast wheel must not miss. */
  hold?: HoldOptions;
  onMove: (time: number) => void;
};

/** How long the picture trails behind the wheel, in seconds. */
const TRAIL = 0.35;
/** Pixels in a line, for browsers whose wheel counts lines. */
const LINE = 33;
/** Texts that open and pictures that arrive change the height of the page below and above. */
const SETTLE = 150;

/** The wheel is only stopped at the place itself; everywhere else the browser scrolls as it always does. */
const holdScroll = (options: HoldOptions, range: ScrollTrigger, length: number, gsap: Gsap) => {
  const hold = createHold(options);
  const toTime = (y: number) => ((y - range.start) / (range.end - range.start)) * length;
  const goal = () => Math.round(range.start + (options.at / length) * (range.end - range.start));
  let glide: gsap.core.Tween | null = null;

  const arrive = () => {
    if (glide?.isActive() || window.scrollY === goal()) return;
    const place = { y: window.scrollY };
    glide = gsap.to(place, {
      y: goal(),
      duration: 0.35,
      ease: 'power2.out',
      onUpdate: () => window.scrollTo({ top: place.y, behavior: 'instant' }),
    });
  };
  const onWheel = (event: WheelEvent) => {
    // Zooming with the wheel, or a wheel that something else has used
    if (event.ctrlKey || event.defaultPrevented || !event.deltaY) return;
    const pixels = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? event.deltaY * LINE : event.deltaY;
    const step = toTime(window.scrollY + pixels) - toTime(window.scrollY);
    if (!hold.wheel(toTime(window.scrollY), step, performance.now())) {
      glide?.kill();
      return;
    }
    event.preventDefault();
    arrive();
  };
  const onScroll = () => {
    if (hold.scroll(toTime(window.scrollY), performance.now())) arrive();
  };
  window.addEventListener('wheel', onWheel, { passive: false });
  window.addEventListener('scroll', onScroll, { passive: true });
  return () => {
    glide?.kill();
    window.removeEventListener('wheel', onWheel);
    window.removeEventListener('scroll', onScroll);
  };
};

export const createScrollScene = async (scene: ScrollSceneOptions): Promise<() => void> => {
  const { gsap, ScrollTrigger } = await import('./gsap');
  const { trigger, start, end, length, stops, hold, onMove } = scene;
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

  const letGo = hold && scrollTrigger ? holdScroll(hold, scrollTrigger, length, gsap) : undefined;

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
    letGo?.();
    window.clearTimeout(timer);
    observer.disconnect();
    scrollTrigger?.kill();
    tween.kill();
  };
};
