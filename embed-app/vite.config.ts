import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

// O imprime-tool build força base './' e a saída na pasta da versão; aqui só o que é do app.
export default defineConfig({
  plugins: [vue()],
  build: {
    target: 'es2022',
    // Um único JS: o SRI do index.html cobre todo o código do app (sem chunks dinâmicos).
    rolldownOptions: { output: { codeSplitting: false } },
    chunkSizeWarningLimit: 1200,
  },
});
