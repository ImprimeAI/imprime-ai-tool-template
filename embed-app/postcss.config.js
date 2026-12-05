import { fileURLToPath } from 'node:url';

// Caminho absoluto: o imprime-tool build pode rodar de outra pasta (o Tailwind procuraria a config no cwd).
export default {
  plugins: {
    tailwindcss: { config: fileURLToPath(new URL('./tailwind.config.js', import.meta.url)) },
    autoprefixer: {},
  },
};
