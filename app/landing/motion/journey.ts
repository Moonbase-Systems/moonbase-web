import type { gsap as Gsap } from 'gsap';

import type { ChapterContext, JourneyChapter } from '../models/journey.domain';
import { clamp } from '../utils/film.utils';

/** How long the picture trails behind the scroll, in seconds. */
const TRAIL = 0.09;
/** A longer jump (a link, the End key) goes there at once instead of racing through every film. */
const JUMP = 2.5;
const SETTLED = 0.0004;
/** A film is ready this long before its part of a chapter, in heights of the window. */
const READY = 0.3;

type JourneyOptions = {
  gsap: typeof Gsap;
  root: HTMLElement;
  chapters: JourneyChapter[];
  onMove: () => void;
};

type Scene = {
  chapter: JourneyChapter;
  stage: HTMLElement;
  timeline: gsap.core.Timeline;
  steps: ((time: number) => void)[];
  cleanups: (() => void)[];
  undo: gsap.Context;
  visible: Map<HTMLElement, readonly [number, number]>;
  start: number;
  length: number;
};

/**
 * One clock for the whole page. Every chapter is a tall section whose picture is fixed to the window while the clock is
 * inside it. All pictures follow the same smoothed position, so two chapters can never show at once by accident.
 */
export const createJourney = ({ gsap, root, chapters, onMove }: JourneyOptions) => {
  let scenes: Scene[] = [];
  let time = 0;
  let unit = window.innerHeight;
  let current: Scene | null = null;
  let isStale = true;

  const position = () => (window.scrollY - root.offsetTop) / unit;

  const build = (chapter: JourneyChapter): Scene => {
    const stage = chapter.root.querySelector<HTMLElement>('[data-stage]');
    if (!stage) throw new Error('A chapter has no stage.');
    const scene: Scene = {
      chapter,
      stage,
      timeline: gsap.timeline({ paused: true, defaults: { ease: 'none' } }),
      steps: [],
      cleanups: [],
      undo: gsap.context(() => undefined),
      visible: new Map(),
      start: chapter.root.offsetTop / unit,
      length: chapter.root.offsetHeight / unit,
    };
    const context: ChapterContext = {
      gsap,
      stage,
      timeline: scene.timeline,
      length: scene.length,
      film: (id) => {
        const film = [...chapter.films].find((handle) => handle.id === id);
        if (!film) throw new Error(`The chapter has no film ${id}.`);
        return film;
      },
      find: (selector) => {
        const element = stage.querySelector<HTMLElement>(selector);
        if (!element) throw new Error(`The chapter has no ${selector}.`);
        return element;
      },
      onStep: (step) => void scene.steps.push(step),
      onEnd: (cleanup) => void scene.cleanups.push(cleanup),
      setVisible: (element, from, to) => scene.visible.set(element, [from, to]),
    };
    scene.undo.add(() => chapter.build(context));
    return scene;
  };

  const tearDown = () => {
    for (const { stage, timeline, undo, cleanups } of scenes) {
      timeline.revert();
      undo.revert();
      cleanups.forEach((cleanup) => cleanup());
      delete stage.dataset.active;
    }
    scenes = [];
    current = null;
  };

  const rebuild = () => {
    tearDown();
    unit = window.innerHeight;
    scenes = [...chapters].sort((a, b) => a.root.offsetTop - b.root.offsetTop).map(build);
    isStale = false;
  };

  const render = (seconds: number) => {
    const next = scenes.findLast((scene) => time >= scene.start) ?? scenes[0];
    const index = next ? scenes.indexOf(next) : -1;
    const under = next && time - next.start < next.chapter.overlap ? scenes[index - 1] : undefined;

    for (const scene of scenes) {
      const local = clamp(time - scene.start, 0, scene.length);
      const state = scene === next ? 'on' : scene === under ? 'under' : undefined;
      if (scene.stage.dataset.active !== state) {
        if (state) scene.stage.dataset.active = state;
        else delete scene.stage.dataset.active;
      }
      scene.timeline.time(Math.min(local, scene.timeline.duration()));
      if (state) scene.steps.forEach((step) => step(local));

      for (const film of scene.chapter.films) {
        const [from, to] = film.span ?? [0, scene.length];
        const distance = Math.max(scene.start + from - time, time - scene.start - to, 0);
        film.place(distance, state !== undefined && distance <= READY, seconds);
      }
    }
    current = next ?? null;
  };

  const placeLoops = ({ chapter }: Scene, seconds: number) =>
    chapter.films.forEach((film) => {
      if (film.loop) film.place(0, true, seconds);
    });

  const tick = (seconds: number, delta: number) => {
    if (isStale) {
      rebuild();
      time = position();
      render(seconds);
      onMove();
      return;
    }
    const target = position();
    const gap = target - time;
    if (Math.abs(gap) < SETTLED) {
      // Loops keep playing while the page stands still
      if (current) placeLoops(current, seconds);
      return;
    }
    time = Math.abs(gap) > JUMP ? target : time + gap * (1 - Math.exp(-delta / 1000 / TRAIL));
    if (Math.abs(target - time) < SETTLED) time = target;
    render(seconds);
    onMove();
  };

  /* A link that has the focus but is still ahead: the page goes where it can be seen. */
  const onFocus = ({ target }: FocusEvent) => {
    if (!(target instanceof HTMLElement) || !target.matches(':focus-visible')) return;
    for (const { visible, start } of scenes) {
      for (const [element, [from, to]] of visible) {
        if (!element.contains(target)) continue;
        const local = position() - start;
        if (local >= from && local <= to) return;
        window.scrollTo({ top: root.offsetTop + (start + from) * unit + 1, behavior: 'instant' });
        return;
      }
    }
  };

  const onResize = () => {
    isStale = true;
  };

  rebuild();
  time = position();
  render(0);
  onMove();
  gsap.ticker.add(tick);
  // Widths of texts are measured, so they have to be right
  void document.fonts.ready.then(onResize);
  window.addEventListener('resize', onResize);
  root.addEventListener('focusin', onFocus);

  return {
    dispose: () => {
      gsap.ticker.remove(tick);
      window.removeEventListener('resize', onResize);
      root.removeEventListener('focusin', onFocus);
      tearDown();
      chapters.forEach(({ films }) => films.forEach((film) => film.place(Infinity, false, 0)));
    },
  };
};

export type Journey = ReturnType<typeof createJourney>;
