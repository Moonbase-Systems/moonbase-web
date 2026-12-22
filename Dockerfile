# ----------------------
# Base stage
# ----------------------
FROM node:22-alpine AS base

ENV HUSKY=0
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"

# Install corepack for pnpm
RUN npm i -g corepack@latest \
  && corepack enable

# ----------------------
# Build stage
# ----------------------
FROM base AS build
WORKDIR /app

# Copy manifests first for caching. .npmrc must be present so hoist settings
# apply during install (otherwise TypeScript cannot resolve transitive deps).
COPY package.json pnpm-lock.yaml .npmrc ./

# Install dependencies
RUN pnpm install --frozen-lockfile

# Copy source code
COPY . .

ARG ENVIRONMENT=production
ENV ENVIRONMENT=$ENVIRONMENT

# Prerendered pages carry this address in their canonical and hreflang links.
ARG PUBLIC_SITE_BASE_URL=https://moonbasestudio.pl
ENV PUBLIC_SITE_BASE_URL=$PUBLIC_SITE_BASE_URL

# pnpm install above runs before the source is copied, so its postinstall
# `nuxt prepare` writes a .nuxt for an empty project. Remove it and prepare
# again now that the source is present.
#
# moonbase-core is public. The optional token only lifts GitHub's rate limit for
# anonymous downloads, which shared CI runners can hit.
RUN --mount=type=secret,id=GIGET_AUTH \
    if [ -s /run/secrets/GIGET_AUTH ]; then export GIGET_AUTH="$(cat /run/secrets/GIGET_AUTH)"; fi && \
    rm -rf .nuxt && pnpm exec nuxt prepare && pnpm exec nuxt build

# ----------------------
# Production stage
# ----------------------
FROM node:22-alpine AS prod
WORKDIR /app
ENV NODE_ENV=production
ENV ENVIRONMENT=production
ENV PORT=3000
# Bind all container interfaces; restrict exposure via the host port mapping.
ENV HOST=0.0.0.0

# Copy built files from build stage
COPY --from=build /app/.output/ ./
# The films and models of the front page. All other media come from the host (MEDIA_DIR).
COPY --from=build /app/media/landing/ ./media/landing/

USER node
EXPOSE 3000

# .output/ was copied to /app, so the Nitro entrypoint is at server/index.mjs.
CMD ["node", "server/index.mjs"]
