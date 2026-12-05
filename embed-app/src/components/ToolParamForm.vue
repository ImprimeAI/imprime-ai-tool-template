<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from '../i18n';
import { UploadCloud, X } from 'lucide-vue-next';
import type { AppFieldSchema as ToolFieldSchema, AppParamValue as ToolParamValue, AppParamValues as ToolParamValues } from '../types';
import { resolveToolFieldComponent } from './field-components';
import { isToolFieldVisible } from './field-visibility';

const props = defineProps<{
  schema: readonly ToolFieldSchema[];
  values: ToolParamValues;
  disabled?: boolean;
}>();

const emit = defineEmits<{
  (e: 'update-value', key: string, value: ToolParamValue): void;
}>();

const { t, te } = useI18n();
const resolveLabel = (key: string) => (te(key) ? t(key) : key);

const DEFAULT_FILAMENT_SWATCHES = [
  '#18181B',
  '#F4F4F5',
  '#7C3AED',
  '#EF4444',
  '#2563EB',
  '#16A34A',
  '#F59E0B',
] as const;

const visibleFields = computed(() =>
  props.schema.filter((field) => isToolFieldVisible(field, props.values)),
);

interface FieldGroup {
  groupKey: string | null;
  fields: ToolFieldSchema[];
}

const groupedFields = computed<FieldGroup[]>(() => {
  const groups: FieldGroup[] = [];
  for (const field of visibleFields.value) {
    const gKey = field.groupKey ?? null;
    const last = groups[groups.length - 1];
    if (last && last.groupKey === gKey) {
      last.fields.push(field);
    } else {
      groups.push({ groupKey: gKey, fields: [field] });
    }
  }
  return groups;
});

function asNumber(val: ToolParamValue | undefined, fallback: number | boolean | string): number {
  const num = Number(val ?? fallback);
  return Number.isFinite(num) ? num : 0;
}

function asString(val: ToolParamValue | undefined, fallback: string | number | boolean): string {
  if (typeof val === 'string') return val;
  if (val === null || val === undefined || (typeof File !== 'undefined' && val instanceof File)) {
    return String(fallback);
  }
  return String(val);
}

function isSelectedFile(val: ToolParamValue | undefined): val is File {
  return typeof File !== 'undefined' && val instanceof File;
}

function selectedFileName(val: ToolParamValue | undefined): string {
  return isSelectedFile(val) ? val.name : '';
}

function onFileSelected(key: string, event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0] ?? null;
  emit('update-value', key, file);
  input.value = '';
}
</script>

<template>
  <div class="space-y-5 text-left">
    <div
      v-for="(group, groupIdx) in groupedFields"
      :key="`${group.groupKey ?? 'default'}-${groupIdx}`"
      :class="groupIdx > 0 ? 'border-t border-zinc-200 dark:border-zinc-800 pt-5 space-y-4' : 'space-y-4'"
    >
      <h3
        v-if="group.groupKey"
        class="text-xs font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400"
      >
        {{ resolveLabel(group.groupKey) }}
      </h3>

      <div
        v-for="field in group.fields"
        :key="field.key"
        class="space-y-1.5"
      >
        <!-- NUMBER -->
        <template v-if="field.type === 'number'">
          <div class="flex items-center justify-between gap-2">
            <label
              :for="`tool-field-${field.key}`"
              class="min-w-0 truncate text-xs font-medium text-zinc-800 dark:text-zinc-200"
            >
              {{ resolveLabel(field.labelKey) }}
            </label>
            <div class="flex items-center gap-1.5 shrink-0">
              <input
                :id="`tool-field-${field.key}`"
                type="number"
                :disabled="disabled"
                :value="asNumber(values[field.key], field.defaultValue)"
                :min="field.min"
                :max="field.max"
                :step="field.step ?? 'any'"
                @input="
                  emit(
                    'update-value',
                    field.key,
                    Number(($event.target as HTMLInputElement).value),
                  )
                "
                class="w-20 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2 py-1 text-right font-mono text-xs font-medium tabular-nums text-zinc-900 dark:text-zinc-100 transition-colors duration-150 focus-visible:outline-none focus-visible:border-violet-600 focus-visible:ring-2 focus-visible:ring-violet-500/20 disabled:pointer-events-none disabled:opacity-50"
              />
              <span
                v-if="field.unit"
                class="text-[11px] font-medium text-zinc-500 dark:text-zinc-400"
              >
                {{ field.unit }}
              </span>
            </div>
          </div>

          <template v-if="field.min != null && field.max != null && field.max > field.min">
            <input
              type="range"
              :disabled="disabled"
              :value="asNumber(values[field.key], field.defaultValue)"
              :min="field.min"
              :max="field.max"
              :step="field.step ?? 1"
              :aria-label="resolveLabel(field.labelKey)"
              @input="
                emit(
                  'update-value',
                  field.key,
                  Number(($event.target as HTMLInputElement).value),
                )
              "
              class="w-full cursor-pointer accent-violet-600 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500/40 disabled:cursor-not-allowed disabled:opacity-50"
            />
            <div class="flex justify-between font-mono text-[11px] tabular-nums text-zinc-500">
              <span>{{ field.min }}{{ field.unit ? ` ${field.unit}` : '' }}</span>
              <span>{{ field.max }}{{ field.unit ? ` ${field.unit}` : '' }}</span>
            </div>
          </template>
        </template>

        <!-- BOOLEAN -->
        <template v-else-if="field.type === 'boolean'">
          <div class="flex items-center justify-between gap-3 py-0.5">
            <label
              :for="`tool-field-${field.key}`"
              class="min-w-0 text-xs font-medium text-zinc-800 dark:text-zinc-200 cursor-pointer"
            >
              {{ resolveLabel(field.labelKey) }}
            </label>

            <button
              :id="`tool-field-${field.key}`"
              type="button"
              role="switch"
              :disabled="disabled"
              :aria-checked="Boolean(values[field.key])"
              @click="emit('update-value', field.key, !values[field.key])"
              class="inline-flex shrink-0 items-center gap-2 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors duration-150 disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500/40"
              :class="
                values[field.key]
                  ? 'border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-500/20 dark:bg-violet-500/10 dark:text-violet-300'
                  : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:border-zinc-300 dark:hover:border-zinc-700 hover:text-zinc-900 dark:hover:text-zinc-100'
              "
            >
              <span
                class="h-2 w-2 rounded-full transition-colors"
                :class="values[field.key] ? 'bg-violet-600 dark:bg-violet-400' : 'bg-zinc-400 dark:bg-zinc-600'"
              ></span>
              {{ values[field.key] ? t('tools.studio.switchOn') : t('tools.studio.switchOff') }}
            </button>
          </div>
        </template>

        <!-- SELECT -->
        <template v-else-if="field.type === 'select'">
          <label
            :for="`tool-field-${field.key}`"
            class="block text-xs font-medium text-zinc-800 dark:text-zinc-200"
          >
            {{ resolveLabel(field.labelKey) }}
          </label>
          <select
            :id="`tool-field-${field.key}`"
            :disabled="disabled"
            :value="asString(values[field.key], field.defaultValue)"
            @change="
              emit(
                'update-value',
                field.key,
                ($event.target as HTMLSelectElement).value,
              )
            "
            class="w-full rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-900 dark:text-zinc-100 transition-colors duration-150 focus-visible:outline-none focus-visible:border-violet-600 focus-visible:ring-2 focus-visible:ring-violet-500/20 disabled:pointer-events-none disabled:opacity-50"
          >
            <option
              v-for="opt in field.options || []"
              :key="opt.value"
              :value="opt.value"
            >
              {{ resolveLabel(opt.labelKey) }}
            </option>
          </select>
        </template>

        <!-- COLOR -->
        <template v-else-if="field.type === 'color'">
          <div class="flex items-center justify-between gap-2">
            <label
              :for="`tool-field-${field.key}`"
              class="text-xs font-medium text-zinc-800 dark:text-zinc-200"
            >
              {{ resolveLabel(field.labelKey) }}
            </label>
            <span class="font-mono text-[11px] uppercase tabular-nums text-zinc-500 dark:text-zinc-400">
              {{ asString(values[field.key], field.defaultValue) }}
            </span>
          </div>

          <div class="flex flex-wrap items-center gap-1.5">
            <button
              v-for="swatch in field.colorSwatches || DEFAULT_FILAMENT_SWATCHES"
              :key="swatch"
              type="button"
              :disabled="disabled"
              :aria-label="swatch"
              @click="emit('update-value', field.key, swatch)"
              class="h-6 w-6 rounded-md border transition-colors duration-150 disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500/40"
              :class="
                asString(values[field.key], field.defaultValue).toUpperCase() ===
                swatch.toUpperCase()
                  ? 'border-violet-600 ring-2 ring-violet-500/30'
                  : 'border-zinc-300 dark:border-zinc-700 hover:border-zinc-400 dark:hover:border-zinc-500'
              "
              :style="{ backgroundColor: swatch }"
            ></button>

            <input
              :id="`tool-field-${field.key}`"
              type="color"
              :disabled="disabled"
              :value="asString(values[field.key], field.defaultValue)"
              @input="
                emit(
                  'update-value',
                  field.key,
                  ($event.target as HTMLInputElement).value.toUpperCase(),
                )
              "
              class="h-6 w-8 cursor-pointer rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500/40 disabled:pointer-events-none disabled:opacity-50"
            />
          </div>
        </template>

        <!-- FILE -->
        <template v-else-if="field.type === 'file'">
          <span class="block text-xs font-medium text-zinc-800 dark:text-zinc-200">
            {{ resolveLabel(field.labelKey) }}
          </span>

          <div class="flex items-center gap-2">
            <label
              class="inline-flex flex-1 min-w-0 cursor-pointer items-center gap-2 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300 transition-colors duration-150 hover:border-zinc-300 dark:hover:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 focus-within:ring-2 focus-within:ring-violet-500/40"
              :class="disabled ? 'pointer-events-none opacity-50' : ''"
            >
              <UploadCloud class="h-4 w-4 shrink-0 text-violet-600 dark:text-violet-400" />
              <span class="truncate">
                {{
                  isSelectedFile(values[field.key])
                    ? selectedFileName(values[field.key])
                    : t('tools.studio.selectFile')
                }}
              </span>
              <input
                :id="`tool-field-${field.key}`"
                type="file"
                :accept="field.accept"
                :disabled="disabled"
                class="hidden"
                @change="onFileSelected(field.key, $event)"
              />
            </label>

            <button
              v-if="isSelectedFile(values[field.key])"
              type="button"
              :disabled="disabled"
              :aria-label="t('tools.studio.clearFile')"
              @click="emit('update-value', field.key, null)"
              class="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500/40"
            >
              <X class="h-3.5 w-3.5" />
            </button>
          </div>
        </template>

        <!-- CUSTOM (componente plugável por ferramenta) -->
        <template v-else-if="field.type === 'custom'">
          <span class="block text-xs font-medium text-zinc-800 dark:text-zinc-200">
            {{ resolveLabel(field.labelKey) }}
          </span>
          <component
            :is="resolveToolFieldComponent(field.componentId)"
            v-if="resolveToolFieldComponent(field.componentId)"
            :field="field"
            :values="values"
            :disabled="disabled"
            @update-value="(key: string, value: ToolParamValue) => emit('update-value', key, value)"
          />
        </template>

        <!-- TEXTAREA -->
        <template v-else-if="field.type === 'textarea'">
          <label
            :for="`tool-field-${field.key}`"
            class="block text-xs font-medium text-zinc-800 dark:text-zinc-200"
          >
            {{ resolveLabel(field.labelKey) }}
          </label>
          <textarea
            :id="`tool-field-${field.key}`"
            rows="3"
            :disabled="disabled"
            :value="asString(values[field.key], field.defaultValue)"
            :placeholder="field.placeholderKey ? resolveLabel(field.placeholderKey) : undefined"
            @input="
              emit(
                'update-value',
                field.key,
                ($event.target as HTMLTextAreaElement).value,
              )
            "
            class="w-full rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-500 transition-colors duration-150 focus-visible:outline-none focus-visible:border-violet-600 focus-visible:ring-2 focus-visible:ring-violet-500/20 disabled:pointer-events-none disabled:opacity-50"
          ></textarea>
        </template>

        <!-- TEXT -->
        <template v-else>
          <label
            :for="`tool-field-${field.key}`"
            class="block text-xs font-medium text-zinc-800 dark:text-zinc-200"
          >
            {{ resolveLabel(field.labelKey) }}
          </label>
          <input
            :id="`tool-field-${field.key}`"
            type="text"
            :disabled="disabled"
            :value="asString(values[field.key], field.defaultValue)"
            :placeholder="field.placeholderKey ? resolveLabel(field.placeholderKey) : undefined"
            @input="
              emit(
                'update-value',
                field.key,
                ($event.target as HTMLInputElement).value,
              )
            "
            class="w-full rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-500 transition-colors duration-150 focus-visible:outline-none focus-visible:border-violet-600 focus-visible:ring-2 focus-visible:ring-violet-500/20 disabled:pointer-events-none disabled:opacity-50"
          />
        </template>

        <p
          v-if="field.helpKey"
          class="text-[11px] leading-4 text-zinc-500 dark:text-zinc-400"
        >
          {{ resolveLabel(field.helpKey) }}
        </p>
      </div>
    </div>
  </div>
</template>
