# Moonbase Web

Public website of the Moonbase system: [moonbasestudio.pl](https://moonbasestudio.pl). A Nuxt 4 app that extends the
[moonbase-core](https://github.com/Moonbase-Systems/moonbase-core) layer.

The front page presents the whole system: Studio, Bridge and the Moonbase Commander. The other pages are about the
Commander, a modular hardware controller. The device is a prototype in development, and all its images are renders.

**[docs/front-page.md](docs/front-page.md)** explains the front page: its sections, where things live, how to replace a film
or a model, and why it looks the way it does.

## Development

Needs Node 22 and pnpm, and a checkout of `moonbase-core` next to this repository.

```sh
cp .env.example .env
pnpm install
pnpm dev        # http://localhost:3010
```

Without `ENVIRONMENT=development` in `.env`, the build downloads `moonbase-core` from GitHub. The layer is public and
needs no token.

| Command                         | What it does                                             |
| ------------------------------- | -------------------------------------------------------- |
| `pnpm lint`                     | ESLint, Stylelint and Prettier                           |
| `pnpm typecheck`                | Vue and TypeScript types                                 |
| `pnpm test`                     | Unit tests                                               |
| `pnpm build`                    | Production build with prerendered pages                  |
| `pnpm media:build`              | Web media from the renders, see below                    |
| `pnpm media:landing`            | Films and pictures of the front page, see below          |
| `pnpm media:pictures`           | Pictures of the front page sections, into `public/`      |
| `pnpm qa:stills --out <folder>` | Stills of every page, in both languages and at two sizes |

## Content

- `app/data/commander.ts` is the only place a Commander number lives. Pages and panels read it. The front page is the
  exception: its few numbers are in the texts of `landing.json`.
- Texts are in `i18n/locales/{pl,en}`, one file per feature. Polish is served at `/`, English at `/en`.

## Media

Images, the turntable and the 3D model of the Commander pages are not in git. `pnpm media:build` makes them from the renders in
`$MOONBASE_COMMANDER_REF` (default `../electronics/moonbase-commander-ref`) and from the videos and posters in
`$MOONBASE_WEB_CAPTURES` (default `../moonbase-web-agents/media-sources`). Videos are copied as they are. It writes:

- `.media/`, served at `/media`. File names carry a content hash, so browsers may cache them forever.
- `media/manifest.json`, committed: which files this version of the site expects.

Pages never write a file name. They use `<MediaStill>` or the functions in `app/composables/useMedia.ts`.

`scripts/media/capture-share.mjs` makes the pictures for shared links from the running site. Run it again into
`$MOONBASE_WEB_CAPTURES/share` when a hero render, the name of a module or the wordmark changes, then run
`pnpm media:build`. Every module has one picture in each language.

`MEDIA_SYNC_TARGET=<admin>@<host> scripts/media/sync.sh` copies `.media/` to the host. Sync before deploying a version
with a new manifest. The container reads the folder named by `MEDIA_DIR`.

### Front page

`pnpm media:landing` makes the front page films, the 3D models with their still pictures, and
the layers of the Studio interface (the editor and the virtual studio) from `$MOONBASE_LANDING_ASSETS` (default `../landing-assets`). It needs `ffmpeg`. It writes `media/landing/` and
`media/landing.json`. Both are committed and travel in the image of the site, so they need no sync. The server reads them
from `LANDING_MEDIA_DIR` (default `media`). Commit only finished films: every version stays in the history of git.

`scripts/media/films.mjs` lists the sources of every film, the best first. A finished render replaces its preview with the
same command:

```sh
pnpm media:landing                       # everything
pnpm media:landing engine models         # only these: films, or studio, virtualStudio, models, pictures
pnpm media:landing engine=<folder>       # one film from this folder of PNG frames, a video or a picture
pnpm media:landing engine=auto           # back to the best source of films.mjs
```

A source may have any size. It may also hold only every second, third or fourth frame: a film is played by the moment and
not by the number of a frame. A chosen source stays in `media/landing.json` for the next runs. The page moves only on a
computer (`MOTION_QUERY` in `app/landing/constants/motion.ts`). Elsewhere it shows one still per film.

Every film is one file (`*.bin`): a list of frame sizes and then H.264 with a key frame every 8 frames, so the scroll can ask for
any frame. `app/landing/media/video-player.ts` decodes it with WebCodecs. A browser without them gets the same frames as separate
AVIF pictures, 1280 pixels wide. Films and 3D models are prepared as soon as the page is quiet; with data saving or a slow
connection, when the visitor comes near. A computer that does not keep up goes on with the smaller film and a coarser 3D picture by itself.
Without a graphics card the 3D models stay still pictures.

On the front page three.js is used only in `app/landing/three/`. The model of the Commander is the one of the Commander page,
from `pnpm media:build`.

## Step panels

Interactive panels share one step tour: `useStepTour` (`app/composables`) and `StepTour.vue`. The tour plays by itself
until the visitor does something in the panel, and returns after 25 s without input. A panel draws itself only from
`tour.frame`, so every moment can be captured: open the page with `?render` and call
`window.__stepTours[id].seek(seconds)`.

## Deployment

CI publishes `ghcr.io/moonbase-systems/moonbase-web` for amd64 and arm64 on every push to `main`. The deploy job runs
only when the repository variable `DEPLOY_ENABLED` is `true`, which it is now: **a merge to `main` deploys the
site**. It reads the secrets `DEPLOY_HOST`, `DEPLOY_PORT` (optional), `DEPLOY_SSH_KEY` and `DEPLOY_KNOWN_HOSTS`.

## No licence, on purpose

This repository has no licence, and that is a decision of its authors, not an omission. All rights are reserved: you can read the code here, but you may not use, copy, change or distribute it without the authors' written consent. The [GitHub Terms of Service](https://docs.github.com/en/site-policy/github-terms/github-terms-of-service) still let you view and fork it on GitHub. Code and packages of others keep their own licences.

Do not add a `LICENSE` file or change `"license": "UNLICENSED"`. The `No licence` check rejects both.
