<script setup lang="ts">
import { AlertTriangle, Loader2, Play, RotateCcw } from 'lucide-vue-next';
import ToolParamForm from './components/ToolParamForm.vue';
import ToolPresetBar from './components/ToolPresetBar.vue';
import { useI18n } from './i18n';
import type { useEmbedStudio } from './studio';

/** Réplica do painel esquerdo do estúdio do imprime-ai-ui (ToolStudio.vue). */
const props = defineProps<{ studio: ReturnType<typeof useEmbedStudio> }>();
const studio = props.studio;
const { t, te } = useI18n();
</script>

<template>
  <aside class="w-full h-screen bg-zinc-50 dark:bg-zinc-950 flex flex-col text-left text-zinc-900 dark:text-zinc-100">
    <div class="border-b border-zinc-200 dark:border-zinc-800 px-5 py-3 flex items-center justify-between gap-2 shrink-0">
      <span class="text-xs font-medium tabular-nums text-zinc-600 dark:text-zinc-400">
        {{ t('tools.studio.parametersCount', { count: studio.schema.length }) }}
      </span>
      <button
        v-if="studio.hasModifiedParams.value"
        type="button"
        :disabled="studio.isGenerating.value"
        @click="studio.resetDefaults()"
        class="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-medium text-violet-600 dark:text-violet-400 transition-colors duration-150 hover:bg-violet-50 dark:hover:bg-violet-500/10 hover:text-violet-700 dark:hover:text-violet-300 disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500/40"
      >
        <RotateCcw class="w-3.5 h-3.5 shrink-0" />
        <span>{{ t('tools.studio.resetDefaults') }}</span>
      </button>
    </div>

    <div class="flex-1 overflow-y-auto p-5 space-y-5">
      <ToolPresetBar
        v-if="studio.presets.length"
        :presets="studio.presets"
        :active-preset-id="studio.activePresetId.value"
        :disabled="studio.isGenerating.value && !studio.autoGenerate"
        @select="studio.applyPreset($event)"
      />

      <ToolParamForm
        :schema="studio.schema"
        :values="studio.paramValues.value"
        :disabled="studio.isGenerating.value && !studio.autoGenerate"
        @update-value="studio.setParamValue"
      />

      <div
        v-for="(warning, idx) in studio.output.value?.warnings || []"
        :key="`tool-warning-${idx}`"
        class="flex items-start gap-2.5 rounded-md border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs leading-5 text-amber-800 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-300"
      >
        <AlertTriangle class="w-4 h-4 shrink-0 mt-0.5" />
        <p>{{ te(warning) ? t(warning) : warning }}</p>
      </div>
    </div>

    <div
      v-if="!studio.autoGenerate || studio.hasPendingChanges.value"
      class="border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-4 space-y-2 shrink-0"
    >
      <p
        v-if="studio.hasPendingChanges.value && !studio.isGenerating.value"
        class="text-xs font-medium text-amber-700 dark:text-amber-300"
      >
        {{ t('tools.studio.pendingChanges') }}
      </p>
      <button
        type="button"
        :disabled="studio.isGenerating.value"
        :aria-busy="studio.isGenerating.value"
        @click="studio.generateNow('preview')"
        class="inline-flex h-10 w-full items-center justify-center gap-2 rounded-md border text-sm font-medium transition-colors duration-150 disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500/40"
        :class="
          studio.hasPendingChanges.value
            ? 'border-transparent bg-violet-600 text-white hover:bg-violet-700 active:bg-violet-800'
            : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800'
        "
      >
        <Loader2 v-if="studio.isGenerating.value" class="w-4 h-4 animate-spin shrink-0" />
        <Play v-else class="w-4 h-4 shrink-0" />
        <span>{{ studio.isGenerating.value ? t('tools.studio.generating') : t('tools.studio.updatePreview') }}</span>
      </button>
    </div>
  </aside>
</template>
