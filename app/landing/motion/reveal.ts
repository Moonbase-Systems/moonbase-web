/* Entrances of the page. What the visitor already sees is never hidden again. */
import type { ScrollSceneContext } from '../models/motion.domain';

/** Share of the window height that the top of an element has to pass to come in. */
const REVEAL_LINE = 0.85;

/* The end leaves room around the element: a clip along its edges would cut accents, descenders and brackets. */
const CLIP_HIDDEN = 'inset(-10% -5% 100% -5%)';
const CLIP_SHOWN = 'inset(-10% -5% -15% -5%)';

/**
 * Whether the element is on the screen or above it. With a hash in the address the page may still be on its way:
 * the pin of the launch pushes the target down and `loadMotion` jumps after it, so the target counts as the screen.
 */
export const isPastRevealLine = (element: HTMLElement): boolean => {
  const line = window.innerHeight * REVEAL_LINE;
  const top = element.getBoundingClientRect().top;
  if (top < line) return true;

  const target = document.getElementById(window.location.hash.slice(1));
  if (!target) return false;
  const fromTarget = top - target.getBoundingClientRect().top;
  return fromTarget >= 0 && fromTarget < line;
};

/** Uncovers each target from its top edge once it scrolls in; the ones that come in together follow each other. */
export const revealOnScroll = (
  { gsap, ScrollTrigger }: ScrollSceneContext,
  targets: HTMLElement[],
  stagger = 0.08,
): void => {
  const waiting = targets.filter((target) => !isPastRevealLine(target));
  if (waiting.length === 0) return;

  // Created up front, not in onEnter: this way the revert of the scene also covers a tween in progress.
  const tweens = new Map<Element, gsap.core.Tween>(
    waiting.map((target) => [
      target,
      gsap.fromTo(
        target,
        { clipPath: CLIP_HIDDEN, y: 24 },
        {
          clipPath: CLIP_SHOWN,
          y: 0,
          duration: 0.8,
          ease: 'power3.out',
          paused: true,
          immediateRender: true,
          clearProps: 'clipPath,transform',
        },
      ),
    ]),
  );

  ScrollTrigger.batch(waiting, {
    start: `top ${REVEAL_LINE * 100}%`,
    once: true,
    onEnter: (entered) =>
      entered.forEach((target, index) => {
        tweens
          .get(target)
          ?.delay(index * stagger)
          .restart(true);
      }),
  });
};
