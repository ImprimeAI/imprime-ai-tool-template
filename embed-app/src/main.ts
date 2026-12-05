import { createApp } from 'vue';
import { createToolEmbedBridge } from '@imprimeai/tool-core';
import { applyHostTheme } from '@imprimeai/tool-ui-tokens';
import App from './App.vue';
import { setLocale } from './i18n';
import { useEmbedStudio } from './studio';
import { exampleBox } from './tool';
import './style.css';

const studio = useEmbedStudio({
  tool: exampleBox,
  onState: (busy, error) => bridge.setState(busy, error),
  onPreview: (output) => bridge.publishPreview(output),
});

// Protocolo imprimeai:tool:v1: só aceita mensagens da janela pai e da origem esperada.
const bridge = createToolEmbedBridge({
  toolId: exampleBox.id,
  onInit: (context) => {
    setLocale(context.locale);
    applyHostTheme(context.theme);
    // Primeira geração depois do ready (o Host mostra no visualizador 3D do site).
    setTimeout(() => void studio.generateNow('preview'), 0);
  },
  onContext: (context) => {
    setLocale(context.locale);
    applyHostTheme(context.theme);
  },
  // Exportar/imprimir no Host: devolve o resultado do estado atual (regera se preciso).
  onGenerate: (mode, signal) => studio.generateForHost(mode, signal),
  onDispose: () => studio.dispose(),
});

createApp(App, { studio }).mount('#app');
