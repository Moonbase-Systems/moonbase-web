import type { MediaImageName } from '~/composables/useMedia';
import type { ModuleId } from '~/data/commander';

export const MODULE_IMAGES: Readonly<Record<ModuleId, MediaImageName>> = {
  core: 'module-core',
  master: 'module-master',
  channel: 'module-channel',
  bay: 'module-bay',
  deck: 'module-deck-solo',
  'encoder-deck': 'module-encoder-deck',
};
