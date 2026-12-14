<script setup lang="ts">
import { useSizeFormat } from '~/composables/useSizeFormat';
import {
  BAY_CONNECTOR,
  BAYS_PER_MODULE,
  DECK_CELL,
  DISPLAY,
  ENCODER,
  FADER,
  type ModuleId,
  MODULES,
  ROW_CONNECTOR,
  SCREEN_KEY,
} from '~/data/commander';

const props = defineProps<{ id: ModuleId }>();

const { t, n } = useI18n();
const formatSize = useSizeFormat();

/** Rows without a value are left out. */
const rows = computed(() => {
  const { id } = props;
  const module = MODULES[id];
  const spec = (key: string, value: string | number | false | undefined, note?: string) =>
    value ? [{ key, value, note }] : [];

  return [
    ...spec('size', formatSize(module.size), t('commander.specs.sizeHint')),
    ...spec('kind', t(`commander.kind.${module.kind}`)),
    ...spec('display', id === 'core' && `${DISPLAY.diagonalInches}″`, `${DISPLAY.width} × ${DISPLAY.height} px`),
    ...spec('slots', id === 'bay' && BAYS_PER_MODULE),
    ...spec('faders', module.faders, t('commander.numbers.fadersNote', { ...FADER })),
    ...spec('encoders', module.encoders, t('commander.numbers.encodersNote', { ...ENCODER })),
    ...spec('knob', module.knobDiameter && `${n(module.knobDiameter)} mm`),
    ...spec(
      'screenKeys',
      module.screenKeys,
      `${n(SCREEN_KEY.diagonalInches)}″, ${SCREEN_KEY.width} × ${SCREEN_KEY.height} px`,
    ),
    ...spec('chocKeys', module.chocKeys, t('commander.numbers.chocKeysNote')),
    ...spec('leds', module.leds),
    ...spec('controllers', module.controllers.join(', ')),
    ...spec('radios', module.radios.join(', ')),
    ...spec('usb', module.usbPorts),
    ...spec('nfc', module.nfc && t('commander.specs.nfcValue')),
    ...spec('cell', id === 'deck' && `${n(DECK_CELL.capacity)} mAh`),
    ...spec(
      'connector',
      module.kind === 'row'
        ? t('commander.specs.rowConnector', { pins: ROW_CONNECTOR.pins.length })
        : t('commander.specs.bayConnector', { pins: BAY_CONNECTOR.pins.length }),
    ),
  ];
});
</script>

<template>
  <dl class="border-line border-t">
    <div
      v-for="{ key, value, note } in rows"
      :key="key"
      class="gap-x-md gap-y-tiny border-line py-x-sm grid grid-cols-1 border-b sm:grid-cols-2"
    >
      <dt class="text-label text-on-surface-dim font-mono uppercase">{{ t(`commander.specs.${key}`) }}</dt>
      <dd class="text-body-lg tabular-nums">
        {{ value }}
        <span
          v-if="note"
          class="text-body-sm text-on-surface-dim block"
        >
          {{ note }}
        </span>
      </dd>
    </div>
  </dl>
</template>
