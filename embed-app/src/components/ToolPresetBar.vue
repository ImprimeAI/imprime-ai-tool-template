<script setup lang="ts">
import { useI18n } from '../i18n';
import type { AppPreset as ToolPreset } from '../types';

defineProps<{
  presets: readonly ToolPreset[];
  activePresetId: string | null;
  disabled?: boolean;
}>();

const emit = defineEmits<{
  (e: 'select', presetId: string): void;
}>();

const { t, te } = useI18n();
const resolveLabel = (key: string) => (te(key) ? t(key) : key);
</script>

<template>
  <div v-if="presets.length > 0" class="space-y-2">
    <p class="text-xs font-medium text-zinc-500 dark:text-zinc-400">
      {{ t('tools.studio.presetsLabel') }}
    </p>
    <div class="flex flex-wrap gap-1.5">
      <button
        v-for="preset in presets"
        :key="preset.id"
        type="button"
        :disabled="disabled"
        :aria-pressed="activePresetId === preset.id"
        @click="emit('select', preset.id)"
        class="rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors duration-150 disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500/40"
        :class="
          activePresetId === preset.id
            ? 'border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-500/20 dark:bg-violet-500/10 dark:text-violet-300'
            : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800'
        "
      >
        {{ resolveLabel(preset.labelKey) }}
      </button>
    </div>
  </div>
</template>
