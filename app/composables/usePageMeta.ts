import type { MaybeRefOrGetter } from 'vue';

import { getMediaShare, type MediaShareName } from '~/composables/useMedia';

interface PageMeta {
  /** Left out on the front page, whose title is the name of the site. */
  title?: MaybeRefOrGetter<string>;
  description: MaybeRefOrGetter<string>;
  /** Picture shown with a shared link, and what it shows. */
  share: MaybeRefOrGetter<MediaShareName>;
  shareAlt: MaybeRefOrGetter<string>;
}

const SITE_NAME = 'Moonbase';

/** Title and description for search engines, and what messengers and social media show for a shared link. */
export function usePageMeta({ title, description, share, shareAlt }: PageMeta) {
  const { siteBaseUrl } = useRuntimeConfig().public;
  const picture = computed(() => getMediaShare(toValue(share), siteBaseUrl));

  useSeoMeta({
    title: () => toValue(title),
    description: () => toValue(description),
    ogType: 'website',
    ogSiteName: SITE_NAME,
    ogTitle: () => toValue(title) ?? SITE_NAME,
    ogDescription: () => toValue(description),
    ogImage: () => picture.value.url,
    ogImageType: 'image/jpeg',
    ogImageWidth: () => picture.value.width,
    ogImageHeight: () => picture.value.height,
    ogImageAlt: () => toValue(shareAlt),
    // The other Twitter tags fall back to the ones above
    twitterCard: 'summary_large_image',
  });
}
