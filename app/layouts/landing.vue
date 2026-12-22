<!-- eslint-disable vue/multi-word-component-names -->
<script setup lang="ts">
import '../landing/assets/css/landing.css';

import LandingFooter from '../landing/components/landing-footer/LandingFooter.vue';
import LandingHeader from '../landing/components/landing-header/LandingHeader.vue';
</script>

<template>
  <div
    data-landing-page
    class="bg-surface text-on-surface min-h-[100svh] font-sans"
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
    <!-- In the journey the footer slides over the last picture. -->
    <LandingFooter class="bg-surface relative z-20" />
  </div>
</template>
