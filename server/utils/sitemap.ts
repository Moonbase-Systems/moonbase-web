import { localizedRoutes } from '../../config/routes';

/** Addresses match the canonical links of the pages: no slash at the end, not even on the front page. */
const absolute = (baseUrl: string, route: string) => (route === '/' ? baseUrl : `${baseUrl}${route}`);

/** Every page once per language, each with links to all its language versions, as search engines ask for. */
export function buildSitemap(baseUrl: string, routes: readonly string[]): string {
  const urls = routes.flatMap((route) => {
    const versions = Object.entries(localizedRoutes(route)).map(
      ([language, path]) => [language, absolute(baseUrl, path)] as const,
    );
    const alternates = [...versions, ['x-default', absolute(baseUrl, route)] as const].map(
      ([language, href]) => `    <xhtml:link rel="alternate" hreflang="${language}" href="${href}"/>`,
    );

    return versions.map(([, href]) => ['  <url>', `    <loc>${href}</loc>`, ...alternates, '  </url>'].join('\n'));
  });

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...urls,
    '</urlset>',
    '',
  ].join('\n');
}
