<script setup lang="ts">
import { CHAPTER_FILMS_KEY, JOURNEY_KEY } from '../../composables/useJourney';
import type { FilmHandle, JourneyChapter } from '../../models/journey.domain';
import type { LandingChapterProps } from '.';

const props = withDefaults(defineProps<LandingChapterProps>(), { anchors: () => [], overlap: 0 });

const root = useTemplateRef<HTMLElement>('root');
const films = new Set<FilmHandle>();
provide(CHAPTER_FILMS_KEY, films);

const journey = inject(JOURNEY_KEY, null);
let chapter: JourneyChapter | null = null;

onMounted(() => {
  if (!root.value || !journey) return;
  chapter = { root: root.value, overlap: props.overlap, films, build: props.build };
  journey.chapters.add(chapter);
});

onBeforeUnmount(() => {
  if (chapter) journey?.chapters.delete(chapter);
});
</script>

<template>
  <!-- The length only takes effect in the journey; the plain page gives each chapter its own height. -->
  <section
    ref="root"
    :aria-labelledby="props.labelledby"
    class="border-line relative border-t first:border-t-0 journey:h-[calc(var(--chapter)*100svh)] journey:border-0"
    :style="{ '--chapter': props.length.toFixed(3) }"
  >
    <span
      v-for="{ id, at } in props.anchors"
      :id="id"
      :key="id"
      class="absolute top-0 journey:top-[calc(var(--at)*100svh)]"
      :style="{ '--at': at.toFixed(3) }"
    />
    <div
      data-stage
      class="bg-surface journey:absolute journey:inset-x-0 journey:top-0 journey:h-[100svh] journey:overflow-hidden journey:data-[active]:fixed journey:data-[active=on]:z-10 journey:data-[active=under]:z-[5]"
    >
      <slot />
    </div>
  </section>
</template>
