/* The few moves that the chapters are made of. Times are in heights of the window. */
import type { ChapterContext, FilmHandle } from '../models/journey.domain';

const ENTER = 0.18;
const LEAVE = 0.16;

/** Shows an element from `from` to `to`. `null` leaves that end alone: visible from the start, or to the end. */
export const show = (
  { timeline, length, setVisible }: ChapterContext,
  element: HTMLElement,
  from: number | null,
  to: number | null,
): void => {
  if (from !== null) {
    timeline.fromTo(element, { opacity: 0 }, { opacity: 1, duration: ENTER }, from);
    timeline.fromTo(element, { pointerEvents: 'none' }, { pointerEvents: 'auto', duration: 0.001 }, from + ENTER / 2);
  }
  if (to !== null) {
    timeline.to(element, { opacity: 0, duration: LEAVE }, to - LEAVE);
    timeline.set(element, { pointerEvents: 'none' }, to - LEAVE / 2);
  }
  setVisible(element, from === null ? 0 : from + ENTER, to === null ? length : to - LEAVE);
};

/** Uncovers the lines of a large text from left to right, without any color. */
export const reveal = ({ timeline }: ChapterContext, element: HTMLElement, at: number): void => {
  // The margins of the clip leave room for the tails of letters
  element.querySelectorAll('[data-wipe-text]').forEach((text, index) => {
    timeline.fromTo(
      text,
      { clipPath: 'inset(-20% 100% -25% -5%)' },
      { clipPath: 'inset(-20% -5% -25% -5%)', duration: 0.38, ease: 'power2.out' },
      at + index * 0.1,
    );
  });
};

/** The loud version of `reveal`, for one or two places on the page: a block of color runs over each line and leaves the words behind. */
export const wipe = ({ timeline }: ChapterContext, element: HTMLElement, at: number): void => {
  element.querySelectorAll<HTMLElement>('[data-wipe-line]').forEach((line, index) => {
    const start = at + index * 0.1;
    const text = line.querySelector('[data-wipe-text]');
    const block = line.querySelector('[data-wipe-block]');
    timeline
      .fromTo(text, { opacity: 0 }, { opacity: 1, duration: 0.001 }, start + 0.16)
      .fromTo(
        block,
        { scaleX: 0, transformOrigin: '0% 50%' },
        { scaleX: 1, duration: 0.16, ease: 'power2.in', immediateRender: true },
        start,
      )
      .set(block, { transformOrigin: '100% 50%' }, start + 0.16)
      .to(block, { scaleX: 0, duration: 0.2, ease: 'power2.out' }, start + 0.165);
  });
};

/** Plays the film along `marks` of [time, share of the film]. */
export const play = (
  { timeline }: ChapterContext,
  film: FilmHandle,
  marks: readonly (readonly [number, number])[],
): void => {
  film.span = [marks[0]?.[0] ?? 0, marks.at(-1)?.[0] ?? 0];
  const cursor = { share: marks[0]?.[1] ?? 0 };
  const seek = () => film.seek(cursor.share);
  marks.slice(1).forEach(([time, share], index) => {
    const [before] = marks[index] as readonly [number, number];
    timeline.to(cursor, { share, duration: time - before, onUpdate: seek }, before);
  });
  seek();
};

/** A slow move of the camera for a film that is still one picture; a real film moves by itself. */
export const drift = (
  { timeline, length }: ChapterContext,
  film: FilmHandle,
  { scale, origin }: { scale: readonly [number, number]; origin: string },
): void => {
  if (film.frames > 1) return;
  timeline.fromTo(film.element, { scale: scale[0], transformOrigin: origin }, { scale: scale[1], duration: length }, 0);
};
