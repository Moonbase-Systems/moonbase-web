import type { MaybeRefOrGetter } from 'vue';

interface PageMeta {
  /** Left out on the front page, whose title is the name of the site. */
  title?: MaybeRefOrGetter<string>;
  description: MaybeRefOrGetter<string>;
}

const SITE_NAME = 'Moonbase';

/** Title and description for search engines, and the same two for links shared in messengers and social media. */
export function usePageMeta({ title, description }: PageMeta) {
  useSeoMeta({
    title: () => toValue(title),
    description: () => toValue(description),
    ogType: 'website',
    ogSiteName: SITE_NAME,
    ogTitle: () => toValue(title) ?? SITE_NAME,
    ogDescription: () => toValue(description),
  });
}
