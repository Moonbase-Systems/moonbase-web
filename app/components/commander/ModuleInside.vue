<script setup lang="ts">
import type { MediaImageName } from '~/composables/useMedia';
import type { ModuleId } from '~/data/commander';

const props = defineProps<{ id: ModuleId }>();

const { t } = useI18n();

const EXPLODED: Readonly<Record<ModuleId, MediaImageName>> = {
  core: 'exploded-core',
  master: 'exploded-master',
  channel: 'exploded-channel',
  bay: 'exploded-bay',
  deck: 'exploded-deck',
  'encoder-deck': 'exploded-encoder-deck',
};

/** Only these modules have renders of their sections. */
const SECTIONS: Partial<Record<ModuleId, { cut: 'length' | 'contacts'; image: MediaImageName }[]>> = {
  core: [
    { cut: 'length', image: 'section-core' },
    { cut: 'contacts', image: 'section-core-pogo' },
  ],
  channel: [
    { cut: 'length', image: 'section-channel' },
    { cut: 'contacts', image: 'section-channel-pogo' },
  ],
};

const name = computed(() => t(`commander.modules.${props.id}.name`));
const sections = computed(() => SECTIONS[props.id] ?? []);
</script>

<template>
  <PageSection :title="t('inside.title')">
    <PictureText
      :name="EXPLODED[id]"
      :alt="t('inside.exploded.alt', { name })"
    >
      {{ t('inside.exploded.text') }}
    </PictureText>
    <div
      v-if="sections.length"
      class="gap-x-md gap-y-xxx-huge grid grid-cols-1 md:grid-cols-2"
    >
      <PictureText
        v-for="{ cut, image } in sections"
        :key="cut"
        :name="image"
        :alt="t(`inside.${cut}.alt`, { name })"
        sizes="(min-width: 768px) 50vw, 100vw"
      >
        {{ t(`inside.${cut}.text`) }}
      </PictureText>
    </div>
    <p
      v-if="sections.length"
      class="text-body-sm text-on-surface-dim"
    >
      {{ t('inside.cutFaces') }}
    </p>
  </PageSection>
</template>
