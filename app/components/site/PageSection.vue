<script setup lang="ts">
defineProps<{ title: string }>();

const headingId = useId();
</script>

<template>
  <section
    :aria-labelledby="headingId"
    class="gap-xx-lg px-md py-xxx-huge lg:px-xx-lg flex flex-col lg:py-[9.6rem]"
  >
    <h2
      :id="headingId"
      class="text-numeric-lg text-balance font-light"
    >
      {{ title }}
    </h2>
    <slot />
  </section>
</template>
