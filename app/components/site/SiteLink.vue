<script setup lang="ts">
/** Call to action that leads to another page. `to` for pages of this site, `href` for other addresses. */
defineProps<{ to?: string; href?: string; primary?: boolean }>();
</script>

<template>
  <NuxtLink
    :to="to ?? href"
    :external="Boolean(href)"
    :class="[
      'px-xx-lg py-x-sm text-body-md duration-short focus-visible:ring-accent focus-visible:ring-offset-surface inline-block border transition-colors ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2',
      primary
        ? 'border-accent text-accent hover:border-accent-dim hover:text-accent-dim'
        : 'border-line text-on-surface hover:border-accent hover:text-accent',
    ]"
  >
    <slot />
  </NuxtLink>
</template>
