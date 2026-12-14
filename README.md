# Moonbase Web

Public website of the Moonbase system: [moonbasestudio.pl](https://moonbasestudio.pl). A Nuxt 4 app that extends the
[moonbase-core](https://github.com/Moonbase-Systems/moonbase-core) layer.

The site presents the Moonbase Commander, a modular hardware controller. The device is a prototype in development, and
all images on the site are renders.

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
| `pnpm qa:stills --out <folder>` | Stills of every page, in both languages and at two sizes |

## Content

- `app/data/commander.ts` is the only place a Commander number lives. Pages and panels read it.
- Texts are in `i18n/locales/{pl,en}`, one file per feature. Polish is served at `/`, English at `/en`.

## Deployment

CI publishes `ghcr.io/moonbase-systems/moonbase-web` for amd64 and arm64 on every push to `main`. The deploy job runs
only when the repository variable `DEPLOY_ENABLED` is `true`. It reads the secrets `DEPLOY_HOST`, `DEPLOY_PORT`
(optional), `DEPLOY_SSH_KEY` and `DEPLOY_KNOWN_HOSTS`.
