/**
 * When the page is a journey driven by the scroll. Everywhere else it is a plain page with still pictures, so this one
 * condition is shared by the styles (`journey:` in tailwind.config.ts) and the scripts.
 */
export const JOURNEY_QUERY =
  '(min-width: 1024px) and (min-height: 600px) and (prefers-reduced-motion: no-preference) and (scripting: enabled)';

/**
 * How much scroll each film takes, in heights of the window. This is the tempo of its chapter. It does not follow from
 * the number of frames, so a preview with every second frame and the finished render scroll in the same way.
 */
export const FILM_LENGTH = {
  commander: 3.1,
  launch: 3.4,
  docking: 3.8,
  separation: 2.6,
  /** From the nozzle to the running engine, and from there to the engine that went out. */
  engine: { flyOut: 0.8, shutDown: 0.8 },
  course: 2.3,
  /** Short, because it is only the end of the page. */
  finale: 0.9,
} as const;

/** How long the part of a film that repeats by itself takes, in seconds. */
export const LOOP_SECONDS = 2;
