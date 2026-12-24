/**
 * The films and the other media of the front page, and where they come from, inside $MOONBASE_LANDING_ASSETS.
 *
 * Frames are counted from 1, in the numbers of the finished render. Every place in a film is given in them (`to`,
 * `still`, `loop`), and landing.mjs stores for each film the time that its frames cover. So a preview with every third
 * frame, the finished render and the hologram that belongs to it all stay together.
 *
 * `sources` go from the best to the worst: the first complete one wins, so a finished render replaces its preview by
 * itself. A source is a video, or a folder of PNG frames. `last` is the number of the last frame of the render; without
 * it a render in progress would look finished. When only every second, third or fourth frame is there, and those reach the
 * end, the film is made from them. `step` is for previews that hold every second frame but are numbered 1, 2, 3.
 * `whole` is for a film with cuts, which would lose them that way: all of its frames or none.
 * Renders come from the folder with grain (8-bit) before the raw one. A source too small for the still picture names a
 * better one in its own `still`.
 *
 * `to` drops the end of a render that the page does not show. `loop` is the part that repeats by itself; it may stand in the
 * middle. `cuts` are the first frames of the shots after the first one. `seams` are the colors of the first and the last
 * frame, where the film hands over to the page or to another film.
 * `quality` of the frames is 55 unless the film says otherwise: dark pictures look the same with less.
 *
 * `alpha` is a folder of silhouettes, white on black: they become the transparency of the film, and the film is cut to
 * the part of the picture where they ever are. `over` names the film that lies under it, for the video, which has no
 * transparency.
 */
export const FILMS = {
  anomaly: {
    sources: [
      { path: 'blender/anomalia/sekwencja-8bit', last: 216 },
      { path: 'blender/anomalia/podglad-strona', last: 216 },
    ],
    whole: true,
    // From the side until 84, before the camera until 180, then from the side again
    cuts: [85, 181],
    quality: 48,
    loop: [85, 180],
    still: 110,
    seams: ['#050004', '#050004'],
  },
  engine: {
    sources: [
      { path: 'blender/kosmos/sekwencja-8bit/silnik', last: 96 },
      { path: 'blender/kosmos/kadry/ruch/silnik.mp4', last: 96, still: 'blender/kosmos/kadry/silnik.png' },
    ],
    // Then the engine goes out
    to: 72,
    quality: 48,
    still: 49,
    loop: [25, 72],
  },
  astronaut: {
    sources: [
      { path: 'hologramy/astronauta-skok/klatki/8', last: 168 },
      {
        path: 'hologramy/astronauta-skok/praca/podglad/8',
        last: 72,
        still: 'hologramy/astronauta-skok/klatki/8/0072.png',
      },
    ],
    // The highest point; from there he hovers
    still: 72,
    loop: [73, 168],
  },
  astronautHologram: {
    sources: [{ path: 'hologramy/astronauta-skok/klatki-hologram', last: 168 }],
    loop: [73, 168],
    alpha: 'hologramy/astronauta-skok/klatki-sylwetka',
    over: 'astronaut',
  },
};

/**
 * The layers of the Studio interface, one folder per section. `skip` leaves out layers that the page does not show, such
 * as the readouts of the editor, whose fields are empty. A layer with a sharper copy (`ostry` in uklad.json) uses it: the
 * page shows that one larger than life. `film` plays on the picture of a monitor.
 */
export const STUDIOS = {
  studio: { folder: 'studio-warstwy', skip: ['odczyty'] },
  virtualStudio: { folder: 'studio-wirtualne-warstwy', skip: [], film: 'film/start.mp4' },
};

/** Line models are pairs of points in 16 bits; `groups`, `scale` and `offset` of their notes go to the manifest. */
export const MODELS = {
  rocket: {
    lines: 'rakieta/gotowe/saturn-v.json',
    textured: 'hologramy/rakieta/rakieta-moonbase.glb',
    /**
     * The view of the accepted layout: degrees around the axis of the rocket, towards the viewer and to the right, the
     * distance in heights of the rocket and the vertical angle of the lens. The page starts from the same numbers.
     */
    view: { turn: 54, pitch: 17.2, roll: 28.6, distance: 2.6, fov: 20.4 },
  },
  engine: {
    lines: 'hologramy/silnik/silnik.json',
    camera: 'hologramy/silnik/silnik-kamera.json',
    /** The camera and the engine stand still in the loop, so one frame of it is enough. */
    frame: 25,
  },
  /** In meters, the front towards -Z. The lines lie on the same edges. */
  car: {
    lines: 'smaczki/auto/auto-linie.json',
    textured: 'smaczki/auto/auto.glb',
  },
};

/** Pictures made of layers of one size, each moved by `at` pixels. */
export const PICTURES = {
  /** The Commander as the 3D model shows it at the start, with camera 2 on the air. */
  commander: {
    layers: [
      'layout2/img/p-baza.webp',
      'layout2/img/p-ekran1.webp',
      'layout2/img/p-klawisz1.webp',
      // The faders stand in the middle there: moved to 72, 38 and 80, where the page starts
      { path: 'layout2/img/p-suwak0.webp', at: [11, -13] },
      { path: 'layout2/img/p-suwak1.webp', at: [-6, 7] },
      { path: 'layout2/img/p-suwak2.webp', at: [14, -18] },
    ],
  },
};
