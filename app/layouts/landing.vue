<!-- eslint-disable vue/multi-word-component-names -->
<script setup lang="ts">
import '../landing/assets/css/landing.css';

import LandingFooter from '../landing/components/landing-footer/LandingFooter.vue';
import LandingHeader from '../landing/components/landing-header/LandingHeader.vue';

/* The root clips, not hides: pictures that hang over the column do not widen the page, and sticky ones still stick. */
</script>

<template>
  <div
    id="top"
    data-landing-page
    class="bg-surface text-body-md text-on-surface relative min-h-[100svh] overflow-x-clip font-sans"
  >
    <!-- The header starts with the link that skips to the main content. -->
    <LandingHeader />
    <main
      id="main"
      tabindex="-1"
      class="focus:outline-none"
    >
      <slot />
    </main>
    <LandingFooter />
  </div>
</template>
