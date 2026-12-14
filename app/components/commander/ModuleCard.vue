<script setup lang="ts">
import { useSizeFormat } from '~/composables/useSizeFormat';
import { MODULE_IMAGES } from '~/constants/moduleImages';
import { type ModuleId, MODULES } from '~/data/commander';

const props = defineProps<{ id: ModuleId }>();

const { t } = useI18n();
const localePath = useLocalePath();
const formatSize = useSizeFormat();

const module = computed(() => MODULES[props.id]);
</script>

<template>
  <article
    class="border-line duration-short hover:border-accent has-[:focus-visible]:ring-accent relative flex h-full flex-col border transition-colors ease-out has-[:focus-visible]:ring-2"
  >
    <MediaStill
      :name="MODULE_IMAGES[id]"
      alt=""
      sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
      class="aspect-video w-full object-cover"
    />
    <div class="gap-xxx-sm p-md flex flex-1 flex-col">
      <p class="text-label text-on-surface-dim font-mono uppercase">{{ t(`commander.kind.${module.kind}`) }}</p>
      <h3 class="text-title font-light">
        <NuxtLink
          :to="localePath(`/commander/${id}`)"
          class="after:absolute after:inset-0 focus-visible:outline-none"
        >
          {{ t(`commander.modules.${id}.name`) }}
        </NuxtLink>
      </h3>
      <p class="text-body-md flex-1">{{ t(`commander.modules.${id}.summary`) }}</p>
      <p class="text-label text-on-surface-dim font-mono uppercase tabular-nums">{{ formatSize(module.size) }}</p>
    </div>
  </article>
</template>
