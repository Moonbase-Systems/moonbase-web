/* The interface of Studio comes apart into its layers, each one is introduced, all of it steps aside for the title and then flies away. */
import { STUDIO_LAYERS, STUDIO_SIZE } from '../constants/media';
import { STUDIO_EXITS, STUDIO_MOVES, STUDIO_NOTE_PLACES, STUDIO_NOTES, STUDIO_PERSPECTIVE } from '../constants/studio';
import type { ChapterContext } from '../models/journey.domain';

type StudioTimes = {
  apart: number;
  notes: number;
  noteStep: number;
  aside: number;
  title: number;
  away: number;
  end: number;
};

const GAP = 16;

export const playStudioLayers = (context: ChapterContext, locale: 'pl' | 'en', times: StudioTimes): void => {
  const { gsap, timeline, find, stage, onStep, onEnd } = context;
  const object = find('[data-studio-object]');
  // Size of one pixel of the interface in the window
  const scale = object.offsetWidth / STUDIO_SIZE.width;
  const layer = (id: string) => find(`[data-layer="${id}"]`);
  const at = (values: readonly number[]) => {
    const [x = 0, y = 0, z = 0] = values.map((value) => value * scale);
    return { x, y, z };
  };

  gsap.set(object, { transformPerspective: STUDIO_PERSPECTIVE * scale, transformOrigin: '50% 50%' });

  const apart = times.notes - times.apart;
  timeline.fromTo(
    object,
    { rotationX: 0, rotationY: 0, rotation: 0, x: 0, y: 0, z: 0 },
    { rotationX: 16, rotationY: -32, rotation: 3, ...at([20, 20, -900]), duration: apart, ease: 'power2.inOut' },
    times.apart,
  );
  for (const [id, { apart: place }] of Object.entries(STUDIO_MOVES)) {
    const element = layer(id);
    timeline.fromTo(
      element,
      { x: 0, y: 0, z: 0 },
      { ...at(place), duration: apart * 0.93, ease: 'power2.inOut' },
      times.apart + apart * 0.07,
    );
    const plate = element.querySelector('[data-plate]');
    if (plate)
      timeline.fromTo(plate, { opacity: 0 }, { opacity: 1, duration: apart * 0.2 }, times.apart + apart * 0.07);
  }

  // The camera walks slowly around the object while the notes come in
  timeline.to(
    object,
    { rotationY: -22, rotationX: 12, duration: times.aside - times.notes, ease: 'sine.inOut' },
    times.notes,
  );
  timeline
    .to(object, { ...at([900, 0, -2500]), duration: times.title - times.aside, ease: 'power2.inOut' }, times.aside)
    .to(object, { rotationY: -30, rotationX: 16, duration: times.end - times.title, ease: 'sine.inOut' }, times.title);

  const notes = STUDIO_NOTES.map((id, index) => {
    const place = STUDIO_NOTE_PLACES[id];
    const text = find(`[data-note="${id}"]`);
    const line = find(`[data-note-line="${id}"]`);
    const point = find(`[data-note-point="${id}"]`);
    const drawn = { length: 0 };
    const start = times.notes + index * times.noteStep;
    const target = layer(place.layer);
    const z = STUDIO_MOVES[place.layer].apart[2] * scale;

    timeline
      .fromTo([point, line], { opacity: 0 }, { opacity: 1, duration: 0.04 }, start)
      .to(drawn, { length: 1, duration: 0.2, ease: 'power2.out' }, start)
      .fromTo(text, { opacity: 0 }, { opacity: 1, duration: 0.15 }, start + 0.14)
      // The layer in question steps towards the camera and back
      .to(target, { z: z + 90 * scale, duration: 0.18, ease: 'sine.inOut' }, start + 0.05)
      .to(target, { z, duration: 0.18, ease: 'sine.inOut' }, start + 0.42)
      .to([text, line, point], { opacity: 0, duration: 0.15 }, times.aside - 0.1);

    const box = STUDIO_LAYERS[locale].find((item) => item.id === place.layer);
    if (!box) throw new Error(`Studio has no layer ${place.layer}.`);
    return { ...place, text, line, point, share: place.point, drawn, target, box, width: text.offsetWidth };
  });

  /* Computed from the values of GSAP, so no step of the scroll has to read the layout. */
  const value = (element: HTMLElement, name: string) => Number(gsap.getProperty(element, name));
  const onScreen = ({ box, share, target }: (typeof notes)[number]) => {
    const matrix = new DOMMatrix();
    matrix.m34 = -1 / (STUDIO_PERSPECTIVE * scale);
    matrix.translateSelf(value(object, 'x'), value(object, 'y'), value(object, 'z'));
    // The order of a GSAP transform: rotate, rotateY, rotateX
    matrix.rotateSelf(0, 0, value(object, 'rotation'));
    matrix.rotateSelf(0, value(object, 'rotationY'), 0);
    matrix.rotateSelf(value(object, 'rotationX'), 0, 0);
    const { x, y, w } = matrix.transformPoint(
      new DOMPoint(
        (box.x + share[0] * box.width - STUDIO_SIZE.width / 2) * scale + value(target, 'x'),
        (box.y + share[1] * box.height - STUDIO_SIZE.height / 2) * scale + value(target, 'y'),
        value(target, 'z'),
      ),
    );
    return [stage.offsetWidth / 2 + x / w, stage.offsetHeight / 2 + y / w] as const;
  };

  const drawLines = () => {
    for (const note of notes) {
      const [x, y] = onScreen(note);
      const left = note.place[0] * stage.offsetWidth;
      const top = note.place[1] * stage.offsetHeight;
      const [endX, endY] = {
        left: [left - GAP, top + GAP / 2],
        right: [left + note.width + GAP, top + GAP / 2],
        top: [left + GAP * 2, top - GAP / 2],
      }[note.side] as [number, number];
      const angle = Math.atan2(endY - y, endX - x);
      const length = Math.hypot(endX - x, endY - y) * note.drawn.length;
      gsap.set(note.point, { x, y });
      gsap.set(note.text, { x: left, y: top });
      gsap.set(note.line, { x, y, rotation: `${angle}rad`, scaleX: length / 100 });
    }
  };
  onStep((time) => {
    if (time > times.notes - 0.1 && time < times.aside + 0.1) drawLines();
  });

  onEnd(() => {
    gsap.set(
      notes.flatMap(({ text, line, point }) => [text, line, point]),
      { clearProps: 'all' },
    );
  });

  STUDIO_EXITS.forEach((id, index) => {
    const { apart: place, away } = STUDIO_MOVES[id];
    const start = times.away + index * 0.045;
    const duration = times.end - times.away - STUDIO_EXITS.length * 0.045;
    timeline
      .to(layer(id), { ...at(place.map((axis, i) => axis + (away[i] ?? 0))), duration, ease: 'power2.in' }, start)
      .to(layer(id), { opacity: 0, duration: duration * 0.35 }, start + duration * 0.65);
  });
};
