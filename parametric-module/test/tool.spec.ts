import { describe, expect, it } from 'vitest';
import { applyPreset } from '@imprimeai/tool-core';
import { makeTestContext, runToolContractSuite } from '@imprimeai/tool-testing';
import tool from '../src/tool.js';

// Suíte padrão: payload válido, malha fechada, sem degenerados, min.z = 0, 3MF válido e cancelamento.
runToolContractSuite(tool, { cases: [{ name: 'maior com base', values: { ...applyPreset(tool.schema, undefined), sizeMm: 90, withBase: true } }] });

describe('example-cube', () => {
  it('avisa (mensagem localizável) acima de 80 mm', async () => {
    const out = await tool.generate({ ...applyPreset(tool.schema, undefined), sizeMm: 90 }, makeTestContext());
    expect(out.warnings?.[0]).toMatchObject({ key: 'messages.large', params: { size: 90 } });
  });
});
