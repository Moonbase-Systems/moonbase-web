import { MODULE_IDS } from './app/data/commander';
import { CORE_LAYER_PATH, getFilesForLocale, IS_DEV, SITE_BASE_URL } from './config';

const CONTENT_ROUTES = ['/', '/commander', ...MODULE_IDS.map((id) => `/commander/${id}`)];
const EN_CONTENT_ROUTES = CONTENT_ROUTES.map((route) => (route === '/' ? '/en' : `/en${route}`));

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
      routes: [...CONTENT_ROUTES, ...EN_CONTENT_ROUTES],
    },
  },
  imports: {
    scan: false,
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
  security: {
    enabled: !IS_DEV,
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
