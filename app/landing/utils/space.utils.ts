/** What the page shows at a point of the window: nothing, a text, or something that nothing may fly over. */
export type Space = 'empty' | 'text' | 'taken';

/** Films, pictures, controls and panels. */
const TAKEN =
  '.anomaly, .engine, .astronaut, .studio, header, nav:not(.landing-rail), footer, img, canvas, video, svg, button, a.border, input, .bg-surface';

export const spaceAt = (x: number, y: number): Space => {
  const element = document.elementFromPoint(x, y);
  if (!element) return 'taken';
  const taken = element.closest(TAKEN);
  // The page itself has the colour of a panel
  if (taken && !taken.matches('[data-landing-page]')) return 'taken';
  const hasText = [...element.childNodes].some((node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim());
  return hasText ? 'text' : 'empty';
};
