/**
 * The films of the front page and where their frames come from, inside $MOONBASE_LANDING_ASSETS.
 *
 * `sources` go from the best to the worst: the first one that is there wins, so a finished render replaces its preview
 * by itself. A source is a video, a picture or a folder of PNG frames, of any size and with any number of frames; every
 * second or third frame is enough. A folder needs `last`, the number of its last frame: without it a render in progress
 * would look finished. Renders come from the folder with grain (8-bit) before the raw one.
 *
 * `seams` are the colors of the first and the last frame, where one film hands over to the next.
 *
 * `still` is the frame that stands for the whole film where nothing moves, as a share of its length. A source too small
 * for it names a better picture in its own `still`.
 *
 * `loop` is the part, as shares of the film, that repeats by itself while the scroll stands in it.
 */
export const FILMS = {
  commander: {
    sources: [
      { path: 'blender/commander/sekwencja-8bit', last: 124 },
      { path: 'blender/commander/sekwencja', last: 124 },
      { path: 'blender/commander/podglad/klatki', last: 124 },
    ],
    still: 0,
    seams: [undefined, '#ffffff'],
  },
  launch: {
    sources: [
      { path: 'blender/start/sekwencja-8bit', last: 144 },
      { path: 'blender/start/podglad/klatki', last: 68 },
    ],
    still: 0.7,
    seams: ['#ffffff', undefined],
  },
  docking: {
    sources: [
      { path: 'blender/commander-dok/sekwencja-8bit', last: 162 },
      { path: 'blender/commander-dok/sekwencja', last: 162 },
      { path: 'blender/commander-dok/podglad/klatki', last: 162 },
    ],
    still: 0.66,
    seams: ['#050004', '#050004'],
  },
  separation: { sources: [{ path: 'blender/kosmos/kadry/separacja.png' }], still: 0.5 },
  engine: {
    sources: [{ path: 'blender/kosmos/kadry/ruch/silnik.mp4', still: 'blender/kosmos/kadry/silnik.png' }],
    still: 0.42,
    loop: [24 / 95, 71 / 95],
  },
  course: { sources: [{ path: 'blender/kosmos/kadry/kurs.png' }], still: 0.4 },
  finale: {
    sources: [{ path: 'blender/kosmos/podglad/astro.mp4', still: 'blender/kosmos/kadry/astronauta.png' }],
    still: 1,
  },
};

/** The layers of the Studio interface; the readouts are left out, because their fields are empty. */
export const STUDIO = { folder: 'studio-warstwy', skip: ['odczyty'] };

/** Written by the scene of the docking film. `frames` is the length its frame numbers refer to. */
export const DOCKING = { notes: 'blender/commander-dok/punkty.json', frames: 162 };
