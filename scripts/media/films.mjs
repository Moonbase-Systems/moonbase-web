/**
 * The films of the front page and where their frames come from, inside $MOONBASE_LANDING_ASSETS.
 *
 * `sources` go from the best to the worst: the first one that is there wins, so a finished render replaces its preview
 * by itself. A source is a video, a picture or a folder of PNG frames. A folder needs `frames`, its full length: without
 * it a render in progress would look finished. Renders come from the folder with grain (8-bit) before the raw one.
 *
 * `still` is the frame that stands for the whole film where nothing moves, as a share of its length. A source too small
 * for it names a better picture in its own `still`.
 *
 * `loop` is the first and the last frame, from 0, that repeat by themselves while the scroll stands between them.
 */
export const FILMS = {
  commander: {
    sources: [
      { path: 'blender/commander/sekwencja-8bit', frames: 124 },
      { path: 'blender/commander/sekwencja', frames: 124 },
      { path: 'blender/commander/podglad/poziom.mp4' },
    ],
    still: 0,
  },
  launch: { sources: [{ path: 'strona/start-zastepnik', frames: 90 }], still: 0.68 },
  docking: {
    sources: [
      { path: 'blender/commander-dok/sekwencja-8bit', frames: 162 },
      { path: 'blender/commander-dok/sekwencja', frames: 162 },
      { path: 'blender/commander-dok/podglad/dokowanie.mp4' },
    ],
    still: 0.66,
  },
  separation: { sources: [{ path: 'blender/kosmos/kadry/separacja.png' }], still: 0.5 },
  engine: {
    sources: [{ path: 'blender/kosmos/kadry/ruch/silnik.mp4', still: 'blender/kosmos/kadry/silnik.png' }],
    still: 0.42,
    loop: [24, 71],
  },
  course: { sources: [{ path: 'blender/kosmos/kadry/kurs.png' }], still: 0.4 },
  finale: { sources: [{ path: 'blender/kosmos/kadry/astronauta.png' }], still: 1 },
};

/** The layers of the Studio interface; the readouts are left out, because their fields are empty. */
export const STUDIO = { folder: 'studio-warstwy', skip: ['odczyty'] };

/** Written by the scene of the docking film. `frames` is the length its frame numbers refer to. */
export const DOCKING = { notes: 'blender/commander-dok/punkty.json', frames: 162 };
