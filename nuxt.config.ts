import { CORE_LAYER_PATH, getFilesForLocale, IS_DEV, SITE_BASE_URL } from './config';
import { CONTENT_ROUTES, localizedRoutes } from './config/routes';

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  app: {
    head: {
      link: [
        { rel: 'icon', type: 'image/png', href: '/favicon-96x96.png', sizes: '96x96' },
        { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
        { rel: 'shortcut icon', href: '/favicon.ico' },
        { rel: 'apple-touch-icon', sizes: '180x180', href: '/apple-touch-icon.png' },
        { rel: 'manifest', href: '/site.webmanifest' },
      ],
    },
  },
  css: ['~/assets/css/main.css'],
  components: [{ path: '~/components', pathPrefix: false, extensions: ['.vue'] }],
  typescript: {
    typeCheck: true,
    strict: true,
  },
  nitro: {
    compressPublicAssets: {
      brotli: true,
    },
    preset: 'node-server',
    prerender: {
      failOnError: true,
      routes: [
        ...CONTENT_ROUTES.flatMap((route) => Object.values(localizedRoutes(route))),
        '/sitemap.xml',
        '/robots.txt',
      ],
    },
  },
  imports: {
    scan: false,
  },
  hooks: {
    'build:manifest': (manifest) => {
      // three.js is heavy and most visitors never reach the 3D panel, so it must not download with the page.
      for (const [source, chunk] of Object.entries(manifest)) {
        if (source.endsWith('takeapart/TakeApart.client.vue')) {
          chunk.prefetch = false;
        }
      }

      // GSAP and three.js of the front page load only when the screen and the motion settings call for them, and when
      // the visitor comes near. The hint is read per file, so it has to be off on every file that the lazy modules pull
      // in.
      const lazy = new Set<string>();
      const skipPrefetch = (source: string) => {
        const chunk = manifest[source];
        if (!chunk || chunk.isEntry || lazy.has(source)) {
          return;
        }
        lazy.add(source);
        chunk.prefetch = false;
        chunk.imports?.forEach(skipPrefetch);
      };
      Object.keys(manifest)
        .filter((source) => source.endsWith('landing/motion/gsap.ts') || source.includes('landing/three/'))
        .forEach(skipPrefetch);
    },
  },
  runtimeConfig: {
    public: {
      siteBaseUrl: SITE_BASE_URL,
    },
  },
  modules: [
    '@nuxt/eslint',
    '@nuxt/icon',
    '@nuxt/image',
    '@nuxtjs/i18n',
    '@nuxtjs/tailwindcss',
    '@vueuse/nuxt',
    'nuxt-security',
  ],
  // moonbase-core is public, so no token is needed to download it.
  extends: [[CORE_LAYER_PATH, { install: true }]],
  fonts: {
    // @nuxt/fonts would preload this font from /fonts, while the page loads the copy in /_nuxt: 13 KB for nothing
    families: [{ name: 'Lalezar', preload: false }],
  },
  security: {
    enabled: !IS_DEV,
    // Loading the turntable takes hundreds of requests, and the site has no API to protect.
    rateLimiter: false,
    headers: {
      contentSecurityPolicy: {
        // The default list plus WebAssembly, which the decoder of the 3D model needs.
        'script-src': [
          "'self'",
          'https:',
          "'unsafe-inline'",
          "'strict-dynamic'",
          "'nonce-{{nonce}}'",
          "'wasm-unsafe-eval'",
        ],
      },
    },
  },
  i18n: {
    baseUrl: SITE_BASE_URL,
    strategy: 'prefix_except_default',
    langDir: 'locales',
    defaultLocale: 'pl',
    experimental: {
      typedOptionsAndMessages: 'default',
    },
    detectBrowserLanguage: false,
    locales: [
      {
        code: 'pl',
        language: 'pl-PL',
        name: 'Polski',
        files: getFilesForLocale('pl'),
      },
      {
        code: 'en',
        language: 'en-US',
        name: 'English',
        files: getFilesForLocale('en'),
      },
    ],
  },
});
