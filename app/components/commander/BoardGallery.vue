<script setup lang="ts">
import { useSizeFormat } from '~/composables/useSizeFormat';
import { BOARDS, type ModuleId, MODULES } from '~/data/commander';

const props = defineProps<{ id: ModuleId }>();

const { t } = useI18n();
const formatSize = useSizeFormat();

const boards = computed(() =>
  MODULES[props.id].boards.map(({ id, count }, index) => ({
    id,
    name: t(`commander.boards.names.${id}`),
    count,
    size: formatSize(BOARDS[id]),
    layers: t('commander.boards.layers', { count: BOARDS[id].layers }),
    main: index === 0,
  })),
);
</script>

<template>
  <ul class="gap-md grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
    <li
      v-for="{ id: board, name, count, size, layers, main } in boards"
      :key="board"
      :class="['border-line flex flex-col border', { 'sm:col-span-2 lg:row-span-2': main }]"
    >
      <div class="bg-surface-container-high p-md flex min-h-0 flex-1 items-center">
        <MediaStill
          :name="`board-${board}-3d`"
          :alt="t('commander.boards.alt', { name })"
          :sizes="main ? '(min-width: 1024px) 66vw, 100vw' : '(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw'"
          :class="['w-full object-contain', main ? 'aspect-square lg:aspect-video' : 'aspect-video']"
        />
      </div>
      <div class="gap-tiny p-md flex flex-col">
        <h3 class="text-body-lg">
          {{ name }}
          <span
            v-if="count > 1"
            class="text-on-surface-dim tabular-nums"
            >× {{ count }}</span
          >
        </h3>
        <p class="text-label text-on-surface-dim font-mono uppercase tabular-nums">{{ size }} · {{ layers }}</p>
      </div>
    </li>
  </ul>
</template>
