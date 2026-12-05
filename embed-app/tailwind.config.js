import { imprimeTailwindPreset } from '@imprimeai/tool-ui-tokens';

/** @type {import('tailwindcss').Config} */
export default {
  presets: [imprimeTailwindPreset],
  // relative: caminhos a partir deste arquivo (o imprime-tool build pode rodar de outra pasta).
  content: { relative: true, files: ['./index.html', './src/**/*.{ts,vue}'] },
};
