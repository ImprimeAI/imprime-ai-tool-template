/**
 * Tipos internos do app. O formulário é do próprio app (embed-app), então o schema pode
 * usar campo `custom` e `visibleWhen` como função — igual ao estúdio do imprime-ai-ui de onde
 * a ferramenta foi migrada. Para o Host só saem `ToolExportPayloadV1` e mensagens do protocolo.
 */
import type { ToolExportPayloadV1 } from '@imprimeai/tool-protocol';

export type AppFieldType = 'number' | 'text' | 'textarea' | 'select' | 'boolean' | 'color' | 'file' | 'custom';

export interface AppFieldOption {
  value: string;
  labelKey: string;
}

export interface AppFieldSchema {
  key: string;
  labelKey: string;
  helpKey?: string;
  groupKey?: string;
  placeholderKey?: string;
  type: AppFieldType;
  defaultValue: string | number | boolean;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  accept?: string;
  colorSwatches?: readonly string[];
  options?: readonly AppFieldOption[];
  visibleWhen?: (values: Record<string, unknown>) => boolean;
  /** Para type = 'custom': id do componente (ver components/field-components.ts). */
  componentId?: string;
}

export interface AppPreset {
  id: string;
  labelKey: string;
  values: Record<string, string | number | boolean>;
}

export type AppParamValue = string | number | boolean | File | null;
export type AppParamValues = Record<string, AppParamValue>;

export interface AppGenerationContext {
  signal: AbortSignal;
  mode: 'preview' | 'export';
}

/** Saída do gerador: o mesmo contrato que o Host recebe (avisos em texto, como no legado). */
export type AppOutput = ToolExportPayloadV1 & { warnings?: string[] };

/** Definição de uma ferramenta embed-app para o `useEmbedStudio`. */
export interface EmbedToolDefinition {
  id: string;
  schema: readonly AppFieldSchema[];
  presets: readonly AppPreset[];
  defaultPresetId?: string;
  /**
   * true: gera sozinho ao editar (com debounce), como ferramentas Three.js no estúdio.
   * false: só gera em preset/restaurar/"Atualizar Modelo 3D", como ferramentas OpenSCAD.
   */
  autoGenerate: boolean;
  generate: (values: AppParamValues, context: AppGenerationContext) => Promise<AppOutput>;
}
