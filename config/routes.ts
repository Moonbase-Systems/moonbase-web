import { MODULE_IDS } from '../app/data/commander';

/** Addresses of the pages with content, without the language prefix. They are prerendered and listed in the sitemap. */
export const CONTENT_ROUTES = [
  '/',
  '/credits',
  '/security',
  '/commander',
  ...MODULE_IDS.map((id) => `/commander/${id}`),
];

/** Polish has no prefix and English has /en, as `prefix_except_default` sets in the i18n options. */
export const localizedRoutes = (route: string) => ({
  pl: route,
  en: route === '/' ? '/en' : `/en${route}`,
});
