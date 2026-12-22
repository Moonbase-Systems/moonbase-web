/**
 * When the page is a journey driven by the scroll. Everywhere else it is a plain page with still pictures, so this one
 * condition is shared by the styles (`journey:` in tailwind.config.ts) and the scripts.
 */
export const JOURNEY_QUERY =
  '(min-width: 1024px) and (min-height: 600px) and (prefers-reduced-motion: no-preference) and (scripting: enabled)';

/**
 * Tempo of each film, in frames per height of the window. The length of a chapter follows from it and from the film, so
 * a longer or shorter render needs no other change.
 */
export const FILM_PACE = {
  commander: 40,
  launch: 34,
  docking: 42,
  separation: 45,
  engine: 30,
  course: 62,
  finale: 60,
} as const;

/** Frames per second of the part of a film that repeats by itself. */
export const LOOP_RATE = 24;

/** Scroll for a film that is still one picture, in heights of the window. */
export const STILL_LENGTH = 1.8;

/** The pin of the finale is short, because it is only the end of the page. */
export const FINALE_MAX_LENGTH = 0.9;
