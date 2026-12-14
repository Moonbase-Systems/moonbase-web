/**
 * Whether the page was opened with `?render`: capture scripts then drive the panels.
 *
 * `window.location` is not enough. Nuxt hydrates a prerendered page without its query and puts the query back later, so
 * a component that looks while it mounts does not find it. The navigation entry keeps the address that was opened.
 */
export function isRenderMode(): boolean {
  const [navigation] = performance.getEntriesByType('navigation');
  const opened = navigation ? new URL(navigation.name).search : '';

  return [window.location.search, opened].some((search) => new URLSearchParams(search).has('render'));
}
