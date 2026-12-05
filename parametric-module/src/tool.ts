import { createAbortError, defineParametricTool } from '@imprimeai/tool-core';
import { buildToolPlateFromColorMeshes, createBoxPositions } from '@imprimeai/tool-geometry';

/**
 * Exemplo `parametric-module`: roda num Web Worker; o Host monta o formulário a partir do schema
 * e mostra o resultado no visualizador 3D do site. Troque pelo gerador da sua ferramenta.
 */
export default defineParametricTool({
  id: 'example-cube',
  schema: [
    { key: 'sizeMm', labelKey: 'params.sizeMm', groupKey: 'groups.dimensions', type: 'number', defaultValue: 20, min: 5, max: 100, step: 1, unit: 'mm' },
    { key: 'withBase', labelKey: 'params.withBase', groupKey: 'groups.style', type: 'boolean', defaultValue: false },
    {
      key: 'baseColor',
      labelKey: 'params.baseColor',
      groupKey: 'groups.style',
      type: 'color',
      defaultValue: '#7C3AED',
      visibleWhen: { op: 'truthy', field: 'withBase' },
    },
    { key: 'color', labelKey: 'params.color', groupKey: 'groups.style', type: 'color', defaultValue: '#18181B' },
  ],
  presets: [
    { id: 'small', labelKey: 'presets.small', values: { sizeMm: 10, withBase: false } },
    { id: 'big-base', labelKey: 'presets.bigBase', values: { sizeMm: 60, withBase: true } },
  ],
  defaultPresetId: 'small',
  async generate(values, ctx) {
    if (ctx.signal.aborted) throw createAbortError();
    const size = Math.max(5, Math.min(100, Number(values.sizeMm)));
    const meshes = [{ positions: createBoxPositions(size, size, size, 0, 0, values.withBase ? 2 : 0), hex: String(values.color), name: 'Cubo' }];
    if (values.withBase) {
      meshes.push({ positions: createBoxPositions(size + 10, size + 10, 2), hex: String(values.baseColor), name: 'Base' });
    }
    const plate = await buildToolPlateFromColorMeshes({ name: 'Cubo', fileName: `cubo-${size}mm.3mf`, meshes });
    return {
      name: `Cubo ${size} mm`,
      plates: [plate],
      recommendedSettings: { material: 'PLA', infill: 15, layerHeight: 0.2, supports: false },
      ...(size > 80 ? { warnings: [{ key: 'messages.large', params: { size }, text: `Cubo de ${size} mm: confira o tempo de impressão.` }] } : {}),
    };
  },
});
