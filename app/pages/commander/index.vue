<script setup lang="ts">
import { usePageMeta } from '~/composables/usePageMeta';
import { BAY_CONNECTOR, DISPLAY, LAYOUTS, MODULE_IDS, ROW_CONNECTOR, rowModules } from '~/data/commander';

const { t, n } = useI18n();

usePageMeta({
  title: () => t('commander.title'),
  description: () => t('commander.description'),
  share: 'commander',
  shareAlt: () => t('commander.rowAlt'),
});

/** For example "2 × Channel strip · Master strip · Core". */
const rowContents = computed(() => {
  const ids = rowModules(LAYOUTS.B1);

  return [...new Set(ids)]
    .map((id) => {
      const count = ids.filter((other) => other === id).length;
      const name = t(`commander.modules.${id}.name`);

      return count > 1 ? `${count} × ${name}` : name;
    })
    .join(' · ');
});
</script>

<template>
  <div>
    <header class="gap-md px-md py-xxx-huge lg:px-xx-lg grid grid-cols-1 items-end lg:grid-cols-[3fr_2fr]">
      <h1 class="text-numeric-lg lg:text-display text-balance font-light">{{ t('commander.title') }}</h1>
      <p class="text-body-lg max-w-prose">{{ t('commander.lead') }}</p>
    </header>
    <TurntableScrub :alt="t('commander.rowAlt')" />

    <PageSection :title="t('commander.overview.title')">
      <div class="gap-xx-lg grid grid-cols-1 lg:grid-cols-[2fr_3fr]">
        <div class="gap-md text-body-lg flex max-w-prose flex-col">
          <p>{{ t('commander.overview.body', { diagonal: DISPLAY.diagonalInches }) }}</p>
          <p>{{ t('commander.overview.link') }}</p>
        </div>
        <div class="gap-md flex flex-col">
          <KeyNumbers />
          <p class="text-body-sm text-on-surface-dim">{{ t('commander.overview.row') }}: {{ rowContents }}.</p>
        </div>
      </div>
    </PageSection>

    <PageSection :title="t('commander.modulesTitle')">
      <ul class="gap-md grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
        <li
          v-for="id in MODULE_IDS"
          :key="id"
        >
          <ModuleCard :id="id" />
        </li>
      </ul>
    </PageSection>

    <TakeApartPanel />

    <PageSection :title="t('commander.connection.title')">
      <div class="gap-x-md gap-y-xxx-huge grid grid-cols-1 md:grid-cols-2">
        <PictureText
          name="detail-joint"
          :alt="t('commander.connection.jointAlt')"
          sizes="(min-width: 768px) 50vw, 100vw"
        >
          {{
            t('commander.connection.joint', {
              pins: ROW_CONNECTOR.pins.length,
              pitch: n(ROW_CONNECTOR.pitch, { maximumFractionDigits: 2 }),
            })
          }}
        </PictureText>
        <PictureText
          name="detail-latch"
          :alt="t('commander.connection.latchAlt')"
          sizes="(min-width: 768px) 50vw, 100vw"
        >
          {{ t('commander.connection.latch', { pins: BAY_CONNECTOR.pins.length }) }}
        </PictureText>
      </div>
    </PageSection>

    <DockingExplainer />

    <LayoutConfigurator />

    <PageSection :title="t('commander.details.title')">
      <DetailStrip />
    </PageSection>

    <StudioClosing />
  </div>
</template>
