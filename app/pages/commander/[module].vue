<script setup lang="ts">
import { usePageMeta } from '~/composables/usePageMeta';
import { MODULE_IMAGES } from '~/constants/moduleImages';
import { isModuleId, type ModuleId, MODULES } from '~/data/commander';

definePageMeta({
  validate: (route) => isModuleId(route.params.module),
});

const { t, locale } = useI18n();
const route = useRoute();
const localePath = useLocalePath();

// `validate` above has already rejected anything else.
const id = route.params.module as ModuleId;
const name = computed(() => t(`commander.modules.${id}.name`));

usePageMeta({
  title: () => `${name.value} · ${t('commander.title')}`,
  description: () => t(`commander.modules.${id}.summary`),
  share: () => `${id}-${locale.value}` as const,
  shareAlt: () => t(`commander.modules.${id}.alt`),
});
</script>

<template>
  <div>
    <header class="gap-md px-md py-xxx-huge lg:px-xx-lg grid grid-cols-1 items-end lg:grid-cols-[3fr_2fr]">
      <div class="gap-xxx-sm flex flex-col">
        <p class="text-label text-on-surface-dim font-mono uppercase">
          <NuxtLink
            :to="localePath('/commander')"
            class="hover:text-accent focus-visible:ring-accent focus-visible:ring-offset-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
          >
            {{ t('commander.title') }}
          </NuxtLink>
          / {{ t(`commander.kind.${MODULES[id].kind}`) }}
        </p>
        <h1 class="text-numeric-lg lg:text-display text-balance font-light">{{ name }}</h1>
      </div>
      <p class="text-body-lg max-w-prose">{{ t(`commander.modules.${id}.summary`) }}</p>
    </header>
    <MediaStill
      :name="MODULE_IMAGES[id]"
      :alt="t(`commander.modules.${id}.alt`)"
      class="aspect-video max-h-svh w-full object-cover"
      priority
    />

    <PageSection :title="t('commander.specs.title')">
      <div class="gap-xx-lg grid grid-cols-1 lg:grid-cols-[2fr_3fr]">
        <div class="gap-md text-body-lg flex max-w-prose flex-col">
          <p>{{ t(`commander.modules.${id}.body[0]`) }}</p>
          <p>{{ t(`commander.modules.${id}.body[1]`) }}</p>
        </div>
        <SpecTable :id="id" />
      </div>
    </PageSection>

    <ModuleInside :id="id" />

    <PageSection :title="t('commander.boards.title')">
      <p class="text-body-lg max-w-prose">{{ t('commander.boards.body') }}</p>
      <BoardGallery :id="id" />
    </PageSection>

    <ModulePager :id="id" />
  </div>
</template>
