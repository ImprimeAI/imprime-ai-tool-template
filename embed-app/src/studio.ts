/**
 * Estado do painel de um app embed-app: o mesmo comportamento do `useToolStudio` do imprime-ai-ui
 * (presets, "Restaurar Padrões", mudanças pendentes, cache por parâmetros — exceto com arquivo —,
 * nova geração cancela a anterior). `autoGenerate` escolhe entre gerar ao editar (Three.js) e
 * gerar só no botão "Atualizar Modelo 3D" (OpenSCAD). O resultado vai para o Host via bridge.
 */
import { computed, ref, shallowRef } from 'vue';
import type { AppOutput, AppParamValue, AppParamValues, EmbedToolDefinition } from './types';

const MAX_OUTPUT_CACHE = 12;
const DEBOUNCE_MS = 140;

function hasFileParam(values: AppParamValues): boolean {
  return Object.values(values).some((val) => typeof File !== 'undefined' && val instanceof File);
}

function serializeParamsKey(toolId: string, values: AppParamValues, mode: 'preview' | 'export'): string | null {
  if (hasFileParam(values)) return null;
  const entries = Object.keys(values)
    .sort()
    .map((key) => [key, values[key]]);
  return `${toolId}::${mode}::${JSON.stringify(entries)}`;
}

function cloneOutput(output: AppOutput): AppOutput {
  return {
    name: output.name,
    warnings: output.warnings ? [...output.warnings] : undefined,
    recommendedSettings: output.recommendedSettings ? { ...output.recommendedSettings } : undefined,
    plates: output.plates.map((plate) => ({
      ...plate,
      stlBuffer: plate.stlBuffer.slice(0),
      threeMfBuffer: plate.threeMfBuffer ? plate.threeMfBuffer.slice(0) : undefined,
      previewBuffer: plate.previewBuffer ? plate.previewBuffer.slice(0) : undefined,
      detectedColors: plate.detectedColors ? [...plate.detectedColors] : undefined,
    })),
  };
}

function abortError(): Error {
  const err = new Error('Geração cancelada.');
  err.name = 'AbortError';
  return err;
}

const isAbort = (err: unknown) => (err as { name?: string } | null)?.name === 'AbortError';

function initialValues(tool: EmbedToolDefinition): { values: AppParamValues; presetId: string | null } {
  const values: AppParamValues = {};
  for (const field of tool.schema) values[field.key] = field.defaultValue;
  const preset = tool.presets.find((p) => p.id === tool.defaultPresetId);
  if (!preset) return { values, presetId: null };
  for (const [key, val] of Object.entries(preset.values)) if (key in values) values[key] = val;
  return { values, presetId: preset.id };
}

export interface EmbedStudioDeps {
  tool: EmbedToolDefinition;
  /** Avisa o Host (spinner do visualizador / erro). */
  onState: (busy: boolean, error: string | null) => void;
  /** Resultado gerado por iniciativa do app (o Host mostra no visualizador 3D). */
  onPreview: (output: AppOutput) => void;
}

export function useEmbedStudio(deps: EmbedStudioDeps) {
  const { tool } = deps;
  const initial = initialValues(tool);
  const schema = tool.schema;
  const presets = tool.presets;
  let debounceTimer: ReturnType<typeof setTimeout> | null = null;
  const defaultValues = { ...initial.values };
  const paramValues = ref<AppParamValues>({ ...initial.values });
  const activePresetId = ref<string | null>(initial.presetId);
  const output = shallowRef<AppOutput | null>(null);
  const isGenerating = ref(false);
  const compileError = ref('');
  const lastCompiledSnapshot = ref('');
  const lastCompiledMode = ref<'preview' | 'export'>('preview');
  const outputCache = new Map<string, AppOutput>();
  let genSeq = 0;
  let activeController: AbortController | null = null;

  const currentSnapshot = computed(
    () => serializeParamsKey(tool.id, paramValues.value, 'preview') ?? `${tool.id}::file::${Date.now()}`,
  );
  const hasPendingChanges = computed(() => {
    if (!lastCompiledSnapshot.value) return false;
    if (hasFileParam(paramValues.value)) return false;
    return currentSnapshot.value !== lastCompiledSnapshot.value;
  });
  const hasModifiedParams = computed(() =>
    Object.keys(defaultValues).some((key) => paramValues.value[key] !== defaultValues[key]),
  );

  function cancelInFlight() {
    activeController?.abort();
    activeController = null;
  }

  function writeCache(key: string, value: AppOutput) {
    outputCache.delete(key);
    outputCache.set(key, cloneOutput(value));
    if (outputCache.size > MAX_OUTPUT_CACHE) {
      const oldest = outputCache.keys().next().value;
      if (oldest !== undefined) outputCache.delete(oldest);
    }
  }

  /** Gera para os parâmetros atuais. Lança AbortError se for substituída ou cancelada. */
  async function generate(mode: 'preview' | 'export', externalSignal?: AbortSignal): Promise<AppOutput> {
    const snapshot: AppParamValues = { ...paramValues.value };
    const cacheKey = serializeParamsKey(tool.id, snapshot, mode);
    if (cacheKey) {
      const cached = outputCache.get(cacheKey);
      if (cached) {
        outputCache.delete(cacheKey);
        outputCache.set(cacheKey, cached);
        const restored = cloneOutput(cached);
        output.value = restored;
        compileError.value = '';
        lastCompiledSnapshot.value = serializeParamsKey(tool.id, snapshot, 'preview') ?? '';
        lastCompiledMode.value = mode;
        isGenerating.value = false;
        deps.onState(false, null);
        return restored;
      }
    }

    cancelInFlight();
    const controller = new AbortController();
    activeController = controller;
    if (externalSignal) {
      if (externalSignal.aborted) controller.abort();
      else externalSignal.addEventListener('abort', () => controller.abort(), { once: true });
    }
    const seq = ++genSeq;
    isGenerating.value = true;
    compileError.value = '';
    deps.onState(true, null);

    try {
      const generated = await tool.generate(snapshot, { signal: controller.signal, mode });
      if (seq !== genSeq || controller.signal.aborted) throw abortError();
      output.value = generated;
      if (cacheKey) writeCache(cacheKey, generated);
      lastCompiledSnapshot.value = serializeParamsKey(tool.id, snapshot, 'preview') ?? '';
      lastCompiledMode.value = mode;
      return generated;
    } catch (err) {
      if (seq === genSeq && !isAbort(err)) {
        compileError.value =
          err instanceof Error ? err.message : 'Não foi possível gerar o modelo 3D com os parâmetros informados.';
      }
      throw err;
    } finally {
      if (seq === genSeq) {
        isGenerating.value = false;
        if (activeController === controller) activeController = null;
        deps.onState(false, compileError.value || null);
      }
    }
  }

  /** Geração pedida pelo próprio painel: publica o resultado no visualizador do Host. */
  async function generateNow(mode: 'preview' | 'export' = 'preview'): Promise<AppOutput | null> {
    try {
      const generated = await generate(mode);
      deps.onPreview(generated);
      return generated;
    } catch {
      return null; // erro já está em compileError / estado do Host
    }
  }

  /**
   * Pedido do Host (exportar, imprimir, "Tentar novamente"): reaproveita o resultado se já
   * estiver em modo export e sem mudanças pendentes (ensureExportReadyOutput do estúdio).
   */
  async function generateForHost(mode: 'preview' | 'export', signal: AbortSignal): Promise<AppOutput> {
    if (mode === 'export' && output.value && lastCompiledMode.value === 'export' && !hasPendingChanges.value) {
      return output.value;
    }
    return await generate(mode, signal);
  }

  function setParamValue(key: string, value: AppParamValue) {
    paramValues.value = { ...paramValues.value, [key]: value };
    if (activePresetId.value) {
      const preset = presets.find((p) => p.id === activePresetId.value);
      if (preset && !Object.entries(preset.values).every(([k, v]) => paramValues.value[k] === v)) {
        activePresetId.value = null;
      }
    }
    if (tool.autoGenerate) {
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        debounceTimer = null;
        void generateNow('preview');
      }, DEBOUNCE_MS);
    }
  }

  function applyPreset(presetId: string) {
    const preset = presets.find((item) => item.id === presetId);
    if (!preset) return;
    const next: AppParamValues = { ...defaultValues };
    for (const [key, val] of Object.entries(preset.values)) if (key in next) next[key] = val;
    paramValues.value = next;
    activePresetId.value = preset.id;
    void generateNow('preview');
  }

  function resetDefaults() {
    paramValues.value = { ...defaultValues };
    activePresetId.value = initial.presetId;
    void generateNow('preview');
  }

  function dispose() {
    if (debounceTimer) clearTimeout(debounceTimer);
    cancelInFlight();
    outputCache.clear();
  }

  return {
    autoGenerate: tool.autoGenerate,
    schema,
    presets,
    paramValues,
    activePresetId,
    output,
    isGenerating,
    compileError,
    hasPendingChanges,
    hasModifiedParams,
    setParamValue,
    applyPreset,
    resetDefaults,
    generateNow,
    generateForHost,
    dispose,
  };
}
