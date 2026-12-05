import { type Component } from 'vue';

/**
 * Campos `custom` do app (componentes Vue próprios, ex.: um diagrama clicável).
 * Registre aqui: 'meu-painel': defineAsyncComponent(() => import('./MeuPainel.vue')).
 */
export const TOOL_FIELD_COMPONENTS: Readonly<Record<string, Component>> = {};

export function resolveToolFieldComponent(componentId: string | undefined): Component | null {
  if (!componentId) return null;
  return TOOL_FIELD_COMPONENTS[componentId] ?? null;
}
