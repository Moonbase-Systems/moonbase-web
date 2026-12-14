<script setup lang="ts">
const { t, locale, locales } = useI18n();
const localePath = useLocalePath();
const switchLocalePath = useSwitchLocalePath();

/** The same page in the other language, or its front page when this address has no page. */
const pathIn = (code: (typeof locales.value)[number]['code']) => switchLocalePath(code) || localePath('/', code);
</script>

<template>
  <nav :aria-label="t('site.language')">
    <ul class="gap-x-sm text-label flex items-center font-mono uppercase">
      <li
        v-for="item in locales"
        :key="item.code"
      >
        <NuxtLink
          :to="pathIn(item.code)"
          :lang="item.language"
          :hreflang="item.language"
          :aria-label="`${item.code}, ${item.name}`"
          :aria-current="item.code === locale ? 'true' : undefined"
          :class="[
            'py-tiny focus-visible:ring-accent focus-visible:ring-offset-surface border-b focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2',
            item.code === locale
              ? 'border-accent text-on-surface'
              : 'text-on-surface-dim hover:text-accent border-transparent',
          ]"
        >
          {{ item.code }}
        </NuxtLink>
      </li>
    </ul>
  </nav>
</template>
