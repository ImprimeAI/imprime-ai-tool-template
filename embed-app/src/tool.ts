import { buildToolPlateFromColorMeshes, createBoxPositions } from '@imprimeai/tool-geometry';
import type { EmbedToolDefinition } from './types';

function abortError(): Error {
  const err = new Error('Geração cancelada.');
  err.name = 'AbortError';
  return err;
}

/**
 * Exemplo embed-app: o app é dono do formulário (pode ter campos `custom`, diagramas, uploads)
 * e entrega ao Host só o resultado (ToolExportPayloadV1). Troque pelo gerador da sua ferramenta.
 * Ferramentas OpenSCAD: use `OpenScadClient` de @imprimeai/tool-openscad com
 * `context.openscadWorkerUrl` (ver imprime-ai-tool-stl-splitter) e `autoGenerate: false`.
 */
export const exampleBox: EmbedToolDefinition = {
  id: 'example-box',
  autoGenerate: true,
  schema: [
    { key: 'widthMm', labelKey: 'tools.params.example.w', groupKey: 'tools.params.groups.dimensions', type: 'number', defaultValue: 40, min: 5, max: 200, step: 1, unit: 'mm' },
    { key: 'depthMm', labelKey: 'tools.params.example.d', groupKey: 'tools.params.groups.dimensions', type: 'number', defaultValue: 30, min: 5, max: 200, step: 1, unit: 'mm' },
    { key: 'heightMm', labelKey: 'tools.params.example.h', groupKey: 'tools.params.groups.dimensions', type: 'number', defaultValue: 20, min: 1, max: 200, step: 1, unit: 'mm' },
    { key: 'color', labelKey: 'tools.params.example.color', groupKey: 'tools.params.groups.colors', type: 'color', defaultValue: '#7C3AED' },
  ],
  presets: [
    { id: 'cube', labelKey: 'tools.params.example.presets.cube', values: { widthMm: 30, depthMm: 30, heightMm: 30 } },
    { id: 'flat', labelKey: 'tools.params.example.presets.flat', values: { widthMm: 120, depthMm: 80, heightMm: 3 } },
  ],
  defaultPresetId: 'cube',
  async generate(values, ctx) {
    if (ctx.signal.aborted) throw abortError();
    const clamp = (v: unknown, min: number, max: number) => Math.max(min, Math.min(max, Number(v) || min));
    const w = clamp(values.widthMm, 5, 200);
    const d = clamp(values.depthMm, 5, 200);
    const h = clamp(values.heightMm, 1, 200);
    const plate = await buildToolPlateFromColorMeshes({
      name: 'Caixa',
      fileName: `caixa-${w}x${d}x${h}.3mf`,
      meshes: [{ positions: createBoxPositions(w, d, h), hex: String(values.color), name: 'Caixa' }],
    });
    if (ctx.signal.aborted) throw abortError();
    return { name: `Caixa ${w}×${d}×${h} mm`, plates: [plate], recommendedSettings: { material: 'PLA', infill: 15, layerHeight: 0.2 } };
  },
};
