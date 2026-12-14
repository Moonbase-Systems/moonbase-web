<script setup lang="ts">
import { MODULE_IDS, type ModuleId } from '~/data/commander';

const props = defineProps<{ id: ModuleId }>();

const { t } = useI18n();
const localePath = useLocalePath();

const links = computed(() => {
  const index = MODULE_IDS.indexOf(props.id);
  const at = (offset: number) => MODULE_IDS[(index + offset + MODULE_IDS.length) % MODULE_IDS.length] as ModuleId;

  return { previous: at(-1), next: at(1) };
});

const KEYS: Readonly<Record<string, 'previous' | 'next'>> = { ArrowLeft: 'previous', ArrowRight: 'next' };

useEventListener('keydown', (event: KeyboardEvent) => {
  const direction = KEYS[event.key];
  const isModified = event.altKey || event.ctrlKey || event.metaKey || event.shiftKey;

  // A control that uses the arrows itself calls `preventDefault`
  if (direction && !isModified && !event.defaultPrevented) {
    void navigateTo(localePath(`/commander/${links.value[direction]}`));
  }
});
</script>

<template>
  <nav
    :aria-label="t('commander.pager.label')"
    class="border-line grid grid-cols-2 border-y"
  >
    <NuxtLink
      v-for="direction in ['previous', 'next'] as const"
      :key="direction"
      :to="localePath(`/commander/${links[direction]}`)"
      :rel="direction === 'previous' ? 'prev' : 'next'"
      :class="[
        'gap-tiny px-md py-xx-lg duration-short hover:text-accent focus-visible:ring-accent lg:px-xx-lg flex flex-col transition-colors ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset',
        { 'border-line border-l text-right': direction === 'next' },
      ]"
    >
      <span class="text-label text-on-surface-dim font-mono uppercase">
        <template v-if="direction === 'previous'">← </template>{{ t(`commander.pager.${direction}`)
        }}<template v-if="direction === 'next'"> →</template>
      </span>
      <span class="text-title font-light">{{ t(`commander.modules.${links[direction]}.name`) }}</span>
    </NuxtLink>
  </nav>
</template>
