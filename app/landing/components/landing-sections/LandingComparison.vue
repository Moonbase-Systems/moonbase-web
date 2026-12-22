<script setup lang="ts">
import LandingSection from '../landing-section/LandingSection.vue';

const { t } = useI18n();

const ROWS = ['editor', 'composer', 'closing', 'account', 'projects', 'system'] as const;
const OTHERS = ['desktop', 'cloud'] as const;
</script>

<template>
  <LandingSection
    id="porownanie"
    :title="t('landing.comparison.title')"
  >
    <!-- Focusable, so that the keyboard can scroll the table on a narrow screen. -->
    <div
      class="overflow-x-auto"
      role="region"
      :aria-label="t('landing.comparison.region')"
      tabindex="0"
    >
      <table class="w-full min-w-[90rem] table-fixed border-collapse">
        <colgroup>
          <col class="w-[20%]" />
          <col class="w-[30%]" />
          <col class="w-1/4" />
          <col class="w-1/4" />
        </colgroup>
        <thead>
          <tr>
            <td />
            <th
              scope="col"
              class="px-xx-lg py-x-lg border-accent text-on-surface border border-b-0 text-left text-landing-card"
            >
              {{ t('landing.comparison.columns.moonbase') }}
            </th>
            <th
              v-for="column in OTHERS"
              :key="column"
              scope="col"
              class="px-xx-lg py-x-lg text-on-surface-dim text-left text-landing-card"
            >
              {{ t(`landing.comparison.columns.${column}`) }}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="row in ROWS"
            :key="row"
            class="border-line border-t"
          >
            <th
              scope="row"
              class="pr-xx-lg py-x-lg text-on-surface text-left align-top text-landing-lead font-normal"
            >
              {{ t(`landing.comparison.rows.${row}.name`) }}
            </th>
            <td class="px-xx-lg py-x-lg border-accent text-on-surface border-x align-top text-landing-lead">
              {{ t(`landing.comparison.rows.${row}.moonbase`) }}
            </td>
            <td
              v-for="column in OTHERS"
              :key="column"
              class="pl-xx-lg py-x-lg text-body-md text-on-surface-dim align-top"
            >
              {{ t(`landing.comparison.rows.${row}.${column}`) }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </LandingSection>
</template>
