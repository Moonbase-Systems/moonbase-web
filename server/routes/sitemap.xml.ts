import { CONTENT_ROUTES } from '../../config/routes';
import { buildSitemap } from '../utils/sitemap';

export default defineEventHandler((event) => {
  setResponseHeader(event, 'Content-Type', 'application/xml; charset=utf-8');

  return buildSitemap(useRuntimeConfig(event).public.siteBaseUrl, CONTENT_ROUTES);
});
