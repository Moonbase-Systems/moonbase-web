<script setup lang="ts">
import { useBridgePlatform } from '../../composables/useBridgePlatform';
import { useBridgeRelease } from '../../composables/useBridgeRelease';
import { BRIDGE_RELEASES_URL } from '../../constants/links';
import { downloadsFor } from '../../utils/bridge-platform.utils';
import LandingBrackets from '../landing-brackets/LandingBrackets.vue';
import LandingButton from '../landing-button/LandingButton.vue';
import LandingContainer from '../landing-container/LandingContainer.vue';
import LandingLabel from '../landing-label/LandingLabel.vue';

const { t, locale } = useI18n();
const { release } = useBridgeRelease();
const { platform } = useBridgePlatform();

const files = computed(() => downloadsFor(release.value.assets, platform.value));

/* The two hours of the measurement: frames that came late, cores of the processor, megabytes of memory. */
const MEASURES = [
  { id: 'late', value: 0 },
  { id: 'cpu', value: 0.7 },
  { id: 'memory', value: 631 },
] as const;
const number = computed(() => new Intl.NumberFormat(locale.value));
</script>

<template>
  <section
    id="download"
    class="border-line relative border-t"
    aria-labelledby="download-title"
  >
    <!-- Above the things that fly over the page (LandingSky). -->
    <LandingContainer class="gap-xx-lg lg:pb-key relative z-10 flex flex-wrap py-landing-deep lg:pt-landing-block">
      <div class="gap-xxx-lg p-xx-lg sm:p-x-huge border-line relative flex min-w-0 flex-[1_1_48rem] flex-col border">
        <LandingBrackets size="small" />
        <h2
          id="download-title"
          class="text-on-surface text-landing-heading-commander"
        >
          {{ t('landing.download.title') }}
        </h2>
        <div class="gap-md flex flex-wrap">
          <LandingButton
            v-for="(asset, index) in files"
            :key="asset.fileName"
            :href="asset.url"
            :variant="index === 0 ? 'primary' : 'secondary'"
          >
            {{
              t('landing.download.asset', {
                kind: t(`landing.download.kind.${asset.kind}`),
                platform: `${t(`landing.download.os.${asset.os}`)} ${asset.arch}`,
              })
            }}
          </LandingButton>
        </div>
        <p class="text-body-md text-on-surface-dim">
          {{ t('landing.download.note') }}
          <a
            class="text-on-surface hover:text-accent underline underline-offset-4"
            :href="BRIDGE_RELEASES_URL"
            >{{ t('landing.download.allReleases') }}</a
          >
        </p>
      </div>
      <div class="border-line flex min-w-0 flex-[1_1_48rem] flex-col justify-between border">
        <div class="gap-xxx-sm px-xx-lg pb-xx-lg pt-x-huge flex flex-col">
          <h3 class="text-title text-on-surface">{{ t('landing.download.run.title') }}</h3>
          <p class="text-body-md text-on-surface-dim">{{ t('landing.download.run.text') }}</p>
        </div>
        <dl class="border-line -ml-px flex flex-wrap border-t">
          <div
            v-for="{ id, value } in MEASURES"
            :key="id"
            class="p-md border-line flex-[1_1_10rem] border-l"
          >
            <LandingLabel as="dt">{{ t(`landing.download.run.${id}.label`) }}</LandingLabel>
            <dd class="mt-xxx-sm text-on-surface whitespace-nowrap text-landing-metric tabular-nums">
              {{ number.format(value) }}
              <span class="text-body-md text-on-surface-dim">{{ t(`landing.download.run.${id}.unit`) }}</span>
            </dd>
          </div>
        </dl>
      </div>
    </LandingContainer>
  </section>
</template>
