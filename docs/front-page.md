# Front page

How the page at `/` and `/en` is built, where its parts are, how to change its films and models, and why it looks the
way it does. The code is the truth: when this file and the code disagree, fix this file.

The page is one route of this Nuxt app. Its code is in `app/landing/`, apart from the Commander pages.
`app/pages/index.vue` puts the sections together and `app/layouts/landing.vue` adds the header and the footer.

## Sections

In the order of the page. Files are in `app/landing/components/`, sections in `landing-sections/` unless named
otherwise.

| Anchor              | Component                            | What it shows                                                                          |
| ------------------- | ------------------------------------ | -------------------------------------------------------------------------------------- |
| top of the page     | `LandingHero`                        | Title, three product cards, the hologram of the rocket (`landing-hero-rocket`)         |
| none                | `landing-anomaly/LandingAnomaly`     | Film: an astronaut falls out of an anomaly, a close-up of the helmet, a second anomaly |
| `#dlaczego`         | `LandingReasons`                     | Six advantages, each a link to the section that proves it                              |
| `#system`           | `LandingSystem`                      | Four steps from camera to viewer                                                       |
| `#studio`           | `LandingStudio`                      | The scene editor pulled apart into layers                                              |
| `#wirtualne-studio` | `LandingVirtualStudio`               | The virtual studio pulled apart, a rocket launch on the Program monitor                |
| `#realizator`       | `LandingDirector`                    | The automatic director: a cactus whose hologram shows five shots, cameras to click     |
| `#dzwiek`           | `LandingSound`                       | Four effects to switch, a sample wave before and after                                 |
| `#bridge`           | `LandingBridge`, `landing-engine`    | Film: the camera flies out of the engine nozzle                                        |
| `#awarie`           | `LandingOutage`                      | Switch parts off, the stream clock goes on                                             |
| `#download`         | `LandingDownload`                    | Bridge files and the numbers of a two-hour run                                         |
| `#commander`        | `LandingCommander`                   | The Commander as a 3D model with keys and faders that work (`landing-commander-model`) |
| `#porownanie`       | `LandingComparison`                  | Desktop software, cloud studio, Moonbase; no company names                             |
| `#pytania`          | `LandingQuestions`                   | Questions                                                                              |
| `#baza`             | `LandingFinale`, `landing-astronaut` | Film: the leap on the Moon, last buttons                                               |

Over the whole page, also placed in `app/pages/index.vue`:

- `landing-sky`: one canvas as large as the window with the satellite, the asteroid, small rocks and the red car.
- `landing-glints`: stars that flash in empty places.
- `landing-rail`: the way from the Earth to the Moon at the right edge. It shows the current section and leads to the
  others.

The director, sound, outage and Commander sections are simulations in the browser. They are not connected to Studio or
Bridge.

## Where things live

All paths are in `app/landing/`.

| What                                | Where                                                                                            |
| ----------------------------------- | ------------------------------------------------------------------------------------------------ |
| When the page may move              | `constants/motion.ts` (`MOTION_QUERY`, `MODEL_QUERY`)                                            |
| Timing and curves, no DOM, tested   | `motion/*.ts`                                                                                    |
| Binding a section to the scroll     | `composables/useScrollScene.ts`, `motion/scroll-scene.ts` (GSAP ScrollTrigger)                   |
| Where the scroll comes to rest      | `motion/snap.ts` (pull to a stop), `motion/hold.ts` (stops a fast wheel at the helmet)           |
| Fall and close-up of the astronaut  | `motion/anomaly-film.ts`; shot frames in `SHOTS`                                                 |
| Leap in the footer                  | `motion/leap.ts`; frames in `FRAMES`                                                             |
| Flight out of the engine            | `motion/engine.ts`                                                                               |
| Films: queue, players, choice       | `media/film.ts` (start here), `film-loader.ts`, `video-player.ts`, `film-player.ts`              |
| three.js                            | `three/` only; `three/stage.ts` is the renderer that every scene uses                            |
| Mounting a 3D scene                 | `composables/useModel.ts`                                                                        |
| Glitches of the holograms           | `motion/glitch.ts` (when and which shapes), `composables/useGlitches.ts`, `three/glitch-mask.ts` |
| Ways of the satellite, rocks, car   | `constants/sky.ts`, `motion/flight.ts`, `motion/car-visit.ts`                                    |
| Stops of the rail                   | `constants/rail.ts`, `motion/rail.ts`                                                            |
| Moves of the Studio layers          | `constants/studio.ts` (`EDITOR_STAGE`, `VIRTUAL_STUDIO_STAGE`)                                   |
| Steps of the director and Commander | `constants/director.ts`, `constants/commander.ts`, `constants/desk.ts`                           |
| Bridge files to download            | `composables/useBridgeRelease.ts`, fallback in `constants/bridge-release.ts`                     |
| Names of films and models           | `constants/media.ts`, which reads `media/landing.json`                                           |
| Global styles of the page           | `assets/css/landing.css`                                                                         |

Texts are in `i18n/locales/{pl,en}/landing.json`. A new section needs an `id`, its texts in both languages, a place in
`app/pages/index.vue` and a stop in `constants/rail.ts`. The numbers in these texts (sizes of the Commander, results of
measurements) are typed by hand; they do not come from `app/data/commander.ts`.

## Motion

- Nothing is pinned by GSAP. A tall section holds a stage with `position: sticky`, and ScrollTrigger only turns the
  scroll into a time.
- Films follow the scroll only where `MOTION_QUERY` matches: at least 1024 × 600 pixels, no wish for reduced motion,
  scripting on. The same condition is repeated in the styles of `LandingAnomaly.vue` and `LandingEngine.vue`. Change all
  three together. Elsewhere each film is one still picture.
- The Commander model needs only `MODEL_QUERY` (1024 pixels). It also works with reduced motion, but then it does not
  float.
- The rail appears from 1280 × 600 pixels and hides the scroll bar of the browser there.
- The scroll leads the fall, the way out and the leap in both directions. Two parts have a clock of their own: the
  helmet (4 s a loop) and the hovering at the top of the leap (4.9 s a loop).
- At the helmet a fast wheel is held until the picture has been seen for 1 s, never longer than 6 s. Links and keys are
  never held. In the engine film one turn of the wheel goes through the whole flight. The leap has no stops.
- Glitches have no rhythm. The rest between two is 0.9 to 5.5 s, but almost every second time only 0.4 to 0.9 s. In the
  footer the longer rest is 0.6 to 1.4 s. Never make them faster: three flashes within a second are the limit. Glitches
  stop with reduced motion.

## Films

| Film                | Frames | Loop   | Use                                                  |
| ------------------- | ------ | ------ | ---------------------------------------------------- |
| `anomaly`           | 216    | 85–180 | 1–84 from the side, 85–180 helmet, 181–216 the exit  |
| `engine`            | 72     | 25–72  | The render has 96 frames; the page stops at 72       |
| `astronaut`         | 168    | 73–168 | Leap until 72, then hovering                         |
| `astronautHologram` | 168    | 73–168 | The same moments as lines, shown inside the glitches |

Frames are counted from 1, at 24 per second. `scripts/media/films.mjs` describes the sources, loops and cuts, and
`scripts/media/landing.mjs` encodes them.

**Encoding.** Each film is a `.bin` file at 1280 and 1920 pixels: the number of frames, the size of each frame with a
mark for key frames, then H.264. There is a key frame every 8 frames, at every cut and at the start of the loop, and
there are no B-frames, so any frame can be shown quickly. The same frames also exist as AVIF pictures, 1280 pixels wide.
The hologram is cut to the figure and has smaller sizes. H.264 has no transparency, so its video already contains the
picture that lies under it.

**Playing.** `openFilm` in `media/film.ts` decides:

1. A browser with WebCodecs gets the video. `video-player.ts` keeps only a few decoded frames, and off the screen only
   the file.
2. Without WebCodecs, or when decoding fails, `film-player.ts` shows the AVIF pictures. If those fail too, the still
   stays.
3. The 1280 film is used from the start with 4 processor threads or fewer, without a graphics card, or when the visitor
   saves data.
4. Two seconds in a row below 45 frames per second switch all films to 1280.

`film-grain.ts` puts back the fine grain that the codec removes; without it dark gradients show steps.

Films and models are prepared once the page is quiet (`useEarly`). With data saving or a slow connection they wait until
the visitor comes near.

## 3D models

| Scene             | Data                                                                                |
| ----------------- | ----------------------------------------------------------------------------------- |
| `rocket-scene.ts` | Lines and a painted GLB, `media/landing/rocket*`                                    |
| `engine-scene.ts` | Lines over the loop of the engine film; the camera of the render is in the manifest |
| `desk-scene.ts`   | `row-b1` of the Commander pages, from `pnpm media:build`, not from `media/landing`  |
| `sky-scene.ts`    | Satellite and rocks are made in code; the car is a GLB with lines                   |

A scene draws only while it is on the screen and something moves. A computer that does not keep up gets 0.7 of the
resolution. Without a graphics card (`utils/graphics.utils.ts`) three.js is not loaded and the still pictures stay.

The hologram and the painted model lie on each other exactly. A glitch cuts one out of the other: with a stencil in
three.js, with `clip-path` over films and pictures.

## Sources outside git

`pnpm media:landing` and `pnpm media:pictures` read `$MOONBASE_LANDING_ASSETS`, by default `../landing-assets`. This
folder (about 18 GB) is **only on the owner's computer**. It is in no repository. A checkout without it can build and
run the site, because the results are committed, but cannot make the films again.

| Result                 | Source in `landing-assets/`                                                                           |
| ---------------------- | ----------------------------------------------------------------------------------------------------- |
| `anomaly`              | Frames `blender/anomalia/sekwencja-8bit`, scene and scripts `blender/anomalia/`, notes `STAN.md`      |
| `engine`               | Frames `blender/kosmos/sekwencja-8bit/silnik`, scene `blender/kosmos/praca/silnik.blend`              |
| `astronaut`            | Frames `hologramy/astronauta-skok/klatki/8`, scripts `hologramy/astronauta-skok/skrypty`              |
| `astronautHologram`    | `hologramy/astronauta-skok/klatki-hologram` and `klatki-sylwetka` (silhouettes)                       |
| Rocket                 | Lines `rakieta/gotowe` (made by `rakieta/narzedzia`), GLB `hologramy/rakieta`                         |
| Lines of the engine    | `hologramy/silnik`                                                                                    |
| Car                    | `smaczki/auto`, built by `skrypty/auto.py`                                                            |
| Editor layers          | `studio-warstwy`: screenshots of the real Studio with an example project                              |
| Virtual studio layers  | `studio-wirtualne-warstwy`; its film is made by `skrypty/film.sh` from `blender/start/sekwencja-8bit` |
| Still of the Commander | `layout2/img/p-*.webp`                                                                                |
| `public/landing/`      | `layout2/img`: cactus, five shots, satellite, asteroid, program and guest pictures                    |

The cactus, its shots, the satellite and the asteroid come from small three.js pages in `layout2/narzedzia`. Notes in
the folder are in Polish: every `STAN.md` or `README.md` there has the exact commands. Some of them were written before
the final renders, so "not rendered yet" in them can be out of date.

**Backup.** `moonbase-blender.rar` (1.4 GB, 22 December 2026) is in `Documents/moonbase` of the owner's Windows account.

- In it: 18 Blender scenes, their textures, the scripts and the notes. `CZYTAJ.txt` inside says which scenes the page
  uses.
- **Not** in it: the rendered frames, the silhouettes and hologram frames, the lines of the rocket and the engine, the
  GLB of the car, the Studio layers, `layout2`, and the smoke simulation of the launch (5.6 GB, can be calculated
  again).
- The final scene of the leap, `moonskok/astro-skok.blend`, is in the backup and in the temporary folder of Windows. The
  copy in `landing-assets/hologramy/astronauta-skok/praca/przed-petla` is an older one, without the hovering.

## Replacing a film or a model

Rendering needs Blender 5.1 on Windows, called from WSL. The scripts work on copies in `%TEMP%` (`moonanomalia`,
`moonkosmos`, `moonskok`, `moonholo`, `moonstart`, `moonauto`). When Windows has cleaned that folder, copy the scene and
its textures back first. Run one render at a time: `blender/wspolne/karta.sh` holds the lock, because several at once
hang the graphics card. An interrupted render goes on with the same command; frames that exist are skipped, so delete
old frames after a change of the scene.

From the root of `landing-assets` (put together from the notes and scripts there, not run again as one block):

```sh
# Anomaly: build the scene, then 216 frames, about 40 minutes (estimated)
(cd blender/anomalia && skrypty/bl.sh 03_scena.py &&
  GOT=$PWD/sekwencja-8bit skrypty/klatki.sh 1:216 1920x1080 128 final final="$(wslpath -w $PWD)")

# Engine, 96 frames
blender/kosmos/skrypty/pelny.sh silnik

# Leap: the scene, 168 frames, the lines of the hologram, then the frames of the hologram and the silhouettes
(cd hologramy/astronauta-skok && skrypty/bl.sh scena.py && ./final.sh &&
  skrypty/bl.sh linie.py "$(wslpath -w praca/linie)" && narzedzia/film-b.sh)
```

Then in this repository:

```sh
pnpm media:landing anomaly                      # one film
pnpm media:landing astronaut astronautHologram  # always together: the hologram contains the picture under it
pnpm media:landing models                       # rocket, engine lines, car
pnpm media:landing studio virtualStudio         # layers of the interface
pnpm media:pictures                             # public/landing
```

Rules that are easy to miss:

- When the number of frames, a cut or a loop changes, change `films.mjs` and also `SHOTS` in `motion/anomaly-film.ts` or
  `FRAMES` in `motion/leap.ts`.
- When the camera of the engine changes, make the lines in `hologramy/silnik` again, or the glitches will not fit.
- The view of the rocket is in `films.mjs` (`MODELS.rocket.view`). The still picture and the 3D scene both start from
  it.
- Commit `media/landing/` together with `media/landing.json`, and only finished films: every version stays in the
  history of git.
- Render a small preview first and judge the motion at its real speed. A full render only after the owner accepts it.

A new model of the Commander comes with `pnpm media:build`. The places of its keys and faders on the picture are in
`constants/desk.ts`.

## Tests

`pnpm test` runs without a browser. These tests guard rules, not only functions:

| Test in `app/landing/`               | Rule                                                                            |
| ------------------------------------ | ------------------------------------------------------------------------------- |
| `three-boundary.spec.ts`             | three.js only in `three/`; that folder and GSAP load only on demand             |
| `locales.spec.ts`                    | Both languages have the same keys and no empty text                             |
| `keys-used.spec.ts`                  | Every text key written in the code exists                                       |
| `constants/studio.spec.ts`           | The descriptions, views and layers of the Studio stages fit together            |
| `motion/*.spec.ts`                   | Cuts, holds, stops, rest between glitches, places of the car and the rail       |
| `media/*.spec.ts`, `utils/*.spec.ts` | Order of loading, file format, plan of decoding, slow computer, Bridge releases |

`server/utils/media.spec.ts` checks that `/media/landing` is read from the image and all other media from the host.
`nuxt.config.ts` also switches off the prefetch of GSAP and three.js. `pnpm qa:stills` saves pictures with reduced
motion, so it does not show the films.

## Deploy

A merge to `main` deploys moonbasestudio.pl. The films travel in the image, so the front page needs no `sync.sh`. Only
the model of the Commander and the picture for shared links come from the host. See
[Deployment](../README.md#deployment).

The Bridge files are read from the latest GitHub release when the site is built and again in the browser. New systems
appear by themselves when a release has files named `moonbase-bridge-<version>-<system>-<arch>…`. Move the fallback in
`constants/bridge-release.ts` forward now and then.

## Decisions

| Decision                                                        | Reason                                                                                      |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Classic sections with a few films and single 3D models          | The first build, one film scrolled from start to landing, had too many effects              |
| The page is in this repository                                  | The site already served this domain; a second site inside `moonbase-studio-web` was dropped |
| Own Blender renders                                             | NASA clips were only a stand-in; locally generated AI video was tried and rejected          |
| The anomaly in place of the START key and a large rocket launch | The launch took too long to render; it now plays small on the Program monitor               |
| An astronaut with a flag at the end                             | Buildings of a Moon base looked kitschy                                                     |
| The Commander stays in one piece on this page                   | Taking it apart is on the Commander page; here one turns it, clicks keys and moves faders   |
| The scroll leads the fall and the leap                          | The owner tuned both by hand and chose this over films that play by themselves              |
| A strong hold only at the helmet                                | The best shot was easy to miss                                                              |
| Films as one H.264 file with WebCodecs                          | Hundreds of AVIF pictures made the page stutter                                             |
| Films in git                                                    | The page and its films always have the same version, and no sync is needed                  |
| No fold-out "technical details"                                 | The owner's choice                                                                          |

Look and feel, set by the owner:

- Few effects, each with a purpose. Simple rather than decorated, never kitschy.
- What moves must be seen to move within 2 to 3 seconds, and still be calm. 3D things are tied to the scroll; small
  surprises such as the car come by chance.
- Glitches look like a fault: random, sometimes one after another, without long gaps.
- The beauty of a frame matters more than physics.
- The astronaut leads the anomaly film: no random props, the cactus small and in the background.
- No flags or lettering of the USA and no NASA marks. The rocket has a graphite first stage and a white top, thin green
  lines, and the names MOONBASE, STUDIO, BRIDGE, COMMANDER and MB-01.
- Colors: black `#050004`, white, graphite and one green, `#22ff86`, used sparingly.
- The name in running text is "Moonbase", not "MoonBase".
- The Commander is "coming soon": no price, no date.
- igloo.inc and landonorris.com were liked for their execution, not for their style.

The page must not promise what the products do not do. When it was written (December 2026) that meant: no Bridge for
macOS or Linux, no broadcast from the browser alone, no several platforms at once, no chroma key, no automatic resume of
a broadcast, no cloud, no open source for the whole system (only Bridge has a licence), no working Commander. Check the
products before changing this.

The numbers in the texts come from measurements in the Bridge project: the two-hour run (0 late frames, 0.7 of a core,
631 MB) is in `docs/stage-8-devices.md` there. The comparison rests on the official sites of OBS, Streamlabs, vMix,
Lightstream and Meld, read in December 2026.

## Not checked and postponed

The scroll was measured only in a browser without a graphics card: 41–43 frames per second after the change to video
files, 13–17 before.

Not checked:

- a real graphics card, a touchpad, a 4K screen;
- Safari and Firefox, including the change to AVIF pictures.

There is no button that stops what moves without end (helmet, hovering, engine, director). Only the reduced motion
setting of the system does. WCAG 2.2.2 asks for such a button.

Postponed: a layout for phones. Below 1024 pixels the page is a plain one with still pictures, and nobody has designed
it yet.

## Work of others

`app/data/credits.ts` feeds the page `/credits`. Add everything new there.

| Material                                            | Used for                 | Terms                   |
| --------------------------------------------------- | ------------------------ | ----------------------- |
| Saturn V, NASA 3D Resources                         | Rocket, hologram, launch | Name NASA as the source |
| Extravehicular Mobility Unit, NASA 3D Resources     | Astronaut                | Name NASA as the source |
| CGI Moon Kit, NASA SVS / Ernie Wright               | Moon                     | Name NASA as the source |
| Blue Marble Next Generation, NASA Earth Observatory | Earth by day             | Name NASA as the source |
| Earth at Night, NASA Earth Observatory              | City lights              | Name NASA as the source |
| Fader cap by omriharel, Thingiverse 4557896         | Commander                | CC BY 4.0, changed      |

NASA must not seem to support Moonbase, and its logo must not appear
([terms](https://www.nasa.gov/nasa-brand-center/images-and-media/)). The footer and `/credits` say so. Addresses and
checksums of the downloaded maps and the suit are in `landing-assets/blender/kosmos/zrodla/ZRODLA.md`. The car, the
cactus, the satellite and the rocks are our own work, and the car has no marks of any brand.
