import { describe, expect, it, vi } from 'vitest';
import { validateExportPayload } from '@imprimeai/tool-protocol';
import { assertWatertightStl } from '@imprimeai/tool-testing';
import { useEmbedStudio } from '../src/studio';
import { exampleBox } from '../src/tool';

describe('example-box (embed-app)', () => {
  it('gera payload válido e malha fechada', async () => {
    const out = await exampleBox.generate({ widthMm: 40, depthMm: 30, heightMm: 20, color: '#7C3AED' }, { signal: new AbortController().signal, mode: 'export' });
    expect(validateExportPayload(out).ok).toBe(true);
    assertWatertightStl(out.plates[0]!.stlBuffer);
  });

  it('autoGenerate: editar gera sozinho (debounce) e publica no Host', async () => {
    const previews: string[] = [];
    const studio = useEmbedStudio({ tool: exampleBox, onState: () => {}, onPreview: (o) => previews.push(o.name) });
    studio.setParamValue('widthMm', 50);
    await vi.waitFor(() => expect(previews).toEqual(['Caixa 50×30×30 mm']));
    expect(studio.activePresetId.value).toBeNull();
  });
});
