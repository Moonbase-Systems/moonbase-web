/**
 * When films follow the scroll and sections stick to the window. Everywhere else the page is a plain one with still
 * pictures. The same condition is written in the styles of LandingLaunch.vue and LandingEngine.vue.
 */
export const MOTION_QUERY =
  '(min-width: 1024px) and (min-height: 600px) and (prefers-reduced-motion: no-preference) and (scripting: enabled)';

/** The 3D models need room, not motion: the Commander works also for a visitor who wants less of it. */
export const MODEL_QUERY = '(min-width: 1024px)';

/** How long the part of a film that repeats by itself takes, in seconds. */
export const LOOP_SECONDS = 2;
